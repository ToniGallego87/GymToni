import { WorkoutDay, WorkoutLog, WorkoutRoutine } from '../types';
import { generateId, getLogTimestamp, truncateText } from './utils';
import { t } from './i18n';
import { getDisplayDayName } from './theme';
import { DAY_TITLE_MAX_LENGTH } from './exerciseForm';
import { isCardioOnlyLog } from './cardio';

/**
 * ¿Tiene la rutina algún entreno de fuerza? Una sesión de solo cardio lleva
 * como `routineId` la rutina activa de ese momento, pero no la estrena ni la
 * cierra: ni bloquea borrarla o renombrarla, ni la saca como "Rutina cerrada".
 */
export function routineHasWorkouts(
  routineId: string,
  logs: WorkoutLog[]
): boolean {
  return logs.some(
    (log) => log.routineId === routineId && !isCardioOnlyLog(log)
  );
}

/**
 * Recuento de ejercicios de un día, con su caso singular ("1 ejercicio", no
 * "1 ejercicios"). Fuente única del rótulo que pintan el selector de sesión y
 * la ficha de la rutina con el día plegado.
 */
export function exerciseCountText(count: number): string {
  return count === 1 ? t('1 ejercicio') : t('{n} ejercicios', { n: count });
}

/**
 * Devuelve el día con el GIF del catálogo fijado en uno de sus ejercicios. El
 * `catalogId` se fija en la RUTINA, para que el play quede directo la próxima
 * vez y viaje al compartir; cada log lo copia al registrarse (identidad del
 * ejercicio en el historial, ver lib/exerciseIdentity.ts). Los logs ya
 * guardados no se tocan: se unen por el nombre, que ahora sí lleva vínculo.
 * Fuente única del cálculo que el registro y el detalle de una sesión hacían
 * por su cuenta antes de despachar `UPDATE_DAY`.
 */
export function withExerciseCatalogId(
  day: WorkoutDay,
  exerciseId: string,
  catalogId: string
): WorkoutDay {
  return {
    ...day,
    exercises: day.exercises.map((exercise) =>
      exercise.id === exerciseId ? { ...exercise, catalogId } : exercise
    ),
  };
}

/**
 * Número de los días archivados: a partir de aquí, para que no coincida con el
 * de ningún día del plan. Las semanas se parten cuando un número de día se
 * repite (lib/weeks.ts), y al renumerar el plan otro día heredaría el del
 * archivado: las semanas pasadas se partirían en dos.
 */
export const ARCHIVED_DAY_NUMBER_BASE = 1000;

/**
 * Saca un día del plan sin perder su historial: pasa a `archivedDays` con un
 * número propio (ver `ARCHIVED_DAY_NUMBER_BASE`). Los días del plan se quedan
 * tal cual: renumerarlos es cosa de quien llama, como al borrar.
 */
export function archiveDay(
  routine: WorkoutRoutine,
  dayId: string
): WorkoutRoutine {
  const day = routine.days.find((d) => d.id === dayId);
  if (!day) return routine;
  const archived = routine.archivedDays ?? [];
  const nextNumber =
    Math.max(ARCHIVED_DAY_NUMBER_BASE, ...archived.map((d) => d.dayNumber)) + 1;
  return {
    ...routine,
    days: routine.days.filter((d) => d.id !== dayId),
    archivedDays: [...archived, { ...day, dayNumber: nextNumber }],
  };
}

/**
 * Devuelve un día archivado al plan, al final (quien llama renumera). Su id
 * no cambia, así que su historial vuelve a contar como de ese día.
 */
export function restoreArchivedDay(
  routine: WorkoutRoutine,
  dayId: string
): WorkoutRoutine {
  const day = routine.archivedDays?.find((d) => d.id === dayId);
  if (!day) return routine;
  const rest = (routine.archivedDays ?? []).filter((d) => d.id !== dayId);
  return {
    ...routine,
    days: [...routine.days, { ...day, dayNumber: routine.days.length + 1 }],
    archivedDays: rest.length ? rest : undefined,
  };
}

/** El título que alguien le puso a un día; vacío si solo se llama "Día 3". */
export function dayTitle(name: string): string {
  const title = getDisplayDayName(name).trim();
  return /^(?:d[ií]a|day)\s+\d+$/i.test(title) ? '' : title;
}

/**
 * Renumera los días tras añadir, ordenar o quitar: `dayNumber` y el "Día N" del
 * nombre llevan su sitio. El id no cambia, así que el historial sigue a su día.
 */
export function renumberDays(days: WorkoutDay[]): WorkoutDay[] {
  return days.map((day, index) => {
    const title = dayTitle(day.name);
    const label = `${t('Día')} ${index + 1}`;
    return {
      ...day,
      dayNumber: index + 1,
      name: title ? `${label} - ${title}` : label,
    };
  });
}

/** Un día con ids nuevos: el historial del original no viaja a la copia. */
export function copyDay<T extends { id: string; exercises: { id: string }[] }>(
  day: T
): T {
  return {
    ...day,
    id: generateId(),
    exercises: day.exercises.map((exercise) => ({
      ...exercise,
      id: generateId(),
    })),
  };
}

/**
 * Título de la copia de un día: "Pierna" → "Pierna 2" y, si ya existe, el
 * siguiente. Inicio enseña el título sin el número de día, así que dos iguales
 * no se distinguirían. Sin título, tampoco lo lleva la copia.
 */
export function copiedDayTitle(title: string, dayTitles: string[]): string {
  const base = title.trim().replace(/\s+\d+$/, '');
  if (!base) return title.trim();
  const taken = new Set(dayTitles.map((item) => item.trim().toLowerCase()));
  let number = 2;
  let copy = '';
  do {
    const suffix = ` ${number}`;
    copy =
      truncateText(base, DAY_TITLE_MAX_LENGTH - suffix.length).trimEnd() +
      suffix;
    number += 1;
  } while (taken.has(copy.toLowerCase()));
  return copy;
}

/**
 * Nombre libre para la copia de una rutina: "Push Pull (copia)" y, si ya
 * existe, "(copia 2)", "(copia 3)"…
 */
export function buildCopyName(name: string, existingNames: string[]): string {
  const taken = new Set(existingNames.map((item) => item.trim().toLowerCase()));
  const base = name.trim();

  const candidate = (suffix: string) => `${base} ${suffix}`;
  const isFree = (value: string) => !taken.has(value.trim().toLowerCase());

  const first = candidate(t('(copia)'));
  if (isFree(first)) return first;

  for (let index = 2; index < 100; index += 1) {
    const next = candidate(t('(copia {n})', { n: index }));
    if (isFree(next)) return next;
  }

  return `${base} ${generateId().slice(0, 4)}`;
}

/**
 * Copia una rutina para partir de ella y ajustarla. Ids nuevos en la rutina, en
 * sus días y en sus ejercicios: compartirlos cruzaría el historial (los logs
 * apuntan a `routineId`/`dayId`/`exerciseId`).
 *
 * La copia nace SIN historial, así que el reducer la deja "preparada" (ver
 * `ADD_ROUTINE` en WorkoutContext): se activará al registrar en ella el primer
 * día, no al crearla.
 *
 * La copia es SIEMPRE tuya (`linkedOwnerId` se cae), pero arrastra la
 * procedencia: copiar una rutina enlazada apunta al original, y copiar una copia
 * mantiene el crédito de quien la hizo. El crédito incluye el ID del autor
 * (`sourceOwnerId`), no solo su nombre: es lo que permite abrir su perfil desde
 * la copia, igual que se hace desde la enlazada con `linkedOwnerId`.
 */
export function duplicateRoutine(
  routine: WorkoutRoutine,
  existingNames: string[]
): WorkoutRoutine {
  return {
    ...routine,
    id: generateId(),
    name: buildCopyName(routine.name, existingNames),
    isActive: false,
    createdAt: Date.now(),
    linkedOwnerId: undefined,
    sourceRoutineId: routine.linkedOwnerId
      ? routine.id
      : routine.sourceRoutineId,
    sourceAuthor: routine.sourceAuthor,
    sourceOwnerId: routine.linkedOwnerId ?? routine.sourceOwnerId,
    // Los archivados son historial de ESTA rutina: la copia nace sin él.
    archivedDays: undefined,
    days: routine.days.map(copyDay),
  };
}

/**
 * Adopta una rutina PÚBLICA de otra persona por referencia, no por copia: se
 * queda con los ids ORIGINALES (los que devuelve `fetchPublicRoutine`) y se
 * marca con el dueño, así que la app la trata como de solo lectura.
 *
 * Conservar los ids es lo que permite reconocerla como "la misma rutina" de la
 * comunidad, y hace que los entrenamientos registrados en ella apunten al plan
 * del autor. A cambio no se sube a la nube (ver `dbUpsertRoutine`).
 */
export function linkPublicRoutine(
  routine: WorkoutRoutine,
  ownerId: string,
  authorName?: string
): WorkoutRoutine {
  return {
    ...routine,
    isActive: false,
    createdAt: Date.now(),
    linkedOwnerId: ownerId,
    sourceRoutineId: routine.id,
    sourceAuthor: authorName,
    sourceOwnerId: ownerId,
  };
}

/**
 * Huella del PLAN de una rutina (cabecera + días + ejercicios), en orden
 * estable, para saber si la versión pública del autor ha cambiado respecto a
 * la copia local enlazada. Fuera lo que es de este dispositivo: `isActive`,
 * `createdAt` y la procedencia.
 */
export function routinePlanFingerprint(routine: WorkoutRoutine): string {
  const days = [...routine.days]
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .map((day) => ({
      id: day.id,
      dayNumber: day.dayNumber,
      name: day.name,
      emoji: day.emoji,
      description: day.description ?? '',
      exercises: [...day.exercises]
        .sort((a, b) => a.order - b.order)
        .map((exercise) => ({
          id: exercise.id,
          name: exercise.name,
          order: exercise.order,
          targetReps: exercise.targetReps ?? '',
          targetSets: exercise.targetSets ?? null,
          catalogId: exercise.catalogId ?? '',
        })),
    }));
  return JSON.stringify({
    name: routine.name,
    description: routine.description ?? '',
    days,
  });
}

/**
 * Quita de la copia local de una rutina ENLAZADA el rastro de un autor que ha
 * borrado su cuenta: su rutina ya cuelga de la cuenta reservada `ownerId`.
 * Devuelve la rutina anónima, o `null` si ya lo era. Sin esto seguiría saliendo
 * "De {autor}" para siempre, y su perfil se abriría vacío.
 */
export function anonymizeLinkedRoutine(
  local: WorkoutRoutine,
  ownerId: string
): WorkoutRoutine | null {
  if (local.linkedOwnerId === ownerId) return null;
  return {
    ...local,
    linkedOwnerId: ownerId,
    sourceOwnerId: ownerId,
    sourceAuthor: t('Cuenta eliminada'),
  };
}

/**
 * Aplica a la copia local de una rutina ENLAZADA la versión pública actual de
 * su autor. Devuelve la rutina refrescada, o `null` si no hay nada nuevo.
 *
 * Enlazar promete seguir al original: sin esto, la enlazada era una foto del
 * día en que se añadió y el autor podía corregir series o añadir un día sin
 * que nadie se enterase. Se conserva todo lo local (activa, fecha de alta,
 * procedencia) y los GIF que el usuario asignó a mano a ejercicios a los que
 * el autor no ha puesto ninguno.
 */
export function refreshLinkedRoutine(
  local: WorkoutRoutine,
  fresh: WorkoutRoutine
): WorkoutRoutine | null {
  if (!local.linkedOwnerId) return null;

  const localCatalogIds = new Map<string, string>();
  for (const day of local.days) {
    for (const exercise of day.exercises) {
      if (exercise.catalogId)
        localCatalogIds.set(exercise.id, exercise.catalogId);
    }
  }

  const merged: WorkoutRoutine = {
    ...local,
    name: fresh.name,
    description: fresh.description,
    days: fresh.days.map((day) => ({
      ...day,
      exercises: day.exercises.map((exercise) =>
        exercise.catalogId || !localCatalogIds.has(exercise.id)
          ? exercise
          : { ...exercise, catalogId: localCatalogIds.get(exercise.id) }
      ),
    })),
  };

  return routinePlanFingerprint(merged) === routinePlanFingerprint(local)
    ? null
    : merged;
}

/** Autor de una rutina ajena, si se sabe quién es (enlazada o copiada). */
export function routineAuthorId(routine: WorkoutRoutine): string | undefined {
  return routine.linkedOwnerId ?? routine.sourceOwnerId;
}

/** Rutina de otra persona: se entrena, no se edita. */
export function isLinkedRoutine(routine: WorkoutRoutine): boolean {
  return !!routine.linkedOwnerId;
}

/**
 * De qué rutina pública AJENA salió una tuya (enlazada o copiada), con su
 * dueño. undefined si es tuya de origen o la publicaste tú. Fuente única: la
 * usan el recuento de guardados y los avisos de comentarios.
 */
export function communitySourceOf(
  routine: WorkoutRoutine,
  userId: string
): { id: string; ownerId: string } | undefined {
  const ownerId = routine.linkedOwnerId ?? routine.sourceOwnerId;
  // Las enlazadas antiguas pueden no llevar `sourceRoutineId`: su id ES el de
  // la pública.
  const id =
    routine.sourceRoutineId ?? (routine.linkedOwnerId ? routine.id : undefined);
  return id && ownerId && ownerId !== userId ? { id, ownerId } : undefined;
}

/**
 * ¿Está ya en tus rutinas esta rutina pública? Cubre las dos formas de tenerla:
 * enlazada (mismo id) o copiada de ella (`sourceRoutineId`).
 */
export function findSavedRoutine(
  routines: WorkoutRoutine[],
  publicRoutineId: string
): WorkoutRoutine | undefined {
  return routines.find(
    (routine) =>
      routine.id === publicRoutineId ||
      routine.sourceRoutineId === publicRoutineId
  );
}

// ─────────────────────── Intensidad de una rutina ───────────────────────
//
// Se deriva del nº TOTAL de series planificadas por semana: la suma de
// `targetSets` de todos los ejercicios de todos los días. El dato ya vive en el
// plan (no hay que pedir nada nuevo al usuario) y es lo que de verdad decide si
// una rutina cabe en tu semana, así que sirve tanto de distintivo en el tablón
// de Comunidad como de filtro.

export type RoutineIntensity = 'soft' | 'medium' | 'hard';

// Cortes en series/semana. Referencia de volumen habitual: por debajo de ~40 la
// semana es de mantenimiento, entre 40 y 70 está la mayoría de rutinas de
// hipertrofia, y por encima de 70 es alto volumen.
export const INTENSITY_SOFT_MAX = 40;
export const INTENSITY_MEDIUM_MAX = 70;

/** Series planificadas en toda la rutina (todos los días, todos los ejercicios). */
export function countRoutineSets(routine: WorkoutRoutine): number {
  return routine.days.reduce(
    (total, day) =>
      total +
      day.exercises.reduce(
        (sum, exercise) => sum + (exercise.targetSets ?? 0),
        0
      ),
    0
  );
}

/** Tramo de intensidad para un total de series semanales. */
export function routineIntensity(totalSets: number): RoutineIntensity {
  if (totalSets <= INTENSITY_SOFT_MAX) return 'soft';
  if (totalSets <= INTENSITY_MEDIUM_MAX) return 'medium';
  return 'hard';
}

/** Etiqueta traducida del tramo (la que se pinta en el distintivo y el filtro). */
export function intensityLabel(level: RoutineIntensity): string {
  if (level === 'soft') return t('Suave');
  if (level === 'medium') return t('Media');
  return t('Intensa');
}

/** Descripción del tramo en series/semana (la que explica el distintivo). */
export function intensityRange(level: RoutineIntensity): string {
  if (level === 'soft') return t('Hasta {n} series', { n: INTENSITY_SOFT_MAX });
  if (level === 'medium')
    return t('De {a} a {b} series', {
      a: INTENSITY_SOFT_MAX + 1,
      b: INTENSITY_MEDIUM_MAX,
    });
  return t('Más de {n} series', { n: INTENSITY_MEDIUM_MAX });
}

// ──────────────── Situación de una rutina y orden de la lista ────────────────

/** Situación de una rutina, dicha con una sola palabra. */
export type RoutineStatus = 'active' | 'prepared' | 'closed';

/**
 * Último entrenamiento registrado en cada rutina (epoch ms). Se recorre el
 * historial UNA vez: la lista de Rutinas necesita el dato de todas a la vez
 * (estado, fecha de cierre y orden), y hacerlo rutina a rutina era recorrer
 * `logs` entero tantas veces como rutinas hubiera.
 *
 * Para una rutina cerrada es su fecha de cierre: el día de su ÚLTIMO
 * entrenamiento, que es cuando se dejó de usar (no existe un `closedAt`, el
 * historial ya lo dice). Una rutina sin entrenamientos no aparece en el mapa.
 */
export function lastTrainedByRoutine(logs: WorkoutLog[]): Map<string, number> {
  const last = new Map<string, number>();
  for (const log of logs) {
    if (isCardioOnlyLog(log)) continue;
    const at = getLogTimestamp(log);
    const previous = last.get(log.routineId);
    if (previous === undefined || at > previous) last.set(log.routineId, at);
  }
  return last;
}

/**
 * Situación de una rutina, con la misma regla que Inicio:
 *  - 'active'   la que se entrena ahora mismo.
 *  - 'prepared' creada pero aún sin estrenar (se activará al registrar su
 *               primer día).
 *  - 'closed'   tiene historial pero ya no es la activa (lo que Inicio llama
 *               "Rutina cerrada").
 */
export function routineStatus(
  routine: WorkoutRoutine,
  logs: WorkoutLog[],
  activeRoutineId?: string
): RoutineStatus {
  if (routine.id === activeRoutineId) return 'active';
  return routineHasWorkouts(routine.id, logs) ? 'closed' : 'prepared';
}

/**
 * Orden de la lista de Rutinas por relevancia: primero la que entrenas, luego
 * las que están sin estrenar (la más reciente arriba) y al final las cerradas,
 * de la última que dejaste a la más antigua.
 *
 * Es orden DERIVADO al pintar: no toca el estado ni el orden de creación con el
 * que se guardan. Antes la lista salía tal cual del array y una rutina cerrada
 * hace dos años podía quedar por encima de la activa.
 */
export function sortRoutinesForList(
  routines: WorkoutRoutine[],
  logs: WorkoutLog[],
  activeRoutineId?: string
): WorkoutRoutine[] {
  const lastLog = lastTrainedByRoutine(logs);
  const rank = (routine: WorkoutRoutine): number => {
    if (routine.id === activeRoutineId) return 0;
    return lastLog.has(routine.id) ? 2 : 1;
  };

  return [...routines].sort((a, b) => {
    const byRank = rank(a) - rank(b);
    if (byRank !== 0) return byRank;
    // Dentro del mismo grupo, lo más reciente arriba: las cerradas por su fecha
    // de cierre y las sin estrenar por cuándo se crearon.
    const aAt = lastLog.get(a.id) ?? a.createdAt;
    const bAt = lastLog.get(b.id) ?? b.createdAt;
    return bAt - aAt;
  });
}
