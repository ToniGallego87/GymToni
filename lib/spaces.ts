import { Platform } from 'react-native';
import type { WorkoutAppData } from '../types';
import {
  LEGACY_DB_FILE,
  beginSpace,
  getOpenSpace,
  planAdoption,
  type SpaceOwner,
} from './dataSpace';
import {
  clearStoredSeenBadges,
  getForeignIds,
  getStoredBarWeights,
  getStoredChallengeWins,
  getStoredSpaceFile,
  getStoredSpacesReady,
  setForeignIds,
  setStoredBarWeights,
  setStoredChallengeWins,
  setStoredSpaceFile,
  setStoredSpacesReady,
} from './appSettings';
import {
  closeDb,
  dbCountUserData,
  dbEnqueueAll,
  dbUpsertExerciseNote,
  dbUpsertRoutine,
  dbUpsertWorkoutLog,
  deleteDbFile,
} from './db';
import {
  getCardioWeightHistory,
  loadAppData,
  saveAppData,
  setCardioWeightHistory,
} from './storage';
import { flushPersistence } from './persistence';
import { reloadBodyWeight } from './bodyWeight';
import { reloadChallengeWins } from './level';
import { resetSyncState, waitForSyncIdle } from './cloud/sync';
import { accountHasCloudData, fetchOwnedIds } from './cloud/backup';
import { winsWithOwnIds, withOwnIds } from './importIds';
import { generateId } from './utils';

// Cambio de espacio de datos (ver lib/dataSpace.ts): qué fichero abre la app
// según quién tenga la sesión, y qué pasa con lo de "sin cuenta" la primera vez
// que entra una cuenta.
//
//  · Al cerrar sesión se abre el espacio sin cuenta (vacío si no hay otro).
//  · Al iniciar sesión se abre el de esa cuenta. Si es su primera vez en este
//    móvil y lo de sin cuenta tiene datos, se pasan a la cuenta: sin preguntar
//    si su nube está vacía; preguntando si tiene algo (o no se sabe, sin red).
//    Si ya tenía espacio aquí, se pregunta siempre.
//  · Lo de una cuenta no se mezcla nunca con otra: cada una tiene su fichero,
//    su cola de cambios y su cursor de sync.
//
// En web no hay SQLite: un solo espacio (el almacenamiento JSON de siempre).

const isWeb = Platform.OS === 'web';

const newSpaceFile = (): string => `gymbro-${generateId()}.db`;

/** Fichero del espacio sin cuenta; si no tiene, se le crea uno vacío. */
function anonSpaceFile(): string {
  const stored = getStoredSpaceFile(null);
  if (stored) return stored;
  const file = newSpaceFile();
  setStoredSpaceFile(null, file);
  return file;
}

/**
 * Elige el espacio con el que arranca la app, antes de abrir ninguna BD.
 * `owner` es la cuenta de la sesión guardada (o null).
 *
 * La primera vez (al actualizar a esta versión, o en una instalación nueva) el
 * fichero de siempre pasa a ser de quien tenga la sesión: lo que hay en el
 * móvil ya estaba ligado a esa cuenta. Sin sesión, se queda sin cuenta.
 *
 * Si la cuenta aún no tiene espacio (se entró y la app se cerró antes de
 * acabar el cambio), se abre el de sin cuenta y `switchDataSpace` lo termina.
 */
export function initDataSpace(owner: SpaceOwner): void {
  if (isWeb) {
    beginSpace(LEGACY_DB_FILE, owner);
    return;
  }
  if (!getStoredSpacesReady()) {
    setStoredSpaceFile(owner, LEGACY_DB_FILE);
    setStoredSpacesReady();
  }
  const own = getStoredSpaceFile(owner);
  if (own) beginSpace(own, owner);
  else beginSpace(anonSpaceFile(), null);
  // Los retos se leyeron al cargar el módulo, con el espacio por defecto.
  reloadChallengeWins();
}

/** Lo que hay sin cuenta, para preguntar si se pasa a la cuenta. */
export interface AdoptQuestion {
  routines: number;
  logs: number;
}

/** Lo de sin cuenta que pasa a una cuenta. */
interface CarriedData {
  data: WorkoutAppData;
  wins: string[];
}

/** Lo mismo, a una cuenta que YA tiene espacio aquí. */
interface Carried extends CarriedData {
  weights: Awaited<ReturnType<typeof getCardioWeightHistory>>;
  barWeights: Record<string, number>;
}

/**
 * Lo de sin cuenta, listo para `target`. Si incluye un fichero importado, sus
 * ids pueden ser de otra cuenta en la nube, que los rechazaría: lo que no es ya
 * de `target` entra con ids nuevos (ver lib/importIds.ts). Sin red lanza.
 */
async function carriedFor(target: string): Promise<CarriedData> {
  const data = (await loadAppData()) ?? { routines: [], logs: [] };
  const wins = getStoredChallengeWins();
  if (!getForeignIds()) return { data, wins };
  const own = withOwnIds(data, target, await fetchOwnedIds(target));
  return { data: own, wins: winsWithOwnIds(wins, data, own) };
}

async function openSpace(
  file: string,
  owner: SpaceOwner,
  awaitingCloud = false
): Promise<void> {
  if (getOpenSpace().file !== file) await closeDb();
  beginSpace(file, owner, awaitingCloud);
}

/**
 * Carga el espacio abierto; uno nuevo se deja vacío e inicializado. Si no se
 * puede leer, lanza sin escribir nada (ver `loadAppData`).
 */
async function loadOpenSpace(): Promise<WorkoutAppData> {
  const data = await loadAppData();
  if (data) return data;
  const empty: WorkoutAppData = { routines: [], logs: [] };
  await saveAppData(empty);
  return empty;
}

/** Añade al espacio abierto (de una cuenta) lo que venía sin cuenta. */
async function mergeCarried(carried: Carried): Promise<void> {
  // Escrituras de siempre: cada una entra en la cola y sube a la cuenta.
  for (const routine of carried.data.routines) await dbUpsertRoutine(routine);
  for (const log of carried.data.logs) await dbUpsertWorkoutLog(log);
  for (const note of carried.data.exerciseNotes ?? []) {
    await dbUpsertExerciseNote(note);
  }
  if (carried.weights.length) {
    const own = await getCardioWeightHistory();
    if (!own.length) await setCardioWeightHistory(carried.weights);
  }
  // Las barras de la cuenta mandan; las de sin cuenta rellenan lo que falte.
  if (Object.keys(carried.barWeights).length) {
    setStoredBarWeights({ ...carried.barWeights, ...getStoredBarWeights() });
  }
  if (carried.wins.length) {
    const own = getStoredChallengeWins();
    setStoredChallengeWins([...new Set([...own, ...carried.wins])]);
  }
}

/**
 * Pasa al espacio de `target` (una cuenta, o null sin cuenta) y devuelve sus
 * datos para volcarlos en la app; null si no ha hecho falta recargar (web).
 * Quien llama marca el espacio listo (`markSpaceReady`) después de volcarlos.
 *
 * `ask` pregunta si lo de sin cuenta se pasa a la cuenta (true = sí).
 */
export async function switchDataSpace(
  target: SpaceOwner,
  ask: (question: AdoptQuestion) => Promise<boolean>
): Promise<WorkoutAppData | null> {
  if (isWeb) {
    beginSpace(LEGACY_DB_FILE, target);
    return null;
  }

  // Lo último que se tocó es del espacio que se deja: que acabe en su fichero,
  // y que ningún sync siga a medias con él.
  await flushPersistence();
  await waitForSyncIdle();

  const from = getOpenSpace();
  const targetFile = target ? getStoredSpaceFile(target) : null;

  // ¿Lo de sin cuenta pasa a la cuenta que entra?
  let adopt = false;
  if (from.owner === null && target !== null) {
    const counts = await dbCountUserData();
    const localItems = counts.routines + counts.logs;
    // La nube solo se mira si hace falta (primera vez de la cuenta, con algo
    // que pasarle): sin red tarda, y lo demás no depende de ella.
    const cloudHasData =
      localItems > 0 && !targetFile ? await accountHasCloudData(target) : null;
    const plan = planAdoption({
      fromOwner: from.owner,
      target,
      localItems,
      targetHasSpace: !!targetFile,
      cloudHasData,
    });
    if (plan === 'ask') {
      adopt = await ask(counts);
      // Lo que se haya guardado con la pregunta abierta, aún en su fichero.
      await flushPersistence();
    } else {
      adopt = plan === 'adopt';
    }
  }

  let carriedData: CarriedData | null = null;
  if (target !== null && adopt) {
    try {
      carriedData = await carriedFor(target);
    } catch (error) {
      // Sin saber qué es ya de la cuenta no se puede pasar sin duplicar ni
      // perder: se queda sin cuenta, y el próximo inicio de sesión lo pregunta.
      console.warn('Lo de sin cuenta no se ha podido pasar:', error);
      adopt = false;
    }
  }

  if (target !== null && carriedData && !targetFile) {
    // Primera vez de la cuenta en el móvil: el fichero sin cuenta pasa a ser
    // suyo tal cual (con su peso, retos y copias) y sube entero a su nube.
    const renamed = getForeignIds();
    if (renamed) {
      // Antes de cambiar de dueño: si la app se cierra a medias, sigue siendo
      // lo de sin cuenta y se vuelve a empezar.
      await saveAppData(carriedData.data);
      setStoredChallengeWins(carriedData.wins);
      setForeignIds(false);
    }
    setStoredSpaceFile(target, from.file);
    setStoredSpaceFile(null, null);
    await resetSyncState(target);
    beginSpace(from.file, target, true);
    // Los logros ya avisados eran de lo de sin cuenta: con el historial de la
    // nube saldría un "¡Nuevo logro!" por cada uno de antes. Sin la lista, la
    // primera vez se apuntan todos en silencio (como en un móvil nuevo).
    clearStoredSeenBadges();
    await dbEnqueueAll({ discardPending: renamed });
  } else if (target !== null && carriedData && targetFile) {
    // La cuenta ya tenía espacio: lo de sin cuenta se le añade y el fichero
    // sin cuenta se borra (el siguiente "sin cuenta" empieza vacío).
    const carried: Carried = {
      ...carriedData,
      weights: await getCardioWeightHistory(),
      barWeights: getStoredBarWeights(),
    };
    await openSpace(targetFile, target);
    await mergeCarried(carried);
    setStoredSpaceFile(null, null);
    await deleteDbFile(from.file);
  } else if (target !== null) {
    let file = targetFile;
    if (!file) {
      file = newSpaceFile();
      setStoredSpaceFile(target, file);
      await resetSyncState(target);
    }
    await openSpace(file, target, !targetFile);
  } else {
    await openSpace(anonSpaceFile(), null);
  }

  const data = await loadOpenSpace();
  reloadChallengeWins();
  await reloadBodyWeight();
  return data;
}
