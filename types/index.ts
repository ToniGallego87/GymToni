export interface WorkoutExercise {
  id: string;
  name: string;
  order: number;
  targetReps?: string;
  targetSets?: number;
  // Id del ejercicio en el catálogo (data/exerciseCatalog) si se eligió de ahí.
  // Permite mostrar su GIF de referencia. Opcional: los ejercicios tecleados a
  // mano no lo tienen.
  catalogId?: string;
}

export interface WorkoutDay {
  id: string;
  dayNumber: number;
  name: string;
  emoji: string;
  description?: string;
  exercises: WorkoutExercise[];
}

export interface WorkoutRoutine {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  days: WorkoutDay[];
  // Días que salieron del plan teniendo entrenamientos: no se entrenan ni
  // cuentan para "semana completa", pero el historial los sigue resolviendo
  // por su id (ver lib/routines.ts `archiveDay` y `findDayInRoutines`). Se
  // guardan con los demás, marcados (`workout_days.archived`).
  archivedDays?: WorkoutDay[];
  createdAt: number;
  // El descanso entre series NO va aquí: es un ajuste de la persona
  // (lib/restTimerStore `getRestDuration`), no de cada rutina.
  // Rutina AJENA añadida desde la comunidad por referencia: conserva los ids
  // originales de su autor y se entrena igual que las propias, pero NO se
  // edita (para cambiarla se saca una copia). Guarda el id de su dueño.
  linkedOwnerId?: string;
  // Rutina pública de la que procede: la enlazada apunta a sí misma y la copia
  // de una enlazada apunta al original. Evita enlazar dos veces lo mismo y
  // permite decir de dónde salió.
  sourceRoutineId?: string;
  // Nombre público de quien la creó, para dar el crédito en la ficha.
  sourceAuthor?: string;
  // Id de quien la creó. `linkedOwnerId` solo lo tiene la enlazada, y al sacar
  // una copia se cae; este sobrevive a la copia, que es lo que permite abrir el
  // perfil del autor desde cualquiera de las dos.
  sourceOwnerId?: string;
}

export interface ParsedSet {
  weight: number;
  reps: number;
  // Serie de MÁS, metida con el objetivo ya cumplido ("Serie extra"). Se apunta
  // y puede ser récord, pero no puntúa en ningún porcentaje de mejora (ver
  // `getSetPerformanceScore`): el % mide el trabajo del plan.
  extra?: boolean;
}

export interface ExerciseLog {
  id: string;
  exerciseId: string;
  exerciseName: string;
  // Ejercicio del catálogo con el que se entrenó (copia del de la rutina al
  // registrar). Es lo que identifica el ejercicio en el historial: el nombre es
  // solo la etiqueta (ver lib/exerciseIdentity.ts). Los registros anteriores a
  // 0.9 no lo tienen y se resuelven por el nombre.
  catalogId?: string;
  order: number;
  rawInput: string;
  parsedSets: ParsedSet[];
  // LEGADO: nota de este ejercicio en ESTE entreno (hasta 0.9). La nota pasó a
  // ser de la rutina y el ejercicio (`ExerciseNote`): esta ya no se escribe,
  // se conserva tal cual al reguardar el entreno y, mientras el ejercicio no
  // tenga nota propia, las de todas las semanas se enseñan juntas con su fecha
  // (ver lib/exerciseNotes.ts).
  notes?: string;
  timestamp: number;
}

/**
 * Nota de un ejercicio en una rutina: sale en ese ejercicio cada vez que se
 * entrena la rutina, en cualquier día que lo tenga. Es tuya aunque la rutina
 * sea de otra persona (enlazada de Comunidad), por eso no va dentro de la
 * rutina. `exerciseKey` es la identidad del ejercicio (lib/exerciseIdentity).
 * Borrar la nota es dejarla vacía: así manda sobre las notas viejas por semana.
 */
export interface ExerciseNote {
  id: string;
  routineId: string;
  exerciseKey: string;
  text: string;
  updatedAt: number;
}

/**
 * Una entrada de cardio estructurada (el equivalente a una serie de fuerza):
 * una fila por esfuerzo, con números de verdad en vez de texto. `discipline` es
 * el id fijo del selector (`treadmill-walk`…), o null para "Otro", que entonces
 * guarda su nombre en `label`. Ver `cardioEntriesFromRaw` en lib/cardio.ts.
 */
export interface CardioEntryData {
  discipline: string | null;
  label: string;
  minutes: number | null;
  speed: number | null;
  incline: number | null;
}

export interface CardioLog {
  id: string;
  type: string;
  // Las entradas (una por esfuerzo): la fuente de verdad del cardio, lo que se
  // registra, se edita y se calcula.
  entries: CardioEntryData[];
  // LEGADO: el texto de antes de las entradas ("Andar en cinta: 20min, 5kmh |
  // …"). En memoria no vive: `normalizeAppData` lo convierte en entradas al
  // cargar una copia JSON antigua. En `cardio_logs.raw_input` se sigue
  // escribiendo, sacado de las entradas, para los móviles sin actualizar
  // (`formatCardioRaw`); si al leer no cuadra con las filas, manda él
  // (`reconcileCardioEntries`).
  rawInput?: string;
  duration?: number;
  distance?: number;
  pace?: string;
  notes?: string;
}

export interface WorkoutLog {
  id: string;
  routineId: string;
  dayId: string;
  date: string;
  exercises: ExerciseLog[];
  cardio?: CardioLog;
  createdAt: number;
  updatedAt: number;
  // Fuerza el inicio de una nueva semana con este entrenamiento aunque el
  // agrupado automático por día repetido no lo haría (ver lib/weeks.ts).
  startsNewWeek?: boolean;
  // Sesión "solo cardio": no cuenta como entrenamiento de fuerza (no aparece
  // en Inicio ni en las semanas), pero sí en la vista de Cardio.
  cardioOnly?: boolean;
  // Semana de descarga (deload): la semana a la que pertenece este log baja las
  // cargas a propósito. Las semanas se derivan (no se guardan), así que la marca
  // vive en el/los log(s) del bloque. A efectos de estadística la semana queda
  // al margen: barra en blanco en la gráfica y no sirve de base al comparar.
  isDeload?: boolean;
  // Nota de la SESIÓN: el contexto del día ("gym lleno, cambié banca por
  // mancuernas"), que es lo que explica los datos raros al revisar el
  // histórico. Distinta de `ExerciseLog.notes` (de un ejercicio concreto) y de
  // `CardioLog.notes` (del cardio).
  notes?: string;
}

export interface WorkoutAppData {
  routines: WorkoutRoutine[];
  activeRoutineId?: string;
  // Rutina marcada como seleccionada en la vista de Rutinas. Es independiente
  // de la activa: seleccionar una rutina no la activa (ver WorkoutContext).
  selectedRoutineId?: string;
  logs: WorkoutLog[];
  // Notas por rutina y ejercicio. Opcional: las copias de antes no las traen
  // (entonces valen las notas por semana de los entrenos, ver ExerciseLog).
  exerciseNotes?: ExerciseNote[];
}

export type WorkoutState = WorkoutAppData;

export type WorkoutAction =
  | { type: 'SET_APP_DATA'; payload: WorkoutAppData }
  | { type: 'ADD_ROUTINE'; payload: WorkoutRoutine }
  | { type: 'DELETE_ROUTINE'; payload: string }
  | { type: 'UPDATE_ROUTINE'; payload: WorkoutRoutine }
  | { type: 'SET_ACTIVE_ROUTINE'; payload: string }
  | { type: 'SET_SELECTED_ROUTINE'; payload: string | undefined }
  | { type: 'ADD_WORKOUT_LOG'; payload: WorkoutLog }
  | { type: 'UPDATE_WORKOUT_LOG'; payload: WorkoutLog }
  | { type: 'DELETE_WORKOUT_LOG'; payload: string }
  | {
      type: 'UPDATE_DAY';
      payload: { routineId: string; dayId: string; day: WorkoutDay };
    }
  | { type: 'SET_EXERCISE_NOTE'; payload: ExerciseNote }
  | { type: 'CLEAR_DATA' };
