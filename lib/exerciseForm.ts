// Modelo de edición de ejercicios, compartido por "Nueva rutina" y por el
// editor de ejercicios de un día ya guardado (RoutineDetailScreen).
//
// La fila (`ExerciseForm`) es lo que se edita: nombre + series + reps/segundos.
// `buildWorkoutExercises` la convierte al ejercicio que guarda la app,
// CONSERVANDO el id: el historial referencia `exerciseId`, así que reasignarlo
// (como hacía el editor por texto, que los repartía por posición) cruzaba las
// comparaciones de progreso entre ejercicios distintos.
import { WorkoutExercise } from '../types';
import { generateId, truncateText } from './utils';

export type RepUnit = 'reps' | 'seg';

export interface ExerciseForm {
  id: string;
  name: string;
  sets: number;
  // Reps/segundos como texto corto: admite rangos ("6-8") y matices ("10-12/lado").
  reps: string;
  unit: RepUnit;
  // Id del catálogo si el ejercicio se eligió del catálogo (para su GIF).
  catalogId?: string;
}

export const MIN_SETS = 1;
export const MAX_SETS = 12;

// Longitudes máximas del formulario de rutina: las de los `maxLength` de los
// campos, y las mismas para lo que entra importado (texto plano, enlace, QR),
// que no pasa por esos campos. Muy por debajo de los topes de la nube
// (lib/cloud/cloudRows.ts): lo que la app crea siempre se puede subir.
export const ROUTINE_NAME_MAX_LENGTH = 40;
export const ROUTINE_DESCRIPTION_MAX_LENGTH = 80;
export const DAY_TITLE_MAX_LENGTH = 30;
export const EXERCISE_NAME_MAX_LENGTH = 80;
export const REPS_MAX_LENGTH = 10;
const CATALOG_ID_MAX_LENGTH = 40;
/** Ejercicios por día al importar (la nube admite 100; un día real tiene ~10). */
export const MAX_IMPORTED_EXERCISES_PER_DAY = 40;
/** Días de una rutina: crear, importar por texto y por enlace/QR. */
export const MAX_ROUTINE_DAYS = 7;

// Unidad de tiempo al final de las reps ("30s", "20-30 seg").
const SECONDS_SUFFIX_REGEX = /\s*(s|seg|sec)\s*$/i;
function clampSets(sets: number): number {
  return Math.min(MAX_SETS, Math.max(MIN_SETS, sets));
}

export function createEmptyExercise(): ExerciseForm {
  return { id: generateId(), name: '', sets: 3, reps: '10-12', unit: 'reps' };
}

// Construye una fila a partir de nombre + series + reps (string), separando la
// unidad. La "s" solo es de segundos detrás de una cifra: la de "8 reps" no.
export function makeExercise(
  name: string,
  setsRaw: string,
  repsRaw: string,
  catalogId?: string
): ExerciseForm {
  const sets = clampSets(parseInt(setsRaw, 10) || 3);
  let reps = repsRaw.trim();
  let unit: RepUnit = 'reps';

  if (/\d\s*(s|segs?|secs?|segundos?|seconds?)\b/i.test(reps)) {
    unit = 'seg';
    reps = reps.replace(/\s*(s|segs?|secs?|segundos?|seconds?)\b/i, '').trim();
  } else {
    reps = reps.replace(/\s*(reps?|repeticiones|repetitions)\b\.?/i, '').trim();
  }

  return {
    id: generateId(),
    name: truncateText(name.trim(), EXERCISE_NAME_MAX_LENGTH),
    sets,
    reps: truncateText(reps || '10', REPS_MAX_LENGTH),
    unit,
    catalogId: catalogId && truncateText(catalogId, CATALOG_ID_MAX_LENGTH),
  };
}

// targetReps que entiende el resto de la app: añade la unidad de segundos.
export function buildTargetReps(exercise: ExerciseForm): string {
  const reps = exercise.reps.trim() || (exercise.unit === 'seg' ? '30' : '10');
  return exercise.unit === 'seg' ? `${reps}s` : reps;
}

/**
 * Ejercicio guardado → fila editable. Conserva el id (ver cabecera del módulo)
 * y separa la unidad del texto de reps ("30s" → 30 + segundos).
 */
export function exerciseFormFromExercise(
  exercise: WorkoutExercise
): ExerciseForm {
  const rawReps = (exercise.targetReps ?? '').trim();
  const isSeconds = SECONDS_SUFFIX_REGEX.test(rawReps);
  const reps = isSeconds ? rawReps.replace(SECONDS_SUFFIX_REGEX, '') : rawReps;

  return {
    id: exercise.id,
    name: exercise.name,
    sets: clampSets(exercise.targetSets ?? 3),
    reps: reps || (isSeconds ? '30' : '10'),
    unit: isSeconds ? 'seg' : 'reps',
    catalogId: exercise.catalogId,
  };
}

/**
 * Filas → ejercicios guardables. Descarta las que no tienen nombre y renumera
 * el orden; el id de cada fila viaja intacto.
 */
export function buildWorkoutExercises(
  forms: ExerciseForm[]
): WorkoutExercise[] {
  return forms
    .filter((form) => form.name.trim())
    .map((form, index) => ({
      id: form.id,
      name: form.name.trim(),
      order: index + 1,
      targetSets: form.sets,
      targetReps: buildTargetReps(form),
      catalogId: form.catalogId,
    }));
}
