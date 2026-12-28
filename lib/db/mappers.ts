import {
  CardioLog,
  ExerciseLog,
  ExerciseNote,
  WorkoutAppData,
  WorkoutDay,
  WorkoutExercise,
  WorkoutLog,
  WorkoutRoutine,
} from '../../types';
import { generateId } from '../utils';
import { isExtraExerciseId } from '../extraExercises';
import {
  CARDIO_ONLY_DAY_ID,
  cardioEntryDataOf,
  formatCardioRaw,
  reconcileCardioEntries,
} from '../cardio';

// Marca que distingue "datos guardados (aunque vacíos)" de "BD virgen".
// Sin ella, borrar todas las rutinas resucitaría las de fábrica al reiniciar.
export const SETTING_INITIALIZED = 'initialized';
export const SETTING_ACTIVE_ROUTINE_ID = 'active_routine_id';
export const SETTING_SELECTED_ROUTINE_ID = 'selected_routine_id';

export interface SettingRow {
  key: string;
  value: string;
}

export interface RoutineRow {
  id: string;
  name: string;
  description: string | null;
  // Columna heredada: el descanso dejó de ser de la rutina (v7). Se escribe
  // null y no se lee; la migración la usa una sola vez como semilla.
  timer_duration: number | null;
  created_at: number;
  // Procedencia (solo local, ver schema.ts): de quién es la rutina enlazada y
  // de qué rutina pública salió.
  linked_owner_id: string | null;
  source_routine_id: string | null;
  source_author: string | null;
  source_owner_id: string | null;
}

export interface WorkoutDayRow {
  id: string;
  routines_id: string;
  day_number: number;
  name: string;
  emoji: string;
  description: string | null;
  // 1 = archivado. Anulable: la nube sin la columna (o una fila de antes) trae
  // NULL, que se lee como "del plan".
  archived?: number | null;
}

export interface ExerciseRow {
  id: string;
  workout_days_id: string;
  name: string;
  exercise_order: number;
  target_reps: string | null;
  target_sets: number | null;
  catalog_id: string | null;
}

export interface WorkoutLogRow {
  id: string;
  routines_id: string | null;
  workout_days_id: string | null;
  date: string;
  created_at: number;
  updated_at: number;
  starts_new_week: number;
  cardio_only: number;
  is_deload: number;
  // Nota de la SESIÓN (no confundir con ExerciseLogRow.notes, que es del
  // ejercicio ni con CardioLogRow.notes, que es del cardio).
  notes: string | null;
}

export interface ExerciseLogRow {
  id: string;
  workout_logs_id: string;
  exercises_id: string | null;
  exercise_name: string;
  // Opcional en el tipo: las filas de una nube sin la columna no la traen.
  catalog_id?: string | null;
  exercise_order: number;
  raw_input: string;
  notes: string | null;
  created_at: number;
}

export interface LogSetRow {
  id: string;
  exercise_logs_id: string;
  set_order: number;
  weight: number;
  reps: number;
  // 1 = serie extra (no puntúa en la mejora). Opcional en el tipo: las filas de
  // una nube sin la columna no la traen.
  is_extra?: number | null;
}

export interface CardioLogRow {
  id: string;
  workout_logs_id: string;
  type: string;
  raw_input: string;
  duration: number | null;
  distance: number | null;
  pace: string | null;
  notes: string | null;
}

// Una entrada de cardio (como `LogSetRow` para la fuerza). Lleva también el
// `workout_logs_id` del log, no solo el del cardio: el sync filtra y concilia
// los hijos por log, y así no hace falta cruzar con `cardio_logs`.
export interface CardioEntryRow {
  id: string;
  cardio_logs_id: string;
  workout_logs_id: string;
  entry_order: number;
  discipline: string | null;
  label: string;
  minutes: number | null;
  speed: number | null;
  incline: number | null;
}

// Nota de un ejercicio en una rutina (v12, ver lib/exerciseNotes.ts).
export interface ExerciseNoteRow {
  id: string;
  routines_id: string;
  exercise_key: string;
  text: string;
  updated_at: number;
}

export function exerciseNoteToRow(note: ExerciseNote): ExerciseNoteRow {
  return {
    id: note.id,
    routines_id: note.routineId,
    exercise_key: note.exerciseKey,
    text: note.text,
    updated_at: note.updatedAt,
  };
}

export interface DbRows {
  settings: SettingRow[];
  routines: RoutineRow[];
  workoutDays: WorkoutDayRow[];
  exercises: ExerciseRow[];
  workoutLogs: WorkoutLogRow[];
  exerciseLogs: ExerciseLogRow[];
  logSets: LogSetRow[];
  cardioLogs: CardioLogRow[];
  // Opcional: copias y filas de antes de las entradas estructuradas no lo
  // traen (el cardio se lee entonces de su texto).
  cardioEntries?: CardioEntryRow[];
  // Opcional: copias de antes de las notas por rutina y ejercicio.
  exerciseNotes?: ExerciseNoteRow[];
}

export interface RoutineRows {
  routine: RoutineRow;
  days: WorkoutDayRow[];
  exercises: ExerciseRow[];
}

export interface DayRows {
  day: WorkoutDayRow;
  exercises: ExerciseRow[];
}

export interface LogRows {
  log: WorkoutLogRow;
  exerciseLogs: ExerciseLogRow[];
  logSets: LogSetRow[];
  cardio: CardioLogRow | null;
  cardioEntries: CardioEntryRow[];
}

function exerciseToRow(exercise: WorkoutExercise, dayId: string): ExerciseRow {
  return {
    id: exercise.id,
    workout_days_id: dayId,
    name: exercise.name,
    exercise_order: exercise.order,
    target_reps: exercise.targetReps ?? null,
    target_sets: exercise.targetSets ?? null,
    catalog_id: exercise.catalogId ?? null,
  };
}

export function dayToRows(
  routineId: string,
  day: WorkoutDay,
  archived = false
): DayRows {
  return {
    day: {
      id: day.id,
      routines_id: routineId,
      day_number: day.dayNumber,
      name: day.name,
      emoji: day.emoji ?? '',
      description: day.description ?? null,
      archived: archived ? 1 : 0,
    },
    exercises: day.exercises.map((exercise) => exerciseToRow(exercise, day.id)),
  };
}

export function routineToRows(routine: WorkoutRoutine): RoutineRows {
  const days: WorkoutDayRow[] = [];
  const exercises: ExerciseRow[] = [];

  // Los archivados van con los demás, marcados: siguen siendo días de la
  // rutina para el historial (y así no se borran al reconciliar).
  const all: [WorkoutDay, boolean][] = [
    ...routine.days.map((day): [WorkoutDay, boolean] => [day, false]),
    ...(routine.archivedDays ?? []).map((day): [WorkoutDay, boolean] => [
      day,
      true,
    ]),
  ];
  for (const [day, archived] of all) {
    const mapped = dayToRows(routine.id, day, archived);
    days.push(mapped.day);
    exercises.push(...mapped.exercises);
  }

  return {
    routine: {
      id: routine.id,
      name: routine.name,
      description: routine.description ?? null,
      timer_duration: null,
      created_at: routine.createdAt,
      linked_owner_id: routine.linkedOwnerId ?? null,
      source_routine_id: routine.sourceRoutineId ?? null,
      source_author: routine.sourceAuthor ?? null,
      source_owner_id: routine.sourceOwnerId ?? null,
    },
    days,
    exercises,
  };
}

// FK directas, sin saneado: en escrituras granulares el contexto garantiza que
// la rutina/día/ejercicio referenciados existen. El saneado de referencias
// colgando (datos legacy) lo aplica appDataToRows.
export function logToRows(
  log: WorkoutLog,
  newId: () => string = generateId
): LogRows {
  const exerciseLogs: ExerciseLogRow[] = [];
  const logSets: LogSetRow[] = [];

  for (const exerciseLog of log.exercises) {
    exerciseLogs.push({
      id: exerciseLog.id,
      workout_logs_id: log.id,
      exercises_id: exerciseLog.exerciseId || null,
      exercise_name: exerciseLog.exerciseName,
      catalog_id: exerciseLog.catalogId ?? null,
      exercise_order: exerciseLog.order,
      raw_input: exerciseLog.rawInput ?? '',
      notes: exerciseLog.notes ?? null,
      created_at: exerciseLog.timestamp,
    });

    exerciseLog.parsedSets.forEach((set, index) => {
      logSets.push({
        // id DETERMINISTA (no aleatorio): una serie de gimnasio no tiene id
        // propio en el dominio, pero el sync incremental (Fase 3) necesita que
        // el mismo dato lógico produzca SIEMPRE el mismo id, o cada push/pull
        // crearía filas nuevas y duplicaría las series. `exerciseLogId:orden`
        // es único (el exerciseLog.id es único y el orden lo es dentro de él).
        id: `${exerciseLog.id}:${index + 1}`,
        exercise_logs_id: exerciseLog.id,
        set_order: index + 1,
        weight: set.weight,
        reps: set.reps,
        is_extra: set.extra ? 1 : 0,
      });
    });
  }

  const cardioId = log.cardio ? log.cardio.id || newId() : '';
  const cardio: CardioLogRow | null = log.cardio
    ? {
        id: cardioId,
        workout_logs_id: log.id,
        type: log.cardio.type,
        // Mandan las entradas, pero el texto se sigue escribiendo (sacado de
        // ellas) para los móviles sin actualizar, que solo leen el texto.
        raw_input: formatCardioRaw(cardioEntryDataOf(log.cardio)),
        duration: log.cardio.duration ?? null,
        distance: log.cardio.distance ?? null,
        pace: log.cardio.pace ?? null,
        notes: log.cardio.notes ?? null,
      }
    : null;

  return {
    log: {
      id: log.id,
      routines_id: log.routineId || null,
      workout_days_id: log.dayId || null,
      date: log.date,
      created_at: log.createdAt,
      updated_at: log.updatedAt,
      starts_new_week: log.startsNewWeek ? 1 : 0,
      cardio_only: log.cardioOnly ? 1 : 0,
      is_deload: log.isDeload ? 1 : 0,
      notes: log.notes?.trim() ? log.notes : null,
    },
    exerciseLogs,
    logSets,
    cardio,
    // Una fila por entrada. Id determinista, como las series: `cardioId:orden`.
    cardioEntries: log.cardio
      ? cardioEntryDataOf(log.cardio).map((entry, index) => ({
          id: `${cardioId}:${index + 1}`,
          cardio_logs_id: cardioId,
          workout_logs_id: log.id,
          entry_order: index + 1,
          discipline: entry.discipline,
          label: entry.label,
          minutes: entry.minutes,
          speed: entry.speed,
          incline: entry.incline,
        }))
      : [],
  };
}

export function appDataToRows(
  data: WorkoutAppData,
  newId: () => string = generateId
): DbRows {
  const rows: DbRows = {
    settings: [{ key: SETTING_INITIALIZED, value: '1' }],
    routines: [],
    workoutDays: [],
    exercises: [],
    workoutLogs: [],
    exerciseLogs: [],
    logSets: [],
    cardioLogs: [],
    cardioEntries: [],
    // Todas, también las de rutinas que no van en estas filas (la copia en la
    // nube no sube las enlazadas, pero las notas de sus ejercicios son tuyas).
    exerciseNotes: (data.exerciseNotes ?? []).map(exerciseNoteToRow),
  };

  if (data.activeRoutineId) {
    rows.settings.push({
      key: SETTING_ACTIVE_ROUTINE_ID,
      value: data.activeRoutineId,
    });
  }

  if (data.selectedRoutineId) {
    rows.settings.push({
      key: SETTING_SELECTED_ROUTINE_ID,
      value: data.selectedRoutineId,
    });
  }

  const routineIds = new Set<string>();
  const dayIds = new Set<string>();
  const exerciseIds = new Set<string>();

  for (const routine of data.routines) {
    const mapped = routineToRows(routine);
    routineIds.add(mapped.routine.id);
    mapped.days.forEach((day) => dayIds.add(day.id));
    mapped.exercises.forEach((exercise) => exerciseIds.add(exercise.id));
    rows.routines.push(mapped.routine);
    rows.workoutDays.push(...mapped.days);
    rows.exercises.push(...mapped.exercises);
  }

  for (const log of data.logs) {
    const mapped = logToRows(log, newId);
    rows.workoutLogs.push(mapped.log);
    rows.exerciseLogs.push(...mapped.exerciseLogs);
    rows.logSets.push(...mapped.logSets);
    if (mapped.cardio) {
      rows.cardioLogs.push(mapped.cardio);
      rows.cardioEntries!.push(...mapped.cardioEntries);
    }
  }

  // Saneado: referencias del historial a rutinas/días/ejercicios ya borrados
  // (datos legacy) → NULL, para no violar las FK al insertar. La marca del
  // cardio suelto no es un día de ninguna rutina y se queda como está.
  for (const log of rows.workoutLogs) {
    if (log.routines_id && !routineIds.has(log.routines_id)) {
      log.routines_id = null;
    }
    if (
      log.workout_days_id &&
      log.workout_days_id !== CARDIO_ONLY_DAY_ID &&
      !dayIds.has(log.workout_days_id)
    ) {
      log.workout_days_id = null;
    }
  }
  // Los ejercicios ADICIONALES (lib/extraExercises) no están en ninguna rutina
  // a propósito: su id ES la marca de adicional y no se toca (exercises_id no
  // tiene FK).
  for (const exerciseLog of rows.exerciseLogs) {
    if (
      exerciseLog.exercises_id &&
      !exerciseIds.has(exerciseLog.exercises_id) &&
      !isExtraExerciseId(exerciseLog.exercises_id)
    ) {
      exerciseLog.exercises_id = null;
    }
  }

  return rows;
}

function byNumber<T>(select: (item: T) => number): (a: T, b: T) => number {
  return (a, b) => select(a) - select(b);
}

export function rowsToAppData(rows: DbRows): WorkoutAppData {
  const activeRoutineId = rows.settings.find(
    (setting) => setting.key === SETTING_ACTIVE_ROUTINE_ID
  )?.value;
  const selectedRoutineId = rows.settings.find(
    (setting) => setting.key === SETTING_SELECTED_ROUTINE_ID
  )?.value;

  const exercisesByDay = new Map<string, WorkoutExercise[]>();
  for (const row of [...rows.exercises].sort(
    byNumber((r) => r.exercise_order)
  )) {
    const exercise: WorkoutExercise = {
      id: row.id,
      name: row.name,
      order: row.exercise_order,
      targetReps: row.target_reps ?? undefined,
      targetSets: row.target_sets ?? undefined,
      catalogId: row.catalog_id ?? undefined,
    };
    const list = exercisesByDay.get(row.workout_days_id) ?? [];
    list.push(exercise);
    exercisesByDay.set(row.workout_days_id, list);
  }

  const daysByRoutine = new Map<string, WorkoutDay[]>();
  const archivedByRoutine = new Map<string, WorkoutDay[]>();
  for (const row of [...rows.workoutDays].sort(byNumber((r) => r.day_number))) {
    const day: WorkoutDay = {
      id: row.id,
      dayNumber: row.day_number,
      name: row.name,
      emoji: row.emoji,
      description: row.description ?? undefined,
      exercises: exercisesByDay.get(row.id) ?? [],
    };
    const target = row.archived === 1 ? archivedByRoutine : daysByRoutine;
    const list = target.get(row.routines_id) ?? [];
    list.push(day);
    target.set(row.routines_id, list);
  }

  const routines: WorkoutRoutine[] = [...rows.routines]
    .sort(byNumber((r) => r.created_at))
    .map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description ?? undefined,
      isActive: row.id === activeRoutineId,
      days: daysByRoutine.get(row.id) ?? [],
      ...(archivedByRoutine.has(row.id)
        ? { archivedDays: archivedByRoutine.get(row.id) }
        : {}),
      createdAt: row.created_at,
      linkedOwnerId: row.linked_owner_id ?? undefined,
      sourceRoutineId: row.source_routine_id ?? undefined,
      sourceAuthor: row.source_author ?? undefined,
      sourceOwnerId: row.source_owner_id ?? undefined,
    }));

  const setsByExerciseLog = new Map<string, LogSetRow[]>();
  // Una serie = un ejercicio + un orden. La nube arrastra filas de más para la
  // misma serie (las que se subieron con id aleatorio antes de la Fase 3), así
  // que se descartan las repetidas o el historial saldría multiplicado.
  const seenSets = new Set<string>();
  for (const row of [...rows.logSets].sort(byNumber((r) => r.set_order))) {
    const key = `${row.exercise_logs_id}:${row.set_order}`;
    if (seenSets.has(key)) continue;
    seenSets.add(key);
    const list = setsByExerciseLog.get(row.exercise_logs_id) ?? [];
    list.push(row);
    setsByExerciseLog.set(row.exercise_logs_id, list);
  }

  const exerciseLogsByLog = new Map<string, ExerciseLog[]>();
  for (const row of [...rows.exerciseLogs].sort(
    byNumber((r) => r.exercise_order)
  )) {
    const exerciseLog: ExerciseLog = {
      id: row.id,
      exerciseId: row.exercises_id ?? '',
      exerciseName: row.exercise_name,
      catalogId: row.catalog_id ?? undefined,
      order: row.exercise_order,
      rawInput: row.raw_input,
      parsedSets: (setsByExerciseLog.get(row.id) ?? []).map((set) =>
        set.is_extra
          ? { weight: set.weight, reps: set.reps, extra: true }
          : { weight: set.weight, reps: set.reps }
      ),
      notes: row.notes ?? undefined,
      timestamp: row.created_at,
    };
    const list = exerciseLogsByLog.get(row.workout_logs_id) ?? [];
    list.push(exerciseLog);
    exerciseLogsByLog.set(row.workout_logs_id, list);
  }

  // Entradas de cada cardio, en orden y sin repetidas (mismo criterio que las
  // series).
  const entriesByCardio = new Map<string, CardioEntryRow[]>();
  const seenEntries = new Set<string>();
  for (const row of [...(rows.cardioEntries ?? [])].sort(
    byNumber((r) => r.entry_order)
  )) {
    const key = `${row.cardio_logs_id}:${row.entry_order}`;
    if (seenEntries.has(key)) continue;
    seenEntries.add(key);
    const list = entriesByCardio.get(row.cardio_logs_id) ?? [];
    list.push(row);
    entriesByCardio.set(row.cardio_logs_id, list);
  }

  const cardioByLog = new Map<string, CardioLog>();
  for (const row of rows.cardioLogs) {
    const entries = (entriesByCardio.get(row.id) ?? []).map((entry) => ({
      discipline: entry.discipline ?? null,
      label: entry.label,
      minutes: entry.minutes ?? null,
      speed: entry.speed ?? null,
      incline: entry.incline ?? null,
    }));
    cardioByLog.set(row.workout_logs_id, {
      id: row.id,
      type: row.type,
      // Mandan las filas si cuadran con el texto. Si no, el texto lo editó un
      // móvil sin actualizar (deja las filas viejas) y manda él; sin filas (un
      // cardio de antes), también.
      entries: reconcileCardioEntries(entries, row.raw_input),
      duration: row.duration ?? undefined,
      distance: row.distance ?? undefined,
      pace: row.pace ?? undefined,
      notes: row.notes ?? undefined,
    });
  }

  const logs: WorkoutLog[] = [...rows.workoutLogs]
    .sort(byNumber((r) => r.created_at))
    .map((row) => ({
      id: row.id,
      routineId: row.routines_id ?? '',
      dayId: row.workout_days_id ?? '',
      date: row.date,
      exercises: exerciseLogsByLog.get(row.id) ?? [],
      cardio: cardioByLog.get(row.id),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      startsNewWeek: row.starts_new_week ? true : undefined,
      cardioOnly: row.cardio_only ? true : undefined,
      isDeload: row.is_deload ? true : undefined,
      notes: row.notes ?? undefined,
    }));

  const exerciseNotes: ExerciseNote[] = (rows.exerciseNotes ?? []).map(
    (row) => ({
      id: row.id,
      routineId: row.routines_id,
      exerciseKey: row.exercise_key,
      text: row.text ?? '',
      updatedAt: Number(row.updated_at) || 0,
    })
  );

  return { routines, activeRoutineId, selectedRoutineId, logs, exerciseNotes };
}
