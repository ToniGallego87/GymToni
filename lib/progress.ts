import { ExerciseLog, ParsedSet, WorkoutLog } from '../types';
import {
  BODYWEIGHT_SHARE,
  FULL_BODY_SHARE,
  SUPPORTED_BODY_SHARE,
} from '../data/bodyweightExercises';
import { weightForTimestamp, WeightSegment } from './cardio';
import {
  canonicalCatalogId,
  ExerciseRef,
  slugExerciseName,
} from './exerciseIdentity';
import { isExtraExerciseLog } from './extraExercises';
import { getLogTimestamp } from './utils';

export interface ImprovementResult {
  isImproved: boolean;
  percent: number;
}

/**
 * Porcentaje de mejora que se asigna la primera vez que se registra un
 * ejercicio/sesión (no hay sesión anterior con la que comparar).
 * Se centraliza aquí para que todas las pantallas muestren el mismo valor.
 */
export const FIRST_TIME_IMPROVEMENT_PERCENT = 30;

/**
 * ¿Una serie puntúa? Descarta las que no son números y las omitidas (el "—" que
 * deja "Saltar resto" se guarda como -1). Fuente única: la usan tanto los
 * porcentajes por sesión/semana de aquí como el histórico por ejercicio
 * (`lib/exerciseProgress.ts`), que la tenían duplicada con el mismo cuerpo.
 */
export function isValidSet(setItem: ParsedSet): boolean {
  return (
    Number.isFinite(setItem.weight) &&
    Number.isFinite(setItem.reps) &&
    setItem.weight >= 0 &&
    setItem.reps > 0
  );
}

/**
 * Carga virtual (kg) que se suma al peso antes de puntuar, salvo en los
 * ejercicios que levantan el cuerpo (ver `exerciseLoad`).
 * Representa que "el cuerpo también pesa": una serie sin lastre no vale 0.
 * Sin ella la puntuación usaba dos escalas incompatibles (reps a pelo cuando
 * peso 0, e1RM cuando peso > 0), y añadir poco lastre a un ejercicio de peso
 * corporal HUNDÍA la nota —salías en rojo tras mejorar—.
 * Valor 10 elegido para que una serie sin peso siga puntuando como sus reps
 * (10 × (1 + reps/30) = reps cuando reps = 15), sin romper el histórico.
 */
export const BODYWEIGHT_VIRTUAL_LOAD = 10;

/** Peso corporal de la persona: un número o sus tramos (lib/bodyWeight.ts). */
export type BodyWeight = number | WeightSegment[];

// Nombres (ya normalizados) de los ejercicios sin catálogo que levantan el
// cuerpo. Lo asistido o en máquina no: ahí los kilos son ayuda o carga entera.
const NOT_BODYWEIGHT_NAME =
  /\b(asistid[oa]s?|assisted|maquina|machine|polea|cable|multipower|smith|bandas?|bands?|gomas?)\b/;
const SUPPORTED_NAME =
  /\b(flexiones|push ?ups?|remos? invertidos?|inverted rows?|bench dips?|fondos? (en|de|entre) (\w+ )?banc(o|os|a))\b/;
const FULL_BODY_NAME =
  /\b(dominadas?|pull ?ups?|chin ?ups?|muscle ?ups?|fondos|fondo (en|de) (paralelas|triceps|pecho)|dips?)\b/;

/**
 * Parte del peso corporal que mueve un ejercicio por su nombre: los propios y
 * los apuntes de antes de guardar el `catalogId`. 0 si no levanta el cuerpo.
 */
function bodyShareFromName(name: string): number {
  const slug = slugExerciseName(name);
  if (NOT_BODYWEIGHT_NAME.test(slug)) return 0;
  if (SUPPORTED_NAME.test(slug)) return SUPPORTED_BODY_SHARE;
  return FULL_BODY_NAME.test(slug) ? FULL_BODY_SHARE : 0;
}

/**
 * Kilos que se suman al peso apuntado antes de puntuar un ejercicio. En los que
 * levantan el cuerpo (dominadas, fondos, flexiones…) es tu peso corporal: pasar
 * de 6 a 8,5 kg de lastre pesando 75 es un +3 %, no el +16 % que salía sobre
 * la carga virtual. En los demás, o si nunca has anotado tu peso,
 * `BODYWEIGHT_VIRTUAL_LOAD`.
 *
 * Al comparar dos sesiones se usa UNA carga para las dos (el peso vigente en la
 * más reciente, `timestamp`): el % habla de tus series, no de la báscula, y con
 * las mismas series sale 0. Por eso admite varias referencias del MISMO
 * ejercicio: basta con que una lleve `catalogId`.
 */
export function exerciseLoad(
  refs: (ExerciseRef | null | undefined)[],
  bodyWeight: BodyWeight | undefined,
  timestamp: number
): number {
  let kilos = 0;
  if (Array.isArray(bodyWeight)) {
    // Sin tramos, `weightForTimestamp` supone un peso: aquí no se inventa.
    if (bodyWeight.length) kilos = weightForTimestamp(bodyWeight, timestamp);
  } else if (bodyWeight) {
    kilos = bodyWeight;
  }
  if (!(kilos > 0)) return BODYWEIGHT_VIRTUAL_LOAD;

  const share = bodyShareOf(refs);
  return share > 0 ? kilos * share : BODYWEIGHT_VIRTUAL_LOAD;
}

/** Parte del cuerpo que mueve el ejercicio de esas referencias (0 si nada). */
function bodyShareOf(refs: (ExerciseRef | null | undefined)[]): number {
  const catalogId = refs.find((ref) => ref?.catalogId)?.catalogId;
  return catalogId
    ? BODYWEIGHT_SHARE[canonicalCatalogId(catalogId)] ?? 0
    : Math.max(0, ...refs.map((ref) => bodyShareFromName(ref?.name ?? '')));
}

/**
 * ¿Ejercicio que levanta el cuerpo (dominadas, fondos, flexiones…)? Ahí los
 * kilos que se apuntan son el lastre, y así los rotula el registro.
 */
export function isBodyweightExercise(ref: ExerciseRef): boolean {
  return bodyShareOf([ref]) > 0;
}

/** Un apunte del historial como referencia de ejercicio (para `exerciseLoad`). */
export function exerciseRefOf(exerciseLog: ExerciseLog): ExerciseRef {
  return { name: exerciseLog.exerciseName, catalogId: exerciseLog.catalogId };
}

/**
 * Puntuación de un set como 1RM ESTIMADO (fórmula de Epley) sobre el peso más
 * la carga del ejercicio (`exerciseLoad`): normaliza peso y reps en un único
 * valor de fuerza. Es la unidad sobre la que se construyen todos los
 * porcentajes de la app.
 * Se eligió frente al volumen de carga (peso × reps) porque trata "subir peso
 * bajando alguna repetición" como progreso —que es lo que se espera al entrenar
 * fuerza—, no como retroceso. Sumar los e1RM de las series sigue premiando hacer
 * más series y más repeticiones.
 * La carga virtual hace la escala CONTINUA: pasar de 0 a 0,5 kg siempre sube la
 * nota, nunca la hunde.
 * Una serie EXTRA (de más sobre el objetivo) puntúa 0: de aquí cuelgan todos
 * los porcentajes (ejercicio, sesión, semana, logros), y apuntar una serie de
 * más no puede subir la nota frente a una semana que no la hizo.
 */
export function getSetPerformanceScore(
  setItem: ParsedSet,
  load: number = BODYWEIGHT_VIRTUAL_LOAD
): number {
  if (setItem.extra || !isValidSet(setItem)) return 0;

  return getEstimatedOneRepMax(setItem.weight + load, setItem.reps);
}

/**
 * 1RM estimado (fórmula de Epley): peso × (1 + reps/30).
 */
export function getEstimatedOneRepMax(weight: number, reps: number): number {
  if (
    !Number.isFinite(weight) ||
    !Number.isFinite(reps) ||
    reps <= 0 ||
    weight < 0
  ) {
    return 0;
  }
  return weight * (1 + reps / 30);
}

export function getTotalSetsStrengthScore(
  parsedSets: ParsedSet[] = [],
  load: number = BODYWEIGHT_VIRTUAL_LOAD
): number {
  if (!parsedSets || parsedSets.length === 0) return 0;

  return parsedSets.reduce((sumScore, setItem) => {
    return sumScore + getSetPerformanceScore(setItem, load);
  }, 0);
}

export function getExerciseStrengthScore(
  exerciseLog: ExerciseLog | null,
  load: number = BODYWEIGHT_VIRTUAL_LOAD
): number {
  if (!exerciseLog) return 0;
  return getTotalSetsStrengthScore(exerciseLog.parsedSets || [], load);
}

/** Ejercicio del catálogo de un apunte (una copia del catálogo → su principal). */
function catalogKey(exerciseLog: ExerciseLog): string {
  return exerciseLog.catalogId ? canonicalCatalogId(exerciseLog.catalogId) : '';
}

/**
 * ¿Se hizo realmente este ejercicio? Un ejercicio saltado puede existir en el
 * log con series vacías o a guiones: sin ninguna serie válida no puntúa.
 */
export function hasScoringSets(exerciseLog: ExerciseLog | null): boolean {
  return !!exerciseLog?.parsedSets?.some(isValidSet);
}

/**
 * Dos sesiones enfrentadas, PONDERADAS POR SERIES: cada ejercicio pesa las
 * series que tenía la sesión anterior y aporta su propio % de cambio. Así manda
 * el trabajo que se le dedica y no los kilos que mueve: sumando puntuaciones,
 * un press de 75 kg valía seis veces una dominada y él solo se comía la subida
 * de los demás. `previous` son series y `current` esas series × la mejora, así
 * que los días de una semana se suman tal cual y la ponderación se conserva.
 * Son las series de la ANTERIOR para que dejarse una hoy no le quite peso.
 *
 * Cuentan SOLO los ejercicios registrados en AMBAS sesiones. Uno que hoy no se
 * hizo NO vale cero (salía un −100% que además hundía el % de la sesión y el de
 * la semana), y uno que se estrena tampoco cuenta como mejora infinita: los dos
 * casos quedan fuera de los dos lados.
 * El emparejado es por `exerciseId`; si no cuadra, por el ejercicio del
 * catálogo (el mismo ejercicio cambia de id entre rutinas, y de nombre si se
 * reescribe); y si tampoco, por nombre normalizado (apuntes sin catálogo).
 * Los ejercicios ADICIONALES (lib/extraExercises) no entran en ningún lado.
 */
export function getComparableWorkoutScores(
  currentLog: WorkoutLog | null,
  previousLog: WorkoutLog | null,
  bodyWeight?: BodyWeight
): { current: number; previous: number } {
  if (!currentLog || !previousLog) return { current: 0, previous: 0 };

  const previousById = new Map<string, ExerciseLog>();
  const previousByCatalog = new Map<string, ExerciseLog>();
  const previousByName = new Map<string, ExerciseLog>();
  const remember = (
    map: Map<string, ExerciseLog>,
    key: string,
    log: ExerciseLog
  ) => {
    if (key && !map.has(key)) map.set(key, log);
  };
  (previousLog.exercises || [])
    .filter((e) => hasScoringSets(e) && !isExtraExerciseLog(e))
    .forEach((exerciseLog) => {
      remember(previousById, exerciseLog.exerciseId, exerciseLog);
      remember(previousByCatalog, catalogKey(exerciseLog), exerciseLog);
      remember(
        previousByName,
        slugExerciseName(exerciseLog.exerciseName),
        exerciseLog
      );
    });

  const matched = new Set<ExerciseLog>();
  let current = 0;
  let previous = 0;

  (currentLog.exercises || [])
    .filter((e) => hasScoringSets(e) && !isExtraExerciseLog(e))
    .forEach((exerciseLog) => {
      const catalog = catalogKey(exerciseLog);
      const match =
        (exerciseLog.exerciseId
          ? previousById.get(exerciseLog.exerciseId)
          : undefined) ||
        (catalog ? previousByCatalog.get(catalog) : undefined) ||
        previousByName.get(slugExerciseName(exerciseLog.exerciseName));
      if (!match || matched.has(match)) return;

      matched.add(match);
      const load = exerciseLoad(
        [exerciseRefOf(exerciseLog), exerciseRefOf(match)],
        bodyWeight,
        getLogTimestamp(currentLog)
      );
      const previousScore = getExerciseStrengthScore(match, load);
      if (previousScore <= 0) return;
      const sets = match.parsedSets.filter(
        (s) => !s.extra && isValidSet(s)
      ).length;
      previous += sets;
      // El cociente primero: con las mismas series da 1 exacto, y multiplicar
      // antes dejaba un resto de coma flotante que se contaba como mejora.
      current +=
        sets * (getExerciseStrengthScore(exerciseLog, load) / previousScore);
    });

  return { current, previous };
}

/**
 * Mejora de una sesión respecto a otra, comparando solo los ejercicios que
 * tienen las dos (ver `getComparableWorkoutScores`). `null` si no hay ninguno
 * en común: no hay nada que comparar.
 */
export function buildWorkoutImprovement(
  currentLog: WorkoutLog | null,
  previousLog: WorkoutLog | null,
  bodyWeight?: BodyWeight
): ImprovementResult | null {
  const { current, previous } = getComparableWorkoutScores(
    currentLog,
    previousLog,
    bodyWeight
  );
  if (current <= 0 && previous <= 0) return null;
  return buildImprovementFromStrengthScores(current, previous);
}

export function buildImprovementFromStrengthScores(
  currentScore: number,
  previousScore: number
): ImprovementResult | null {
  if (!Number.isFinite(currentScore) || !Number.isFinite(previousScore))
    return null;

  if (previousScore <= 0 && currentScore > 0) {
    return { isImproved: true, percent: FIRST_TIME_IMPROVEMENT_PERCENT };
  }

  if (previousScore <= 0 && currentScore <= 0) {
    return null;
  }

  const deltaPct = ((currentScore - previousScore) / previousScore) * 100;
  return { isImproved: deltaPct > 0, percent: Math.abs(deltaPct) };
}

/** Tope de duración creíble: por encima, el dato no es un entreno seguido. */
export const MAX_WORKOUT_MINUTES = 240;
/**
 * Hueco máximo entre un ejercicio y el siguiente dentro de una sesión. Uno
 * apuntado más tarde es una corrección o un olvido metido después, no parte
 * del entreno.
 */
export const MAX_WORKOUT_GAP_MINUTES = 60;

/**
 * Las horas de cada ejercicio movidas `delta` ms: al cambiar el entreno de día
 * se mueve su `createdAt` y, si ellas se quedaran en el día viejo, el hueco
 * de días entre el inicio y la última serie dejaría la duración en 0.
 */
export function shiftExerciseTimestamps(
  exercises: ExerciseLog[],
  delta: number
): ExerciseLog[] {
  if (!delta) return exercises;
  return exercises.map((e) =>
    typeof e.timestamp === 'number' && e.timestamp > 0
      ? { ...e, timestamp: e.timestamp + delta }
      : e
  );
}

/**
 * Duración de un entreno en minutos: del inicio de la sesión (`createdAt`, la
 * primera serie) a la última serie apuntada (el mayor `timestamp` de sus
 * ejercicios). Mide cuándo se registró, no el tiempo real bajo la barra: si
 * todo se mete al acabar sale 0.
 *
 * Las horas se recorren en orden y la sesión se corta en el primer hueco de
 * más de MAX_WORKOUT_GAP_MINUTES: un ejercicio apuntado horas después (el
 * último que se olvidó y se metió por la tarde) ya no tira toda la duración.
 * Antes la estiraba hasta pasar el tope y no se enseñaba nada. Fuera de
 * 1..MAX_WORKOUT_MINUTES devuelve 0 (no se enseña).
 */
export function workoutDurationMinutes(log: WorkoutLog): number {
  return sessionDurationMinutes(
    log.createdAt,
    (log.exercises ?? []).map((e) => e.timestamp)
  );
}

/**
 * La misma medida que `workoutDurationMinutes`, a partir del inicio y de las
 * horas de cada ejercicio sueltas: el registro la calcula en vivo, antes de
 * que exista el log guardado.
 */
export function sessionDurationMinutes(
  createdAt: number | undefined,
  timestamps: (number | undefined)[]
): number {
  if (typeof createdAt !== 'number') return 0;
  const stamps = timestamps
    .filter((ts): ts is number => typeof ts === 'number' && ts > 0)
    .sort((a, b) => a - b);
  const maxGap = MAX_WORKOUT_GAP_MINUTES * 60000;
  let end = createdAt;
  for (const ts of stamps) {
    if (ts - end > maxGap) break;
    end = Math.max(end, ts);
  }
  const minutes = Math.round((end - createdAt) / 60000);
  return minutes >= 1 && minutes <= MAX_WORKOUT_MINUTES ? minutes : 0;
}
