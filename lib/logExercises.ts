import { ExerciseLog, WorkoutLog } from '../types';
import { ExerciseRef } from './exerciseIdentity';
import { isExtraExerciseLog } from './extraExercises';

/**
 * Emparejar lo apuntado en un entreno con el plan de HOY (Detalle de un
 * entreno pasado). Manda lo apuntado: el log guarda todos los ejercicios que
 * tenía el día al entrenar, con su nombre y su `catalogId`, así que un
 * ejercicio quitado después sigue saliendo y uno añadido después no aparece
 * en un entreno en el que no estaba.
 *
 * Con el plan se empareja por id (editar un día conserva el id) y, si no, por
 * identidad del ejercicio (lib/exerciseIdentity). La posición solo cuenta en
 * los registros viejos cuyos ids no coinciden con ninguno del día: emparejar
 * por posición cuando el resto sí coincide ponía en un ejercicio nuevo las
 * series del que se quitó.
 */

interface PlanExerciseLike {
  id: string;
  name: string;
  catalogId?: string;
  order: number;
}

export interface LoggedExerciseRow<P> {
  logged: ExerciseLog;
  plan?: P;
}

export function pairLoggedWithPlan<P extends PlanExerciseLike>(
  logged: ExerciseLog[],
  plan: P[],
  keyOf: (ref: ExerciseRef) => string
): LoggedExerciseRow<P>[] {
  const rows: LoggedExerciseRow<P>[] = [...logged]
    .filter((e) => !isExtraExerciseLog(e))
    .sort((a, b) => a.order - b.order)
    .map((e) => ({ logged: e }));
  const used = new Set<string>();
  const take = (row: LoggedExerciseRow<P>, p: P | undefined) => {
    if (!p) return;
    row.plan = p;
    used.add(p.id);
  };

  rows.forEach((row) =>
    take(
      row,
      plan.find((p) => p.id === row.logged.exerciseId)
    )
  );
  const anyIdMatch = used.size > 0;

  rows.forEach((row) => {
    if (row.plan) return;
    const key = keyOf({
      name: row.logged.exerciseName,
      catalogId: row.logged.catalogId,
    });
    take(
      row,
      plan.find(
        (p) =>
          !used.has(p.id) &&
          keyOf({ name: p.name, catalogId: p.catalogId }) === key
      )
    );
  });

  if (!anyIdMatch) {
    rows.forEach((row) => {
      if (row.plan) return;
      take(
        row,
        plan.find((p) => !used.has(p.id) && p.order === row.logged.order)
      );
    });
  }

  return rows;
}

/**
 * El mismo ejercicio en otro entreno (la sesión anterior, para comparar): por
 * id y, si no, por identidad. Nunca por posición, que comparaba con otro
 * ejercicio. Sin los adicionales, que no se comparan con nada.
 */
export function findLoggedExercise(
  log: WorkoutLog | null,
  exerciseId: string,
  ref: ExerciseRef,
  keyOf: (ref: ExerciseRef) => string
): ExerciseLog | null {
  const candidates = (log?.exercises ?? []).filter(
    (e) => !isExtraExerciseLog(e)
  );
  const byId = candidates.find((e) => e.exerciseId === exerciseId);
  if (byId) return byId;
  const key = keyOf(ref);
  return (
    candidates.find(
      (e) => keyOf({ name: e.exerciseName, catalogId: e.catalogId }) === key
    ) ?? null
  );
}
