import { useSyncExternalStore } from 'react';

// Espacio de datos: de quién son los datos que la app tiene abiertos en este
// móvil. Cada cuenta que ha entrado aquí tiene el suyo, y hay otro para usar la
// app sin cuenta. Un espacio es un fichero SQLite (rutinas, entrenos, notas,
// cola del sync) más lo suelto que es de la persona y no del móvil: peso
// corporal, retos superados, logros vistos, copias automáticas. Los ajustes
// del móvil (tema, idioma, descanso, recordatorios) no van por espacio.
//
// Al cerrar sesión se pasa al espacio sin cuenta y al volver a entrar se abre
// otra vez el de la cuenta: lo de una cuenta no lo ve ni lo sube otra. El
// cambio lo orquesta lib/spaces.ts; este módulo solo guarda cuál está abierto
// (sin imports de la app: lo leen la BD y los ajustes, que no pueden depender
// de quien orquesta).

/** El fichero de siempre. Es del primer espacio (ver `initDataSpace`). */
export const LEGACY_DB_FILE = 'gymbro.db';

/** Dueño de un espacio: el id de la cuenta, o null sin cuenta. */
export type SpaceOwner = string | null;

export interface OpenSpace {
  file: string;
  owner: SpaceOwner;
  /** false mientras se abre y se carga: nadie debe sincronizarlo aún. */
  ready: boolean;
  /**
   * Espacio de cuenta recién estrenado (o adoptado) que aún no ha bajado su
   * nube: hasta entonces lo que se ve no es todo lo de la cuenta, y avisar de
   * logros o subir el nivel con eso sería avisar de más o subir de menos.
   */
  awaitingCloud: boolean;
  /**
   * Ya ha sincronizado entero desde que se abrió: lo que hay aquí está al día
   * con los demás dispositivos (lo que hayan borrado, también borrado aquí).
   */
  cloudSeen: boolean;
}

let current: OpenSpace = {
  file: LEGACY_DB_FILE,
  owner: null,
  ready: false,
  awaitingCloud: false,
  cloudSeen: false,
};
const listeners = new Set<() => void>();

function publish(next: OpenSpace): void {
  current = next;
  for (const listener of Array.from(listeners)) listener();
}

/** Fichero SQLite del espacio abierto (lo abre lib/db). */
export function getSpaceFile(): string {
  return current.file;
}

/** Espacio abierto, esté o no cargado ya. */
export function getOpenSpace(): OpenSpace {
  return current;
}

/**
 * Dueño del espacio abierto y ya cargado; `undefined` mientras se cambia de
 * espacio (o antes del primero). El sync solo corre si coincide con su cuenta.
 */
export function getSpaceOwner(): SpaceOwner | undefined {
  return current.ready ? current.owner : undefined;
}

/**
 * Empieza a usar otro fichero. Solo lib/spaces.ts, con la BD anterior ya
 * soltada: desde aquí `getDb` abre este y `spaceKey` da sus claves.
 */
export function beginSpace(
  file: string,
  owner: SpaceOwner,
  awaitingCloud = false
): void {
  publish({ file, owner, ready: false, awaitingCloud, cloudSeen: false });
}

/** El espacio ya está abierto y cargado en la app. */
export function markSpaceReady(): void {
  if (!current.ready) publish({ ...current, ready: true });
}

/** El espacio ya ha bajado su nube entera (un sync completo). */
export function markSpaceSynced(): void {
  if (current.awaitingCloud || !current.cloudSeen)
    publish({ ...current, awaitingCloud: false, cloudSeen: true });
}

/**
 * Clave de un dato de la persona guardado fuera de la BD. El espacio del
 * fichero de siempre usa la clave de siempre: así lo que ya había no se mueve.
 * Los demás le añaden el nombre de su fichero, que no cambia aunque el espacio
 * pase de "sin cuenta" a una cuenta (al adoptarlo, ver lib/spaces.ts).
 */
export function spaceKey(base: string): string {
  if (current.file === LEGACY_DB_FILE) return base;
  return `${base}@${current.file.replace(/\.db$/, '')}`;
}

/** Qué hacer con lo de sin cuenta al entrar una cuenta (lib/spaces.ts). */
export type AdoptionPlan = 'keep' | 'adopt' | 'ask';

/**
 * Lo de sin cuenta pasa a la cuenta que entra sin preguntar solo si es su
 * primera vez en el móvil y su nube está vacía seguro. Si la cuenta ya tenía
 * espacio aquí o tiene algo en la nube (o no se sabe, sin red), se pregunta:
 * mezclar dos historiales no se deshace. `cloudHasData` solo cuenta sin
 * espacio de la cuenta (con espacio no hace falta mirarla).
 */
export function planAdoption(input: {
  fromOwner: SpaceOwner;
  target: SpaceOwner;
  /** Rutinas + entrenos que hay sin cuenta. */
  localItems: number;
  targetHasSpace: boolean;
  cloudHasData: boolean | null;
}): AdoptionPlan {
  if (input.fromOwner !== null || input.target === null) return 'keep';
  if (input.localItems === 0) return 'keep';
  if (input.targetHasSpace) return 'ask';
  return input.cloudHasData === false ? 'adopt' : 'ask';
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** `getSpaceOwner`, reactivo (lo usa useCloudSync para esperar al cambio). */
export function useSpaceOwner(): SpaceOwner | undefined {
  return useSyncExternalStore(subscribe, getSpaceOwner, getSpaceOwner);
}

/** El espacio abierto, reactivo. */
export function useOpenSpace(): OpenSpace {
  return useSyncExternalStore(subscribe, getOpenSpace, getOpenSpace);
}
