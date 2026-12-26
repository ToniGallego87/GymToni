import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WorkoutDay, WorkoutLog, WorkoutRoutine } from '../../types';
import { supabase } from '../supabase';
import { upsertTolerant } from './optionalColumns';
import {
  WIPE_CLEAR,
  applyRemoteChanges,
  dbLinkedRoutineIds,
  deleteOutboxEntries,
  getOutboxBatch,
  getPendingOutboxIds,
  incrementOutboxAttempts,
  loadAppDataFromDb,
  type OutboxRow,
  type PendingLocalIds,
  type RemoteChanges,
  type RemoteTableChange,
} from '../db';
import { dayToRows, logToRows, routineToRows } from '../db/mappers';
import {
  cloudDayRow,
  cloudExerciseNoteRow,
  cloudExerciseRow,
  cloudRoutineRow,
  own,
} from './cloudRows';
import type { ExerciseNoteRow } from '../db/mappers';
// Un fallo de red no es culpa de la entrada: no cuenta como intento (o estar
// sin cobertura un rato acabaría descartando cambios válidos).
import { isNetworkError } from './errors';
import { getSpaceOwner } from '../dataSpace';
import { CARDIO_ONLY_DAY_ID } from '../cardio';
import { getChallengeWins, mergeChallengeWins } from '../level';

// Motor de sincronización incremental (Fase 3). Push + pull artesanales sobre el
// `sync_outbox` y las tablas espejo de Supabase.
//
//  · PUSH: vacía el outbox → upsert/delete en la nube. Cada fila subida lleva
//    `updated_at = ahora` (hora del PUSH, no de la edición): así cualquier cambio
//    queda por encima del cursor de todos los dispositivos y siempre se propaga.
//    El last-write-wins es, por tanto, "gana el último en subir" (suficiente para
//    datos de gimnasio de un mismo usuario en varios dispositivos).
//  · PULL: baja las filas del usuario con `updated_at > cursor` (incluidos los
//    tombstones `deleted`) y las aplica al SQLite local sin re-encolarlas.
//  · CURSOR: por usuario y dispositivo (AsyncStorage). Avanza al mayor
//    `updated_at` visto.
//
// La integridad relacional no depende de FKs (las tablas espejo no las tienen):
// se reconcilia por parentesco (marcar borrados los hijos que ya no están).

const isWeb = Platform.OS === 'web';
const UPSERT_CHUNK = 500;
// Los ids viajan en la URL (filtro `in`): con uuid (36 caracteres) y los de las
// series (`uuid:orden`), 100 por lote deja la petición lejos del límite de URL.
const DELETE_CHUNK = 100;
const PULL_PAGE = 1000;

type Row = Record<string, unknown>;

export interface SyncResult {
  pushed: number;
  pulled: number;
  /** Subió y bajó todo (false: no corrió, o se cortó sin red). */
  complete: boolean;
}

// Un único sync a la vez: el disparo por foreground, por login y el debounced
// tras escribir pueden solaparse. El resto se ignora (ya hay uno en curso).
let running = false;

/**
 * ¿La BD abierta es de esta cuenta y ya está cargada? Lo que hay en el móvil va
 * por espacios (lib/dataSpace.ts): sin esto, un sync lanzado justo al cambiar
 * de cuenta subiría lo de un espacio a otra cuenta o bajaría lo de una cuenta
 * al espacio de otra.
 */
function ownsOpenSpace(userId: string): boolean {
  return getSpaceOwner() === userId;
}

/** Espera a que acabe el sync en curso (lo usa el cambio de espacio). */
export async function waitForSyncIdle(): Promise<void> {
  while (running) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

/**
 * Olvida por dónde iba el sync de una cuenta: el siguiente baja todo (y repite
 * la migración de `cardio_entries`, que es idempotente). Al estrenar o adoptar
 * el espacio de una cuenta: su fichero aún no tiene nada de su nube, y un
 * cursor de antes se saltaría lo ya subido.
 */
export async function resetSyncState(userId: string): Promise<void> {
  await AsyncStorage.multiRemove([
    cursorKey(userId),
    lastSyncKey(userId),
    cardioBackfillKey(userId),
  ]);
  notifyLastSync(userId);
}

// ─────────────────────────── Cursor / metadatos ───────────────────────────

const cursorKey = (userId: string) => `gymbro_sync_cursor_${userId}`;
const lastSyncKey = (userId: string) => `gymbro_sync_last_${userId}`;
const cardioBackfillKey = (userId: string) =>
  `gymbro_cardio_entries_backfill_${userId}`;

// Avisa a las pantallas abiertas (Datos y nube, Configuración) de cada hora de
// sync nueva: el sync de fondo corre sin ellas, y sin aviso su "Última
// sincronización" se quedaba con la hora que leyeron al abrirse.
const lastSyncListeners = new Set<(userId: string) => void>();

export function subscribeLastSync(
  listener: (userId: string) => void
): () => void {
  lastSyncListeners.add(listener);
  return () => {
    lastSyncListeners.delete(listener);
  };
}

function notifyLastSync(userId: string): void {
  for (const listener of lastSyncListeners) listener(userId);
}

async function setLastSync(userId: string, at: number): Promise<void> {
  await AsyncStorage.setItem(lastSyncKey(userId), String(at));
  notifyLastSync(userId);
}

async function getCursor(userId: string): Promise<number> {
  const raw = await AsyncStorage.getItem(cursorKey(userId));
  const n = raw ? Number(raw) : 0;
  return Number.isFinite(n) ? n : 0;
}

async function setCursor(userId: string, value: number): Promise<void> {
  await AsyncStorage.setItem(cursorKey(userId), String(value));
}

// Tras un backup/restore completo (Fase 2) el cliente ya está al día: se fija el
// cursor a ese instante para que el primer pull incremental no rebaje todo otra vez.
export async function markSynced(userId: string, at: number): Promise<void> {
  await setCursor(userId, at);
  await setLastSync(userId, at);
}

export async function getLastSync(userId: string): Promise<number | null> {
  const raw = await AsyncStorage.getItem(lastSyncKey(userId));
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) ? n : null;
}

// ─────────────────────────── PUSH (local → nube) ───────────────────────────

// Las filas del plan (rutina, días, ejercicios) salen de lib/cloud/cloudRows.ts,
// que comparte la copia completa: quita las columnas solo locales y recorta los
// textos a los topes de la nube.

async function cloudUpsert(table: string, rows: Row[]): Promise<void> {
  for (let i = 0; i < rows.length; i += UPSERT_CHUNK) {
    const error = await upsertTolerant(
      table,
      rows.slice(i, i + UPSERT_CHUNK),
      (chunk) => supabase.from(table).upsert(chunk)
    );
    if (error) throw new Error(`${table} upsert: ${error.message}`);
  }
}

async function cloudMarkDeleted(
  table: string,
  ids: string[],
  userId: string,
  now: number
): Promise<void> {
  for (let i = 0; i < ids.length; i += DELETE_CHUNK) {
    const slice = ids.slice(i, i + DELETE_CHUNK);
    const { error } = await supabase
      .from(table)
      .update({ deleted: true, updated_at: now })
      .eq('user_id', userId)
      .in('id', slice);
    if (error) throw new Error(`${table} delete: ${error.message}`);
  }
}

async function fetchChildIds(
  table: string,
  parentCol: string,
  parentIds: string[],
  userId: string
): Promise<string[]> {
  // Por lotes (los ids van en la URL) y por páginas (PostgREST corta a 1000
  // filas).
  const ids: string[] = [];
  for (let i = 0; i < parentIds.length; i += DELETE_CHUNK) {
    const slice = parentIds.slice(i, i + DELETE_CHUNK);
    const rows = await scanAll(table, (from, to) =>
      supabase
        .from(table)
        .select('id')
        .eq('user_id', userId)
        .eq('deleted', false)
        .in(parentCol, slice)
        .order('id', { ascending: true })
        .range(from, to)
    );
    ids.push(...rows.map((r) => r.id as string));
  }
  return ids;
}

/** Lee una consulta entera, de página en página. */
async function scanAll(
  table: string,
  page: (
    from: number,
    to: number
  ) => PromiseLike<{
    data: unknown[] | null;
    error: { message: string } | null;
  }>
): Promise<Row[]> {
  const rows: Row[] = [];
  for (let from = 0; ; from += PULL_PAGE) {
    const { data, error } = await page(from, from + PULL_PAGE - 1);
    if (error) throw new Error(`${table} scan: ${error.message}`);
    rows.push(...((data ?? []) as Row[]));
    if ((data ?? []).length < PULL_PAGE) return rows;
  }
}

// Marca borrados en la nube los hijos que ya no existen en local. Devuelve los
// ids realmente eliminados (para propagar el borrado a sus propios hijos).
async function reconcileChildren(
  table: string,
  parentCol: string,
  parentIds: string[],
  keepIds: string[],
  userId: string,
  now: number
): Promise<string[]> {
  const existing = await fetchChildIds(table, parentCol, parentIds, userId);
  const keep = new Set(keepIds);
  const toDelete = existing.filter((id) => !keep.has(id));
  if (toDelete.length) await cloudMarkDeleted(table, toDelete, userId, now);
  return toDelete;
}

async function pushRoutineUpsert(
  routine: WorkoutRoutine,
  userId: string,
  now: number
): Promise<void> {
  // Una rutina enlazada de la comunidad no se sube (sus ids son de su dueño):
  // el outbox ni siquiera la encola, pero si llegara una entrada antigua se
  // descarta aquí antes de chocar contra la RLS.
  if (routine.linkedOwnerId) return;

  const { routine: routineRow, days, exercises } = routineToRows(routine);
  await cloudUpsert('routines', [cloudRoutineRow(routineRow, userId, now)]);

  const dayIds = days.map((d) => d.id);
  const removedDays = await reconcileChildren(
    'workout_days',
    'routines_id',
    [routine.id],
    dayIds,
    userId,
    now
  );
  if (days.length)
    await cloudUpsert(
      'workout_days',
      days.map((d) => cloudDayRow(d, userId, now))
    );

  // Reconciliar ejercicios: alcance = días vivos + días eliminados (para arrastrar
  // los ejercicios de un día que se borró entero).
  const exerciseScope = [...dayIds, ...removedDays];
  await reconcileChildren(
    'exercises',
    'workout_days_id',
    exerciseScope,
    exercises.map((e) => e.id),
    userId,
    now
  );
  if (exercises.length)
    await cloudUpsert(
      'exercises',
      exercises.map((e) => cloudExerciseRow(e, userId, now))
    );
}

/**
 * Sube el borrado de una rutina, salvo que en la nube tenga entrenos de fuerza:
 * con ellos no se puede borrar, así que son de otro móvil y este aún no los
 * había bajado (la veía "Sin estrenar"). Entonces no se borra nada y el
 * siguiente pull la devuelve entera. Devuelve si la ha borrado.
 */
async function pushRoutineDelete(
  routineId: string,
  userId: string,
  now: number
): Promise<boolean> {
  // El cardio suelto que la lleva no cuenta: no es suyo (ver dbDeleteRoutine).
  const logRows = await scanAll('workout_logs', (from, to) =>
    supabase
      .from('workout_logs')
      .select('id, cardio_only, workout_days_id')
      .eq('user_id', userId)
      .eq('deleted', false)
      .eq('routines_id', routineId)
      .order('id', { ascending: true })
      .range(from, to)
  );
  if (
    logRows.some(
      (r) => !r.cardio_only && r.workout_days_id !== CARDIO_ONLY_DAY_ID
    )
  ) {
    // Cursor a cero: en local ya no está y sus filas son de antes del cursor.
    await setCursor(userId, 0);
    return false;
  }

  const dayIds = await fetchChildIds(
    'workout_days',
    'routines_id',
    [routineId],
    userId
  );
  if (dayIds.length) {
    await cloudMarkDeleted('workout_days', dayIds, userId, now);
    const exIds = await fetchChildIds(
      'exercises',
      'workout_days_id',
      dayIds,
      userId
    );
    if (exIds.length) await cloudMarkDeleted('exercises', exIds, userId, now);
  }

  // Las notas de sus ejercicios, como en local (dbDeleteRoutine).
  await tolerateExerciseNotes(async () => {
    const noteIds = await fetchChildIds(
      'exercise_notes',
      'routines_id',
      [routineId],
      userId
    );
    if (noteIds.length)
      await cloudMarkDeleted('exercise_notes', noteIds, userId, now);
  });

  await cloudMarkDeleted('routines', [routineId], userId, now);
  return true;
}

// Tablas que borra `pushCloudWipe`: todo lo del plan y del historial. NO
// `user_settings` (la rutina activa va en su propia entrada, a null) ni lo
// social (perfil, seguidores, likes, comentarios): eso es de la cuenta, no de
// los datos, y se va con "Eliminar la cuenta".
const WIPE_TABLES = [
  'log_sets',
  'exercise_logs',
  'cardio_logs',
  'workout_logs',
  'exercises',
  'workout_days',
  'routines',
] as const;

/**
 * Marca borrado en la nube TODO lo de la cuenta ("Borrar datos" con cuenta, o
 * el paso previo a reemplazarla al importar). Por usuario y no por ids: así
 * cae también lo que este móvil aún no había bajado. Los demás dispositivos
 * reciben los tombstones en su pull y lo borran. Las rutinas públicas dejan de
 * verse en Comunidad (las lecturas públicas piden `deleted = false`).
 */
async function pushCloudWipe(userId: string, now: number): Promise<void> {
  // De una vez y en una sola transacción: a medias, otro móvil bajaría un
  // estado parcial. Sin la función en la nube (SQL sin aplicar), por tablas.
  const { error: rpcError } = await supabase.rpc('wipe_my_data', {
    stamp: now,
  });
  if (!rpcError) return;
  if (
    !/PGRST202|could not find the function/i.test(
      `${rpcError.code ?? ''} ${rpcError.message}`
    )
  )
    throw new Error(`wipe_my_data: ${rpcError.message}`);
  const wipe = async (table: string) => {
    const { error } = await supabase
      .from(table)
      .update({ deleted: true, updated_at: now })
      .eq('user_id', userId)
      .eq('deleted', false);
    if (error) throw new Error(`${table} wipe: ${error.message}`);
  };
  for (const table of WIPE_TABLES) await wipe(table);
  // Las dos tablas nuevas pueden no existir aún en la nube (SQL sin aplicar):
  // eso sí se tolera; cualquier otro fallo, no (el borrado quedaría a medias).
  for (const table of ['cardio_entries', 'exercise_notes']) {
    try {
      await wipe(table);
    } catch (e) {
      if (!isMissingTableError(e)) throw e;
    }
  }
}

/**
 * Deja dicho en la nube que la cuenta borró sus datos (`wiped_at`): los demás
 * móviles quitan entonces también sus rutinas enlazadas, que no se suben y no
 * les llegan como borradas. Este móvil ya no las tiene, y lo que enlace desde
 * ahora no es de ese borrado (`ownClear`).
 */
let ownClear = 0;
async function markCloudCleared(userId: string, now: number): Promise<void> {
  await cloudUpsert('user_settings', [
    { user_id: userId, wiped_at: now, updated_at: now },
  ]);
  ownClear = now;
}

async function pushDayUpsert(
  routineId: string,
  day: WorkoutDay,
  userId: string,
  now: number
): Promise<void> {
  const { day: dayRow, exercises } = dayToRows(routineId, day);
  await cloudUpsert('workout_days', [cloudDayRow(dayRow, userId, now)]);
  await reconcileChildren(
    'exercises',
    'workout_days_id',
    [day.id],
    exercises.map((e) => e.id),
    userId,
    now
  );
  if (exercises.length)
    await cloudUpsert(
      'exercises',
      exercises.map((e) => cloudExerciseRow(e, userId, now))
    );
}

async function pushLogUpsert(
  log: WorkoutLog,
  userId: string,
  now: number
): Promise<void> {
  const {
    log: logRow,
    exerciseLogs,
    logSets,
    cardio,
    cardioEntries,
  } = logToRows(log);
  await cloudUpsert('workout_logs', [own(logRow, userId, now)]);

  const exLogIds = exerciseLogs.map((e) => e.id);
  const removedExLogs = await reconcileChildren(
    'exercise_logs',
    'workout_logs_id',
    [log.id],
    exLogIds,
    userId,
    now
  );
  if (exerciseLogs.length)
    await cloudUpsert(
      'exercise_logs',
      exerciseLogs.map((e) => own(e, userId, now))
    );

  const setScope = [...exLogIds, ...removedExLogs];
  await reconcileChildren(
    'log_sets',
    'exercise_logs_id',
    setScope,
    logSets.map((s) => s.id),
    userId,
    now
  );
  if (logSets.length)
    await cloudUpsert(
      'log_sets',
      logSets.map((s) => own(s, userId, now))
    );

  await reconcileChildren(
    'cardio_logs',
    'workout_logs_id',
    [log.id],
    cardio ? [cardio.id] : [],
    userId,
    now
  );
  if (cardio) await cloudUpsert('cardio_logs', [own(cardio, userId, now)]);

  await tolerateCardioEntries(async () => {
    await reconcileChildren(
      'cardio_entries',
      'workout_logs_id',
      [log.id],
      cardioEntries.map((e) => e.id),
      userId,
      now
    );
    if (cardioEntries.length)
      await cloudUpsert(
        'cardio_entries',
        cardioEntries.map((e) => own(e, userId, now))
      );
  });
}

/**
 * `cardio_entries` es nueva: si la tabla aún no existe en la nube (SQL sin
 * aplicar) o falla, no puede tumbar la subida del log entero, porque el texto
 * de `cardio_logs` sigue llevando el dato. Sin red sí se propaga (aborta el
 * push y se reintenta).
 */
async function tolerateCardioEntries(
  work: () => Promise<unknown>
): Promise<void> {
  try {
    await work();
  } catch (e) {
    if (isNetworkError(e)) throw e;
    console.warn('cardio_entries:', e instanceof Error ? e.message : e);
  }
}

/**
 * `exercise_notes` es nueva: sin la tabla en la nube (SQL sin aplicar), borrar
 * una rutina no puede fallar por sus notas. Sin red sí se propaga.
 */
async function tolerateExerciseNotes(
  work: () => Promise<unknown>
): Promise<void> {
  try {
    await work();
  } catch (e) {
    if (isNetworkError(e)) throw e;
    console.warn('exercise_notes:', e instanceof Error ? e.message : e);
  }
}

async function markLogsDeleted(
  logIds: string[],
  userId: string,
  now: number
): Promise<void> {
  await cloudMarkDeleted('workout_logs', logIds, userId, now);
  const exLogIds = await fetchChildIds(
    'exercise_logs',
    'workout_logs_id',
    logIds,
    userId
  );
  if (exLogIds.length) {
    await cloudMarkDeleted('exercise_logs', exLogIds, userId, now);
    const setIds = await fetchChildIds(
      'log_sets',
      'exercise_logs_id',
      exLogIds,
      userId
    );
    if (setIds.length) await cloudMarkDeleted('log_sets', setIds, userId, now);
  }
  const cardioIds = await fetchChildIds(
    'cardio_logs',
    'workout_logs_id',
    logIds,
    userId
  );
  if (cardioIds.length)
    await cloudMarkDeleted('cardio_logs', cardioIds, userId, now);
  await tolerateCardioEntries(async () => {
    const entryIds = await fetchChildIds(
      'cardio_entries',
      'workout_logs_id',
      logIds,
      userId
    );
    if (entryIds.length)
      await cloudMarkDeleted('cardio_entries', entryIds, userId, now);
  });
}

async function pushSettings(
  payload: string | null,
  userId: string,
  now: number
): Promise<void> {
  const parsed = payload
    ? (JSON.parse(payload) as {
        active: string | null;
        selected: string | null;
      })
    : { active: null, selected: null };
  const { error } = await supabase.from('user_settings').upsert({
    user_id: userId,
    active_routine_id: parsed.active,
    selected_routine_id: parsed.selected,
    updated_at: now,
  });
  if (error) throw new Error(`user_settings: ${error.message}`);
}

/**
 * Plan (rutinas y días) tal cual está AHORA en local, para subirlo en lugar
 * del snapshot que se guardó al encolar.
 *
 * El snapshot del outbox es de cuando se hizo el cambio. Si una entrada de
 * rutina falla por algo que no es la red y se reintenta DESPUÉS de una entrada
 * de día más reciente, subía la rutina vieja: `reconcileChildren` marcaba
 * como borrado en la nube el ejercicio que ese día había añadido y el
 * siguiente pull lo borraba en local (un ejercicio "desaparecido" de la
 * rutina con su historial intacto). Subir siempre el estado local actual es
 * exactamente el last-write-wins que quiere este motor.
 */
interface LocalPlan {
  routines: WorkoutRoutine[];
}

async function loadLocalPlan(): Promise<LocalPlan> {
  const data = await loadAppDataFromDb();
  return { routines: data?.routines ?? [] };
}

async function applyOutboxEntry(
  entry: OutboxRow,
  userId: string,
  now: number,
  plan: LocalPlan
): Promise<void> {
  switch (entry.entity) {
    case 'routine': {
      if (entry.op === 'delete') {
        if (!(await pushRoutineDelete(entry.entity_id, userId, now)))
          throw new DeleteRefused();
        return;
      }
      // Si ya no está en local, vendrá (o vino) su entrada de borrado: no hay
      // que resucitarla en la nube con el snapshot.
      const routine = plan.routines.find((r) => r.id === entry.entity_id);
      if (!routine) return;
      return pushRoutineUpsert(routine, userId, now);
    }
    case 'workout_day': {
      if (entry.op === 'delete') return; // los días se borran vía la rutina
      const owner = plan.routines.find((r) =>
        r.days.some((d) => d.id === entry.entity_id)
      );
      const day = owner?.days.find((d) => d.id === entry.entity_id);
      // Una rutina enlazada es de otra persona: sus días no se suben (la RLS
      // los rechazaría y la entrada se envenenaría hasta agotar reintentos).
      if (!owner || !day || owner.linkedOwnerId) return;
      return pushDayUpsert(owner.id, day, userId, now);
    }
    case 'workout_log':
      if (entry.op === 'delete')
        return markLogsDeleted([entry.entity_id], userId, now);
      return pushLogUpsert(
        JSON.parse(entry.payload ?? '{}') as WorkoutLog,
        userId,
        now
      );
    case 'settings':
      return pushSettings(entry.payload, userId, now);
    case 'wipe':
      await pushCloudWipe(userId, now);
      if (entry.payload === WIPE_CLEAR) await markCloudCleared(userId, now);
      return;
    case 'exercise_note':
      // Upsert suelto (sin hijos). Se sube el snapshot: el outbox guarda solo
      // el último cambio de cada nota (ver dbUpsertExerciseNote).
      try {
        await cloudUpsert('exercise_notes', [
          cloudExerciseNoteRow(
            JSON.parse(entry.payload ?? '{}') as ExerciseNoteRow,
            userId,
            now
          ),
        ]);
      } catch (e) {
        // Sin la tabla en la nube (SQL sin aplicar) la nota no es mala: se
        // queda pendiente, sin gastar intentos, y sube cuando exista. Si no,
        // a los cinco intentos se descartaría y no subiría nunca.
        if (!isNetworkError(e) && isMissingTableError(e)) {
          throw new PushDeferred();
        }
        throw e;
      }
      return;
    default:
      return;
  }
}

const MAX_OUTBOX_ATTEMPTS = 5;

/** La entrada no se puede subir AÚN (no es mala): se deja en el outbox. */
class PushDeferred extends Error {}

/** La nube tiene entrenos de esa rutina: no se borra (ver pushRoutineDelete). */
class DeleteRefused extends Error {}

/** ¿Falla porque la tabla no existe en la nube? (PostgREST PGRST205 / 42P01) */
export function isMissingTableError(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e ?? '');
  return /could not find the table|relation .* does not exist|PGRST205|42P01/i.test(
    message
  );
}

// Entradas que se suben por pasada (lo que pide `getOutboxBatch`).
const OUTBOX_BATCH = 500;

// Hora de cada entrada subida, estrictamente creciente. Con una sola hora para
// todo el push, otro dispositivo que hiciera pull a medias fijaba su cursor en
// ella y ya no bajaba lo que se subía después con la misma hora (`gt`): tras
// un borrado total, perdía lo que se volvía a subir.
let lastStamp = 0;
function nextStamp(): number {
  lastStamp = Math.max(Date.now(), lastStamp + 1);
  return lastStamp;
}

async function pushOutbox(
  userId: string
): Promise<{ pushed: number; aborted: boolean; full: boolean }> {
  const batch = await getOutboxBatch(OUTBOX_BATCH);
  if (!batch.length) return { pushed: 0, aborted: false, full: false };

  // El plan se lee UNA vez por push, y solo si hay rutinas o días que subir.
  const needsPlan = batch.some(
    (e) =>
      (e.entity === 'routine' || e.entity === 'workout_day') &&
      e.op !== 'delete'
  );
  const plan: LocalPlan = needsPlan ? await loadLocalPlan() : { routines: [] };
  const done: string[] = []; // subidas OK o descartadas (envenenadas)
  const failed: string[] = []; // fallaron por entrada mala → +1 intento
  let aborted = false;
  // Tras un borrado que no procede, tampoco vale la rutina activa que dejó en
  // este móvil: pisaría la del que sí la entrena. Baja la de la nube.
  let refused = false;
  for (const entry of batch) {
    if (refused && entry.entity === 'settings') {
      done.push(entry.id);
      continue;
    }
    // Una entrada que agota los reintentos se descarta para no bloquear la cola
    // detrás de ella (un cambio corrupto no debe congelar todo el sync). El
    // borrado total no: descartado a medias dejaría la nube con lo que no llegó
    // a borrar (rutinas sin días, entrenos sin series), y se reintenta entero.
    if (entry.attempts >= MAX_OUTBOX_ATTEMPTS && entry.entity !== 'wipe') {
      done.push(entry.id);
      continue;
    }
    try {
      await applyOutboxEntry(entry, userId, nextStamp(), plan);
      done.push(entry.id);
    } catch (e) {
      if (e instanceof PushDeferred) continue;
      if (e instanceof DeleteRefused) {
        refused = true;
        done.push(entry.id);
        continue;
      }
      // Sin red: abortar el push dejando todo pendiente (se reintenta al volver
      // la cobertura), sin penalizar intentos. Entrada mala: contar el intento y
      // seguir con las demás en vez de abortar el push entero.
      if (isNetworkError(e)) {
        aborted = true;
        break;
      }
      failed.push(entry.id);
      // Lo que va detrás de un borrado total cuenta con que ya se hizo: si
      // subiera ahora, el reintento del borrado se lo llevaría por delante.
      if (entry.entity === 'wipe') {
        aborted = true;
        break;
      }
    }
  }
  await deleteOutboxEntries(done);
  await incrementOutboxAttempts(failed);
  return {
    pushed: done.length,
    aborted,
    full: batch.length >= OUTBOX_BATCH,
  };
}

// ─────────────────────────── PULL (nube → local) ───────────────────────────

function coerceRow(r: Row): Row {
  // Las columnas bigint (created_at/updated_at) llegan como STRING para no perder
  // precisión; en local son INTEGER y la lógica de semanas las trata como número.
  const out: Row = { ...r };
  if (r.created_at != null) out.created_at = Number(r.created_at);
  if (r.updated_at != null) out.updated_at = Number(r.updated_at);
  return out;
}

interface PulledTable {
  change: RemoteTableChange;
  maxUpdated: number;
}

async function pullTable(
  table: string,
  userId: string,
  cursor: number
): Promise<PulledTable> {
  const upserts: Row[] = [];
  const deletes: Row[] = [];
  let maxUpdated = cursor;

  for (let from = 0; ; from += PULL_PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .gt('updated_at', cursor)
      // Orden TOTAL (updated_at + id): un push sube muchas filas con el mismo
      // updated_at y, sin desempate, la misma fila podría repetirse entre
      // páginas y otra perderse.
      .order('updated_at', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + PULL_PAGE - 1);
    if (error) throw new Error(`${table} pull: ${error.message}`);
    const page = data ?? [];
    for (const raw of page) {
      const row = coerceRow(raw as Row);
      const u = row.updated_at as number;
      if (u > maxUpdated) maxUpdated = u;
      if (row.deleted) deletes.push(row);
      else upserts.push(row);
    }
    if (page.length < PULL_PAGE) break;
  }

  return { change: { upserts, deletes }, maxUpdated };
}

/**
 * Quita de lo bajado todo lo que tenga un cambio local pendiente de subir.
 *
 * El pull se baja de vuelta las filas que este mismo dispositivo acaba de subir
 * (llevan `updated_at = ahora`, por encima del cursor). Si entre el push y el
 * pull la sesión ha seguido escribiendo —el registro autoguarda serie a serie—,
 * la fila de la nube ya está obsoleta y aplicarla RESUCITA lo que en local ya
 * no está: era el origen de los entrenos duplicados (el día repetido abre semana
 * nueva, ver lib/weeks.ts). Lo mismo si el push corta a medias por falta de red.
 *
 * No se pierde nada: el cambio local sigue en el outbox y el siguiente push lo
 * sube, que es exactamente el last-write-wins de este motor ("gana el último en
 * subir"). Los hijos de un padre saltado se saltan también: si no, el pull
 * reinsertaría los ejercicios y series de la versión vieja del entreno.
 *
 * Vale igual para los UPSERTS y para los BORRADOS. Hasta 0.8.1 solo se filtraban
 * los upserts y los tombstones se aplicaban siempre, que es justo el lado que no
 * perdona: un upsert mal aplicado lo corrige el push siguiente, pero el borrado
 * es un DELETE real contra el SQLite local y no hay de dónde recuperarlo.
 */
export function dropPendingLocal(
  changes: RemoteChanges,
  pending: PendingLocalIds
): RemoteChanges {
  const routineIds = new Set(pending.routines);
  const dayIds = new Set(pending.days);
  const logIds = new Set(pending.logs);
  const exerciseIds = new Set(pending.exercises ?? []);
  const noteIds = new Set(pending.notes ?? []);
  if (!routineIds.size && !dayIds.size && !logIds.size && !noteIds.size)
    return changes;

  const idOf = (row: Row): string => String(row.id ?? '');
  const parentOf = (row: Row, col: string): string => String(row[col] ?? '');

  const skippedDays = new Set<string>();
  const skippedExerciseLogs = new Set<string>();

  const routines: RemoteTableChange = {
    upserts: changes.routines.upserts.filter((r) => !routineIds.has(idOf(r))),
    deletes: changes.routines.deletes.filter((r) => !routineIds.has(idOf(r))),
  };

  const workoutDays: RemoteTableChange = {
    upserts: changes.workoutDays.upserts.filter((r) => {
      const skip =
        dayIds.has(idOf(r)) || routineIds.has(parentOf(r, 'routines_id'));
      if (skip) skippedDays.add(idOf(r));
      return !skip;
    }),
    deletes: changes.workoutDays.deletes.filter((r) => !dayIds.has(idOf(r))),
  };

  const exercises: RemoteTableChange = {
    upserts: changes.exercises.upserts.filter((r) => {
      const day = parentOf(r, 'workout_days_id');
      return !dayIds.has(day) && !skippedDays.has(day);
    }),
    // Un borrado suelto de un ejercicio de un día pendiente es la versión
    // vieja de la nube: el push del día lo vuelve a subir entero.
    deletes: changes.exercises.deletes.filter((r) => !exerciseIds.has(idOf(r))),
  };

  const workoutLogs: RemoteTableChange = {
    upserts: changes.workoutLogs.upserts.filter((r) => !logIds.has(idOf(r))),
    deletes: changes.workoutLogs.deletes.filter((r) => !logIds.has(idOf(r))),
  };

  // Los hijos se filtran por el log padre TAMBIÉN al borrar, no solo al
  // insertar. Si el log tiene cambios locales sin subir, el tombstone que baja
  // es la versión vieja de la nube y el push pendiente ya lo corrige: aplicarlo
  // borra en local algo que localmente está vivo, y sin vuelta atrás (el DELETE
  // es real, no una marca). Es lo que vació el cardio al separarlo de la fuerza.
  const exerciseLogs: RemoteTableChange = {
    upserts: changes.exerciseLogs.upserts.filter((r) => {
      const skip = logIds.has(parentOf(r, 'workout_logs_id'));
      if (skip) skippedExerciseLogs.add(idOf(r));
      return !skip;
    }),
    deletes: changes.exerciseLogs.deletes.filter(
      (r) => !logIds.has(parentOf(r, 'workout_logs_id'))
    ),
  };

  const logSets: RemoteTableChange = {
    upserts: changes.logSets.upserts.filter(
      (r) => !skippedExerciseLogs.has(parentOf(r, 'exercise_logs_id'))
    ),
    deletes: changes.logSets.deletes.filter(
      (r) => !skippedExerciseLogs.has(parentOf(r, 'exercise_logs_id'))
    ),
  };

  const cardioLogs: RemoteTableChange = {
    upserts: changes.cardioLogs.upserts.filter(
      (r) => !logIds.has(parentOf(r, 'workout_logs_id'))
    ),
    deletes: changes.cardioLogs.deletes.filter(
      (r) => !logIds.has(parentOf(r, 'workout_logs_id'))
    ),
  };

  const cardioEntries: RemoteTableChange = {
    upserts: changes.cardioEntries.upserts.filter(
      (r) => !logIds.has(parentOf(r, 'workout_logs_id'))
    ),
    deletes: changes.cardioEntries.deletes.filter(
      (r) => !logIds.has(parentOf(r, 'workout_logs_id'))
    ),
  };

  // Una nota con cambios sin subir manda sobre la de la nube (y no se borra
  // en local por un borrado viejo: el push la vuelve a subir).
  const exerciseNotes: RemoteTableChange = {
    upserts: changes.exerciseNotes.upserts.filter((r) => !noteIds.has(idOf(r))),
    deletes: changes.exerciseNotes.deletes.filter((r) => !noteIds.has(idOf(r))),
  };

  return {
    routines,
    workoutDays,
    exercises,
    workoutLogs,
    exerciseLogs,
    logSets,
    cardioLogs,
    cardioEntries,
    exerciseNotes,
    settings: changes.settings,
  };
}

function countChanges(changes: RemoteChanges): number {
  const tables: RemoteTableChange[] = [
    changes.routines,
    changes.workoutDays,
    changes.exercises,
    changes.workoutLogs,
    changes.exerciseLogs,
    changes.logSets,
    changes.cardioLogs,
    changes.cardioEntries,
    changes.exerciseNotes,
  ];
  return (
    tables.reduce((n, t) => n + t.upserts.length + t.deletes.length, 0) +
    (changes.settings ? 1 : 0)
  );
}

/**
 * ¿Hay en la nube algo posterior al cursor? Una sola petición (la función
 * `sync_max_updated` de supabase/schema.sql) en vez de las ocho del pull, que
 * en un arranque en frío tardaban ~8 s para devolver casi siempre nada. Si la
 * función no existe o falla, se responde "sí" y se hace el pull completo de
 * siempre: el atajo nunca puede saltarse cambios.
 */
async function remoteHasChanges(cursor: number): Promise<boolean> {
  const { data, error } = await supabase.rpc('sync_max_updated');
  if (error || data == null) return true;
  return Number(data) > cursor;
}

async function pullDelta(
  userId: string,
  cursor: number
): Promise<{ pulled: number; newCursor: number }> {
  if (!(await remoteHasChanges(cursor))) {
    return { pulled: 0, newCursor: cursor };
  }
  const [
    routines,
    workoutDays,
    exercises,
    workoutLogs,
    exerciseLogs,
    logSets,
    cardioLogs,
    cardioEntries,
    exerciseNotes,
  ] = await Promise.all([
    pullTable('routines', userId, cursor),
    pullTable('workout_days', userId, cursor),
    pullTable('exercises', userId, cursor),
    pullTable('workout_logs', userId, cursor),
    pullTable('exercise_logs', userId, cursor),
    pullTable('log_sets', userId, cursor),
    pullTable('cardio_logs', userId, cursor),
    // Tolerante: sin la tabla en la nube el pull sigue (solo el cardio de antes
    // baja entero, por su texto de legado).
    pullTable('cardio_entries', userId, cursor).catch((e) => {
      if (isNetworkError(e)) throw e;
      return {
        change: { upserts: [], deletes: [] },
        maxUpdated: cursor,
      } as PulledTable;
    }),
    // Igual de tolerante: sin la tabla, las notas se quedan en este móvil.
    pullTable('exercise_notes', userId, cursor).catch((e) => {
      if (isNetworkError(e)) throw e;
      return {
        change: { upserts: [], deletes: [] },
        maxUpdated: cursor,
      } as PulledTable;
    }),
  ]);

  // Ajustes del usuario (rutina activa/seleccionada): fila única por usuario.
  let settings: RemoteChanges['settings'] = null;
  let settingsUpdated = cursor;
  const { data: us, error: usError } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (usError) throw new Error(`user_settings pull: ${usError.message}`);
  if (us && Number(us.updated_at) > cursor) {
    settings = {
      active: (us.active_routine_id as string | null) ?? null,
      selected: (us.selected_routine_id as string | null) ?? null,
    };
    settingsUpdated = Number(us.updated_at);
  }

  // Otro móvil borró todos los datos después de nuestro último sync: fuera las
  // enlazadas de aquí. Con el cursor a cero (móvil o espacio recién estrenado)
  // no: ese borrado es de antes de que lo de aquí fuera de la cuenta.
  const wipedAt = Number(us?.wiped_at ?? 0);
  if (cursor > 0 && wipedAt > cursor && wipedAt !== ownClear) {
    const linked = await dbLinkedRoutineIds();
    routines.change.deletes.push(...linked.map((id) => ({ id })));
  }

  const tables = [
    routines,
    workoutDays,
    exercises,
    workoutLogs,
    exerciseLogs,
    logSets,
    cardioLogs,
    cardioEntries,
    exerciseNotes,
  ];

  // Lo que el outbox aún no ha subido manda sobre lo que baja la nube.
  const changes = dropPendingLocal(
    {
      routines: routines.change,
      workoutDays: workoutDays.change,
      exercises: exercises.change,
      workoutLogs: workoutLogs.change,
      exerciseLogs: exerciseLogs.change,
      logSets: logSets.change,
      cardioLogs: cardioLogs.change,
      cardioEntries: cardioEntries.change,
      exerciseNotes: exerciseNotes.change,
      settings,
    },
    await getPendingOutboxIds()
  );

  // Se cuenta DESPUÉS de filtrar: `pulled` decide si la app recarga el estado,
  // y las filas descartadas no cambian nada en local.
  const pulled = countChanges(changes);
  if (pulled > 0) {
    await applyRemoteChanges(changes);
  }

  const newCursor = Math.max(
    cursor,
    settingsUpdated,
    wipedAt,
    ...tables.map((t) => t.maxUpdated)
  );
  return { pulled, newCursor };
}

// ─────────────────────────── Orquestación ───────────────────────────

// Push + pull. Devuelve cuántos cambios subió y bajó. Si ya hay un sync en
// curso, o estamos en web (sin expo-sqlite), no hace nada.
export async function syncNow(userId: string): Promise<SyncResult> {
  if (isWeb || running || !ownsOpenSpace(userId)) {
    return { pushed: 0, pulled: 0, complete: false };
  }
  running = true;
  try {
    // Se sube TODO antes de bajar: con la cola por encima de una pasada (un
    // borrado total y la subida de lo que lo repone son una entrada por rutina
    // y por entreno), el pull bajaría los borrados de lo que aún no subió. Para
    // si una pasada no avanza (todo lo de la cola falla o espera) o tras 50.
    let pushed = 0;
    let aborted = false;
    for (let round = 0; round < 50; round++) {
      const pass = await pushOutbox(userId);
      pushed += pass.pushed;
      aborted = pass.aborted;
      if (aborted || !pass.full || pass.pushed === 0) break;
    }
    // Push cortado a medias (sin red): NO se baja nada. Lo que hay arriba es un
    // estado intermedio de este mismo dispositivo —una operación subió y la que
    // la completaba no—, y bajarlo es importar esa incoherencia. Un ejemplo real
    // (0.8.1): al separar el cardio de la fuerza, el log de fuerza subía sin
    // cardio y marcaba borrada su fila; el log de cardio nuevo, que la revivía,
    // se quedaba sin subir. El cursor tampoco se mueve: se reintenta entero al
    // volver la cobertura.
    if (aborted) {
      // Sin apuntar la hora: "Última sincronización" dice que está todo arriba.
      return { pushed, pulled: 0, complete: false };
    }
    // Después de subir: un borrado que no procede lo pone a cero.
    const cursor = await getCursor(userId);
    const { pulled, newCursor } = await pullDelta(userId, cursor);
    await setCursor(userId, newCursor);
    await backfillCloudCardioEntries(userId);
    await syncChallengeWins(userId);
    await setLastSync(userId, Date.now());
    return { pushed, pulled, complete: true };
  } finally {
    running = false;
  }
}

// Cuenta y número de retos ya cuadrados con la nube: el push tras escribir solo
// los mira si hay uno nuevo.
let winsSynced = '';
const winsMark = (userId: string) => `${userId}:${getChallengeWins().length}`;

/**
 * Retos ganados (lib/level.ts), en `user_settings.challenge_wins`: sin ellos,
 * un móvil nuevo enseñaba menos nivel que el de siempre. Unión en los dos
 * sentidos y sin cursor: si dos móviles suben a la vez y uno pisa al otro, el
 * pisado repone lo suyo en su siguiente sync. Nunca tumba el sync (sin la
 * columna en la nube, cada móvil sigue con los suyos).
 */
async function syncChallengeWins(userId: string): Promise<void> {
  const { data, error } = await supabase
    .from('user_settings')
    .select('challenge_wins')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    console.warn('challenge_wins:', error.message);
    return;
  }
  const remote = (data?.challenge_wins as string[] | null | undefined) ?? [];
  const merged = mergeChallengeWins(remote);
  if (merged.length === new Set(remote).size) {
    winsSynced = winsMark(userId);
    return;
  }
  // `updated_at` no se toca: es la marca de la rutina activa.
  const { error: pushError } = await supabase
    .from('user_settings')
    .upsert({ user_id: userId, challenge_wins: merged });
  if (pushError) console.warn('challenge_wins:', pushError.message);
  else winsSynced = winsMark(userId);
}

/**
 * Migración única por cuenta al pasar a la versión con `cardio_entries`: sube
 * las filas de TODO el cardio del histórico. Sin esto, la nube solo las tendría
 * de los entrenos que se vuelvan a guardar (el resto vive en local, rellenado
 * por la migración v9). No borra nada: `raw_input` se queda y los móviles sin
 * actualizar siguen igual.
 *
 * Va DESPUÉS del pull, con el local ya al día: las filas salen de las entradas
 * de cada cardio, idénticas a las que generaría cualquier otro móvil nuevo. Si falla (sin
 * red, o la tabla aún no existe en la nube) no se marca hecha y se reintenta en
 * el siguiente sync; nunca tumba el sync.
 */
async function backfillCloudCardioEntries(userId: string): Promise<void> {
  try {
    if (await AsyncStorage.getItem(cardioBackfillKey(userId))) return;
    const data = await loadAppDataFromDb();
    if (!data) return;
    const now = Date.now();
    const rows = data.logs.flatMap((log) =>
      log.cardio ? logToRows(log).cardioEntries : []
    );
    if (rows.length) {
      await cloudUpsert(
        'cardio_entries',
        rows.map((row) => own(row, userId, now))
      );
    }
    await AsyncStorage.setItem(cardioBackfillKey(userId), String(now));
  } catch (e) {
    console.warn(
      'Migración de cardio_entries pendiente:',
      e instanceof Error ? e.message : e
    );
  }
}

// ─────────────── Disparo automático tras cada escritura local ───────────────
// persistence.ts no conoce la sesión: registramos el usuario aquí. Tras cada
// escritura se agenda un push (debounced) para no subir en cada pulsación.

let currentUserId: string | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;

export function registerSyncUser(userId: string | null): void {
  currentUserId = userId;
}

// Solo push (no toca el estado en memoria, así que es seguro llamarlo desde la
// capa de persistencia sin refrescar la UI).
async function pushOnly(userId: string): Promise<void> {
  if (isWeb || running || !ownsOpenSpace(userId)) return;
  running = true;
  try {
    const { aborted } = await pushOutbox(userId);
    // Cortado sin red: ni retos ni hora (lo pendiente sigue sin subir).
    if (aborted) return;
    if (winsSynced !== winsMark(userId)) await syncChallengeWins(userId);
    await setLastSync(userId, Date.now());
  } finally {
    running = false;
  }
}

export function schedulePush(): void {
  if (isWeb || !currentUserId) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    const uid = currentUserId;
    if (uid) pushOnly(uid).catch(() => {});
  }, 2000);
}
