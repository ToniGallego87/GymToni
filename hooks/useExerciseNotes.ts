import { useCallback, useMemo } from 'react';
import { ExerciseRef } from '@lib/exerciseIdentity';
import { buildExerciseNoteIndex, exerciseNoteText } from '@lib/exerciseNotes';
import { useExerciseKeyResolver } from './useExerciseKeyResolver';
import { useWorkout } from './useWorkout';

/**
 * Nota de un ejercicio en una rutina (ver lib/exerciseNotes.ts): la propia o,
 * si no tiene, las viejas por semana juntas. Devuelve la función de consulta;
 * el índice se rehace solo cuando cambian el historial o las notas.
 */
export function useExerciseNoteOf(): (
  routineId: string,
  exercise: ExerciseRef
) => string {
  const { state } = useWorkout();
  const resolve = useExerciseKeyResolver();
  const index = useMemo(
    () => buildExerciseNoteIndex(state.logs, state.exerciseNotes, resolve),
    [state.logs, state.exerciseNotes, resolve]
  );
  return useCallback(
    (routineId, exercise) =>
      exerciseNoteText(index, routineId, resolve(exercise)),
    [index, resolve]
  );
}
