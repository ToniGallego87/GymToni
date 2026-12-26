import { useEffect, useMemo, useReducer } from 'react';
import { AppState } from 'react-native';
import {
  isOngoingWorkout,
  isStrengthLogComplete,
  lateNightEndsAt,
} from '@lib/openWorkout';
import { logDateKey } from '@lib/utils';
import { WorkoutLog, WorkoutRoutine } from '../types';
import { useToday } from './useToday';

/**
 * El entreno con el que se está hoy, entre los `logs` dados: el de hoy o, si no
 * hay, el de anoche que se quedó a medias al cruzar la medianoche. Este último
 * caduca solo (ver `isOngoingWorkout`), también con la app en segundo plano.
 */
export function useCurrentWorkout(
  logs: WorkoutLog[],
  routines: WorkoutRoutine[]
): WorkoutLog | undefined {
  const today = useToday();
  const [tick, refresh] = useReducer((n: number) => n + 1, 0);
  const current = useMemo(
    () =>
      logs.find((log) => logDateKey(log) === today) ??
      logs.find(
        (log) =>
          isOngoingWorkout(log, today) && !isStrengthLogComplete(log, routines)
      ),
    // `tick`: el de anoche depende también de la hora.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [logs, routines, today, tick]
  );

  const endsAt =
    current && logDateKey(current) !== today ? lateNightEndsAt(current) : null;
  useEffect(() => {
    if (endsAt === null) return;
    const timer = setTimeout(refresh, Math.max(0, endsAt - Date.now()));
    // Los temporizadores se congelan en segundo plano.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [endsAt]);

  return current;
}
