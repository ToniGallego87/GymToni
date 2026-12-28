import { useSyncExternalStore } from 'react';
import { WorkoutDay, WorkoutLog, WorkoutRoutine } from '../types';
import { isCardioOnlyLog } from './cardio';
import {
  dateKey,
  findDayInRoutines,
  getLogTimestamp,
  getToday,
  logDateKey,
} from './utils';

/**
 * El entreno que se está registrando AHORA y aún no ha terminado. Retos e
 * insignias no lo cuentan hasta que se suelta: el registro se autoguarda serie
 * a serie, así que sin esto se recalculaban a mitad de sesión y un solo
 * ejercicio mejorado ya daba "¡Reto superado! +3 %" (la comparación de días
 * solo mira los ejercicios que están en las dos sesiones).
 *
 * Lo fija `WorkoutLogScreen` al abrirse y lo suelta con el día completo o al
 * salir; al soltarlo, `useAccountLevel` recalcula y avisa en ese momento. Store
 * de módulo con suscriptores, como `lib/awards.ts`.
 */
type Listener = () => void;
const listeners = new Set<Listener>();
let openLogId: string | null = null;

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getOpenWorkoutLog(): string | null {
  return openLogId;
}

export function setOpenWorkoutLog(id: string | null): void {
  if (openLogId === id) return;
  openLogId = id;
  for (const listener of Array.from(listeners)) listener();
}

/** Id del entreno en curso (sin terminar), reactivo. */
export function useOpenWorkoutLog(): string | null {
  return useSyncExternalStore(subscribe, getOpenWorkoutLog, getOpenWorkoutLog);
}

// Cuánto sigue en curso, sin tocarlo, un entreno que cruzó la medianoche.
const LATE_NIGHT_GRACE_MS = 3 * 60 * 60 * 1000;

/** Última serie apuntada (o el inicio, si aún no hay ninguna). */
function lastActivityAt(log: WorkoutLog): number {
  return Math.max(
    getLogTimestamp(log),
    ...log.exercises.map((ex) => ex.timestamp || 0)
  );
}

/** Cuándo deja de estar en curso un entreno de anoche. */
export function lateNightEndsAt(log: WorkoutLog): number {
  return lastActivityAt(log) + LATE_NIGHT_GRACE_MS;
}

function dayBefore(key: string): string {
  const [year, month, day] = key.split('-').map(Number);
  return dateKey(new Date(year, month - 1, day - 1));
}

/**
 * ¿Es el entreno en curso? El de hoy y también el de anoche, mientras no pasen
 * tres horas desde su última serie: quien entrena de 23:30 a 0:30 hace UN
 * entreno, y a las 00:00 la app le empezaba otro. Se mira la hora de las series
 * y no `updatedAt`: corregir por la mañana el entreno de ayer no lo reabre.
 */
export function isOngoingWorkout(
  log: WorkoutLog,
  today: string = getToday(),
  now: number = Date.now()
): boolean {
  const date = logDateKey(log);
  if (date === today) return true;
  if (isCardioOnlyLog(log) || date !== dayBefore(today)) return false;
  return now >= lastActivityAt(log) && now < lateNightEndsAt(log);
}

/**
 * El entreno que se retoma al abrir un día en el registro: el más reciente de
 * ese día que siga en curso, o null (se empieza uno). Con `onlyToday` (se abre
 * semana nueva a propósito) el de anoche no se retoma.
 */
export function findLogToContinue(
  logs: WorkoutLog[],
  dayId: string,
  { onlyToday = false }: { onlyToday?: boolean } = {},
  today: string = getToday(),
  now: number = Date.now()
): WorkoutLog | null {
  return logs.reduce<WorkoutLog | null>((latest, log) => {
    if (log.dayId !== dayId || !isOngoingWorkout(log, today, now)) {
      return latest;
    }
    if (onlyToday && logDateKey(log) !== today) return latest;
    return !latest || log.createdAt > latest.createdAt ? log : latest;
  }, null);
}

/**
 * ¿El entreno de fuerza tiene todos los ejercicios de su día con las series
 * objetivo? Mismo criterio que el registro (`countIncompleteExercises` en
 * WorkoutLogScreen), que es el que suelta el entreno al completarlo: en
 * descarga el objetivo baja una serie y los ejercicios sin objetivo no
 * bloquean. Si su día ya no existe en ninguna rutina, se da por completo (no
 * hay contra qué medirlo).
 */
export function isStrengthLogComplete(
  log: WorkoutLog,
  routines: WorkoutRoutine[]
): boolean {
  // Archivados incluidos: un entreno de un día que salió del plan sigue
  // midiéndose contra el día que entrenó.
  const day: WorkoutDay | undefined = findDayInRoutines(routines, log.dayId);
  return dayLogProgress(log, day) >= 1;
}

/**
 * Con qué ejercicio se sigue: el primero a medias; si no hay, el primero vacío;
 * y si no, el primero sin hacer (uno sin objetivo de series nunca se da por
 * hecho). Null con todo hecho. Es el que se abre al entrar en el registro y al
 * que se pasa al completar otro.
 */
export function nextExerciseId(
  exercises: { id: string; target: number; done: number }[]
): string | null {
  const pending = exercises.filter(
    (e) => !(e.target > 0 && e.done >= e.target)
  );
  return (
    (
      pending.find((e) => e.target > 0 && e.done > 0) ??
      pending.find((e) => e.done === 0) ??
      pending[0]
    )?.id ?? null
  );
}

/**
 * Fracción (0..1) de las series de un día que el log ya lleva, con el criterio
 * del registro (`effectiveTargetSets` / `planSetCount` en WorkoutLogScreen): en
 * descarga el objetivo baja una serie (nunca de una), las series extra no
 * cuentan (van por encima del objetivo, y de más en un ejercicio no tapan lo que
 * falta en otro) y los ejercicios sin objetivo no se miden. Sin día o sin nada
 * que medir, 1. Llena el tramo del día en la hero de Inicio y su anillo en la
 * fila de la semana (Inicio y Elige la sesión).
 */
export function dayLogProgress(
  log: WorkoutLog,
  day: WorkoutDay | undefined
): number {
  if (!day) return 1;
  let planned = 0;
  let done = 0;
  for (const ex of day.exercises) {
    const base = ex.targetSets ?? 0;
    if (base <= 0) continue;
    const target = log.isDeload ? Math.max(1, base - 1) : base;
    const exLog = log.exercises.find((e) => e.exerciseId === ex.id);
    const planSets = (exLog?.parsedSets ?? []).filter((set) => !set.extra);
    planned += target;
    done += Math.min(planSets.length, target);
  }
  return planned === 0 ? 1 : done / planned;
}

// Caché de una entrada: el hook de nivel está montado en varios sitios a la vez
// y sus cachés comparan los logs por identidad; devolver siempre el mismo array
// para las mismas entradas evita recalcular retos e insignias en cada uno.
let cache: {
  logs: WorkoutLog[];
  id: string | null;
  routines: WorkoutRoutine[];
  today: string;
  result: WorkoutLog[];
} | null = null;

/**
 * Los logs que cuentan para retos e insignias: sin el entreno abierto en el
 * registro y sin el que está en curso a medias (`isOngoingWorkout`). Salir del
 * registro con un solo ejercicio hecho soltaba el entreno y "Semana completa"
 * saltaba por un día empezado. Un día a medias cuenta al completarse o cuando
 * deja de estar en curso (la misma regla que Inicio aplica a la semana y la
 * racha).
 */
export function logsForAwards(
  logs: WorkoutLog[],
  id: string | null,
  routines: WorkoutRoutine[],
  today: string = getToday()
): WorkoutLog[] {
  if (
    cache &&
    cache.logs === logs &&
    cache.id === id &&
    cache.routines === routines &&
    cache.today === today
  ) {
    return cache.result;
  }
  const excluded = (log: WorkoutLog) =>
    log.id === id ||
    (!isCardioOnlyLog(log) &&
      isOngoingWorkout(log, today) &&
      !isStrengthLogComplete(log, routines));
  const result = logs.some(excluded) ? logs.filter((l) => !excluded(l)) : logs;
  cache = { logs, id, routines, today, result };
  return result;
}
