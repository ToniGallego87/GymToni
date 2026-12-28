import {
  dayLogProgress,
  findLogToContinue,
  isOngoingWorkout,
  isStrengthLogComplete,
  logsForAwards,
  nextExerciseId,
} from '../openWorkout';
import { WorkoutDay, WorkoutLog, WorkoutRoutine } from '../../types';

const day: WorkoutDay = {
  id: 'd1',
  dayNumber: 1,
  name: 'Día 1 - Empuje',
  emoji: 'push',
  exercises: [
    { id: 'e1', name: 'Press banca', targetSets: 3 },
    { id: 'e2', name: 'Fondos', targetSets: 2 },
    // Sin objetivo: no se mide.
    { id: 'e3', name: 'Estiramientos' },
  ],
} as WorkoutDay;

const routine = { id: 'r1', days: [day] } as WorkoutRoutine;

const set = (extra = false) => ({
  weight: 60,
  reps: 8,
  ...(extra && { extra }),
});

function log(
  sets: Record<string, number | { plan: number; extra: number }>,
  isDeload = false
): WorkoutLog {
  return {
    id: 'l1',
    routineId: 'r1',
    dayId: 'd1',
    isDeload,
    exercises: Object.entries(sets).map(([exerciseId, n]) => {
      const plan = typeof n === 'number' ? n : n.plan;
      const extra = typeof n === 'number' ? 0 : n.extra;
      return {
        exerciseId,
        parsedSets: [
          ...Array.from({ length: plan }, () => set()),
          ...Array.from({ length: extra }, () => set(true)),
        ],
      };
    }),
  } as unknown as WorkoutLog;
}

describe('dayLogProgress', () => {
  it('cuenta las series del plan ya hechas', () => {
    expect(dayLogProgress(log({ e1: 1 }), day)).toBe(0.2);
    expect(dayLogProgress(log({ e1: 3 }), day)).toBe(0.6);
    expect(dayLogProgress(log({ e1: 3, e2: 2 }), day)).toBe(1);
    expect(dayLogProgress(log({}), day)).toBe(0);
  });

  it('en descarga el objetivo baja una serie', () => {
    expect(dayLogProgress(log({ e1: 2, e2: 1 }, true), day)).toBe(1);
    expect(dayLogProgress(log({ e1: 2, e2: 1 }), day)).toBe(0.6);
  });

  it('las series extra no cierran el objetivo', () => {
    expect(dayLogProgress(log({ e1: { plan: 2, extra: 2 }, e2: 2 }), day)).toBe(
      0.8
    );
  });

  it('las de más de un ejercicio no tapan las que faltan en otro', () => {
    expect(dayLogProgress(log({ e1: 5 }), day)).toBe(0.6);
  });

  it('sin día o sin nada que medir, completo', () => {
    expect(dayLogProgress(log({}), undefined)).toBe(1);
    expect(
      dayLogProgress(log({}), { ...day, exercises: [day.exercises[2]] })
    ).toBe(1);
  });

  it('isStrengthLogComplete usa la misma regla', () => {
    expect(isStrengthLogComplete(log({ e1: 3, e2: 2 }), [routine])).toBe(true);
    expect(
      isStrengthLogComplete(log({ e1: { plan: 2, extra: 1 }, e2: 2 }), [
        routine,
      ])
    ).toBe(false);
    expect(isStrengthLogComplete(log({}), [])).toBe(true);
  });
});

describe('nextExerciseId', () => {
  const ex = (id: string, done: number, target = 3) => ({ id, done, target });

  it('el que está a medias, aunque haya uno vacío antes', () => {
    expect(nextExerciseId([ex('a', 3), ex('b', 0), ex('c', 1)])).toBe('c');
    expect(nextExerciseId([ex('a', 2), ex('b', 1)])).toBe('a');
  });

  it('sin ninguno a medias, el primero vacío', () => {
    expect(nextExerciseId([ex('a', 3), ex('b', 0), ex('c', 0)])).toBe('b');
  });

  it('uno sin objetivo no está a medias: solo va si está vacío o no queda otro', () => {
    expect(nextExerciseId([ex('a', 2, 0), ex('b', 0)])).toBe('b');
    expect(nextExerciseId([ex('a', 2, 0), ex('b', 3)])).toBe('a');
  });

  it('con todo hecho, ninguno', () => {
    expect(nextExerciseId([ex('a', 3), ex('b', 4)])).toBeNull();
    expect(nextExerciseId([])).toBeNull();
  });
});

describe('entreno que cruza la medianoche', () => {
  const at = (day: number, hour: number, minute = 0) =>
    new Date(2026, 5, day, hour, minute).getTime();
  const session = (
    id: string,
    date: string,
    startedAt: number,
    lastSetAt: number,
    extra: Partial<WorkoutLog> = {}
  ): WorkoutLog =>
    ({
      id,
      dayId: 'd1',
      date,
      createdAt: startedAt,
      exercises: [{ exerciseId: 'e1', timestamp: lastSetAt, parsedSets: [] }],
      ...extra,
    }) as unknown as WorkoutLog;
  const lastNight = session('n', '2026-06-09', at(9, 23), at(9, 23, 50));

  it('el de anoche sigue en curso tres horas desde su última serie', () => {
    expect(isOngoingWorkout(lastNight, '2026-06-10', at(10, 0, 5))).toBe(true);
    expect(isOngoingWorkout(lastNight, '2026-06-10', at(10, 2, 49))).toBe(true);
    expect(isOngoingWorkout(lastNight, '2026-06-10', at(10, 2, 50))).toBe(
      false
    );
  });

  it('el de hoy siempre; el de anteayer o el cardio de ayer, no', () => {
    const today = session('t', '2026-06-10', at(10, 8), at(10, 9));
    expect(isOngoingWorkout(today, '2026-06-10', at(10, 22))).toBe(true);
    expect(isOngoingWorkout(lastNight, '2026-06-11', at(10, 0, 5))).toBe(false);
    expect(
      isOngoingWorkout(
        { ...lastNight, cardioOnly: true },
        '2026-06-10',
        at(10, 0, 5)
      )
    ).toBe(false);
  });

  it('corregirlo por la mañana no lo reabre', () => {
    const edited = { ...lastNight, updatedAt: at(10, 9) };
    expect(isOngoingWorkout(edited, '2026-06-10', at(10, 9, 1))).toBe(false);
  });

  it('findLogToContinue retoma el más reciente del día, o ninguno', () => {
    const now = at(10, 0, 5);
    const other = { ...lastNight, id: 'o', dayId: 'd2' };
    expect(
      findLogToContinue([other, lastNight], 'd1', {}, '2026-06-10', now)?.id
    ).toBe('n');
    // "Nueva semana" a propósito: el de anoche no.
    expect(
      findLogToContinue(
        [lastNight],
        'd1',
        { onlyToday: true },
        '2026-06-10',
        now
      )
    ).toBeNull();
    expect(
      findLogToContinue([lastNight], 'd1', {}, '2026-06-10', at(10, 9))
    ).toBeNull();
  });

  it('a medias, tampoco cuenta para retos al dar las doce', () => {
    jest.useFakeTimers().setSystemTime(at(10, 0, 5));
    const logs = [{ ...lastNight, exercises: log({ e1: 1 }).exercises }];
    logs[0].exercises[0].timestamp = at(9, 23, 50);
    expect(logsForAwards(logs, null, [routine], '2026-06-10')).toEqual([]);
    jest.setSystemTime(at(10, 9));
    expect(logsForAwards([...logs], null, [routine], '2026-06-10')).toEqual(
      logs
    );
    jest.useRealTimers();
  });
});
