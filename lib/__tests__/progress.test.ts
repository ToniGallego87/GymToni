import {
  buildWorkoutImprovement,
  exerciseLoad,
  getSetPerformanceScore,
  getEstimatedOneRepMax,
  getTotalSetsStrengthScore,
  buildImprovementFromStrengthScores,
  BODYWEIGHT_VIRTUAL_LOAD,
  FIRST_TIME_IMPROVEMENT_PERCENT,
  isBodyweightExercise,
  sessionDurationMinutes,
  shiftExerciseTimestamps,
  workoutDurationMinutes,
} from '../progress';
import { formatWorkoutDuration } from '../utils';
import { BODYWEIGHT_SHARE } from '../../data/bodyweightExercises';
import { getCatalogExercise } from '../../data/exerciseCatalog';
import { canonicalCatalogId } from '../exerciseIdentity';
import { ParsedSet, WorkoutLog } from '../../types';

describe('getEstimatedOneRepMax (Epley)', () => {
  it('devuelve 0 con reps no válidas', () => {
    expect(getEstimatedOneRepMax(100, 0)).toBe(0);
    expect(getEstimatedOneRepMax(-5, 10)).toBe(0);
  });

  it('aplica la fórmula de Epley', () => {
    expect(getEstimatedOneRepMax(100, 10)).toBeCloseTo(133.33, 1);
  });
});

describe('getTotalSetsStrengthScore (1RM estimado sobre carga virtual)', () => {
  it('puntúa sin carga externa con la carga virtual del cuerpo', () => {
    expect(getTotalSetsStrengthScore([{ weight: 0, reps: 20 }])).toBeCloseTo(
      getEstimatedOneRepMax(BODYWEIGHT_VIRTUAL_LOAD, 20),
      5
    );
  });

  it('mantiene la escala vieja del peso corporal a 15 reps', () => {
    expect(getTotalSetsStrengthScore([{ weight: 0, reps: 15 }])).toBeCloseTo(
      15,
      5
    );
  });

  it('devuelve 0 sin sets', () => {
    expect(getTotalSetsStrengthScore([])).toBe(0);
  });

  it('suma el 1RM estimado (con carga virtual) de todos los sets', () => {
    expect(
      getTotalSetsStrengthScore([
        { weight: 100, reps: 5 },
        { weight: 100, reps: 5 },
      ])
    ).toBeCloseTo(
      getEstimatedOneRepMax(100 + BODYWEIGHT_VIRTUAL_LOAD, 5) * 2,
      5
    );
  });

  it('valora subir peso aunque baje alguna repetición', () => {
    const conMasPeso = getTotalSetsStrengthScore([{ weight: 50, reps: 8 }]);
    const original = getTotalSetsStrengthScore([{ weight: 45, reps: 10 }]);
    expect(conMasPeso).toBeGreaterThan(original);
  });

  it('añadir lastre a una serie de peso corporal SIEMPRE sube la nota', () => {
    const sinLastre = getTotalSetsStrengthScore([{ weight: 0, reps: 15 }]);
    const conPocoLastre = getTotalSetsStrengthScore([{ weight: 5, reps: 15 }]);
    expect(conPocoLastre).toBeGreaterThan(sinLastre);
  });

  it('el caso real (0·5·10 vs 0·0·0 a 15 reps) sale como mejora', () => {
    const anterior = getTotalSetsStrengthScore([
      { weight: 0, reps: 15 },
      { weight: 0, reps: 15 },
      { weight: 0, reps: 15 },
    ]);
    const hoy = getTotalSetsStrengthScore([
      { weight: 0, reps: 15 },
      { weight: 5, reps: 15 },
      { weight: 10, reps: 15 },
    ]);
    const result = buildImprovementFromStrengthScores(hoy, anterior);
    expect(result?.isImproved).toBe(true);
  });
});

describe('serie extra: no puntúa en la mejora', () => {
  const plan: ParsedSet[] = [
    { weight: 60, reps: 8 },
    { weight: 60, reps: 8 },
    { weight: 60, reps: 8 },
  ];

  it('una serie extra no suma a la puntuación del ejercicio', () => {
    expect(
      getTotalSetsStrengthScore([
        ...plan,
        { weight: 55, reps: 10, extra: true },
      ])
    ).toBe(getTotalSetsStrengthScore(plan));
  });

  it('la misma sesión con una serie de más no sale como mejora', () => {
    const log = (sets: ParsedSet[]): WorkoutLog => ({
      id: `l${sets.length}`,
      routineId: 'r1',
      dayId: 'd1',
      date: '2026-10-16',
      createdAt: 1,
      updatedAt: 1,
      exercises: [
        {
          id: `el${sets.length}`,
          exerciseId: 'e1',
          exerciseName: 'Press banca',
          order: 1,
          rawInput: '',
          parsedSets: sets,
          timestamp: 1,
        },
      ],
    });
    const result = buildWorkoutImprovement(
      log([...plan, { weight: 70, reps: 6, extra: true }]),
      log(plan)
    );
    expect(result?.percent).toBe(0);
  });
});

describe('buildImprovementFromStrengthScores', () => {
  it('asigna el valor de primera vez cuando no había base', () => {
    expect(buildImprovementFromStrengthScores(100, 0)).toEqual({
      isImproved: true,
      percent: FIRST_TIME_IMPROVEMENT_PERCENT,
    });
  });

  it('devuelve null si ambos son 0', () => {
    expect(buildImprovementFromStrengthScores(0, 0)).toBeNull();
  });

  it('detecta mejora', () => {
    const result = buildImprovementFromStrengthScores(110, 100);
    expect(result?.isImproved).toBe(true);
    expect(result?.percent).toBeCloseTo(10, 5);
  });

  it('detecta regresión', () => {
    const result = buildImprovementFromStrengthScores(90, 100);
    expect(result?.isImproved).toBe(false);
    expect(result?.percent).toBeCloseTo(10, 5);
  });
});

describe('buildWorkoutImprovement', () => {
  const set = (weight: number) => ({ weight, reps: 10 }) as ParsedSet;

  const makeLog = (
    id: string,
    exercises: { exerciseId: string; sets: ParsedSet[] }[]
  ): WorkoutLog =>
    ({
      id,
      routineId: 'r1',
      dayId: 'd1',
      date: '2026-08-21',
      createdAt: 1,
      updatedAt: 1,
      exercises: exercises.map((exercise, index) => ({
        id: `${id}-${index}`,
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.exerciseId,
        order: index + 1,
        rawInput: '',
        parsedSets: exercise.sets,
        timestamp: 1,
      })),
    }) as WorkoutLog;

  it('un ejercicio que hoy no se hizo no cuenta como −100%', () => {
    const previous = makeLog('p', [
      { exerciseId: 'press', sets: [set(100)] },
      { exerciseId: 'remo', sets: [set(100)] },
    ]);
    // Hoy el remo se dejó a cero series: no debe hundir el porcentaje.
    const current = makeLog('c', [
      { exerciseId: 'press', sets: [set(110)] },
      { exerciseId: 'remo', sets: [] },
    ]);

    const improvement = buildWorkoutImprovement(current, previous);
    expect(improvement?.isImproved).toBe(true);
    expect(improvement?.percent).toBeCloseTo(9.090909, 5);
  });

  it('un ejercicio nuevo tampoco infla el porcentaje', () => {
    const previous = makeLog('p', [{ exerciseId: 'press', sets: [set(100)] }]);
    const current = makeLog('c', [
      { exerciseId: 'press', sets: [set(110)] },
      { exerciseId: 'peso muerto', sets: [set(200)] },
    ]);

    expect(buildWorkoutImprovement(current, previous)?.percent).toBeCloseTo(
      9.090909,
      5
    );
  });

  it('sin ejercicios en común no hay porcentaje', () => {
    const previous = makeLog('p', [{ exerciseId: 'press', sets: [set(100)] }]);
    const current = makeLog('c', [
      { exerciseId: 'sentadilla', sets: [set(100)] },
    ]);

    expect(buildWorkoutImprovement(current, previous)).toBeNull();
    expect(buildWorkoutImprovement(current, null)).toBeNull();
  });
});

describe('ponderación por series', () => {
  type Sets = [number, number][];
  const makeLog = (
    id: string,
    exercises: { name: string; catalogId?: string; sets: Sets }[]
  ): WorkoutLog => ({
    id,
    routineId: 'r1',
    dayId: 'd1',
    date: '2026-12-24',
    createdAt: 1000,
    updatedAt: 1000,
    exercises: exercises.map(({ name, catalogId, sets }, index) => ({
      id: `${id}-${index}`,
      exerciseId: name,
      exerciseName: name,
      catalogId,
      order: index,
      rawInput: '',
      parsedSets: sets.map(([weight, reps]) => ({ weight, reps })),
      timestamp: 1000,
    })),
  });

  // Caso real (24-12-2026): seis ejercicios suben y solo el press baja, pero
  // al sumar kilos el press valía un 36 % y el día salía en +0,9 %.
  const previous = makeLog('p', [
    {
      name: 'Press inclinado',
      sets: [
        [75, 10],
        [75, 9],
        [75, 8],
      ],
    },
    {
      name: 'Dominada',
      catalogId: '0652',
      sets: [
        [6, 7],
        [6, 6],
        [6, 5],
      ],
    },
    {
      name: 'Press hombro',
      sets: [
        [45, 10],
        [50, 10],
      ],
    },
    {
      name: 'Remo',
      sets: [
        [50, 12],
        [55, 10],
      ],
    },
    {
      name: 'Apertura inversa',
      sets: [
        [17.5, 15],
        [17.5, 13],
      ],
    },
    {
      name: 'Curl bayesian',
      sets: [
        [13.5, 12],
        [15, 11],
      ],
    },
    {
      name: 'Fondos',
      catalogId: '1755',
      sets: [
        [12, 12],
        [12, 10],
      ],
    },
  ]);
  const current = makeLog('c', [
    {
      name: 'Press inclinado',
      sets: [
        [75, 10],
        [75, 7],
        [75, 6],
      ],
    },
    {
      name: 'Dominada',
      catalogId: '0652',
      sets: [
        [6, 8],
        [6, 7],
        [6, 5],
      ],
    },
    {
      name: 'Press hombro',
      sets: [
        [50, 10],
        [52.5, 10],
      ],
    },
    {
      name: 'Remo',
      sets: [
        [50, 12],
        [55, 12],
      ],
    },
    {
      name: 'Apertura inversa',
      sets: [
        [17.5, 15],
        [17.5, 14],
      ],
    },
    {
      name: 'Curl bayesian',
      sets: [
        [15, 12],
        [15, 11],
      ],
    },
    {
      name: 'Fondos',
      catalogId: '1755',
      sets: [
        [12, 12],
        [12, 12],
      ],
    },
  ]);

  it('el caso real sale en +1,7 %, con y sin peso corporal', () => {
    expect(buildWorkoutImprovement(current, previous)?.percent).toBeCloseTo(
      1.68,
      1
    );
    expect(buildWorkoutImprovement(current, previous, 75)?.percent).toBeCloseTo(
      1.68,
      1
    );
  });

  it('los kilos no dan más peso: solo las series', () => {
    const before = makeLog('a', [
      {
        name: 'Prensa',
        sets: [
          [200, 10],
          [200, 10],
        ],
      },
      {
        name: 'Curl',
        sets: [
          [10, 10],
          [10, 10],
        ],
      },
    ]);
    const swap = (prensa: number, curl: number) =>
      buildWorkoutImprovement(
        makeLog('b', [
          {
            name: 'Prensa',
            sets: [
              [200, prensa],
              [200, prensa],
            ],
          },
          {
            name: 'Curl',
            sets: [
              [10, curl],
              [10, curl],
            ],
          },
        ]),
        before
      )?.percent;
    // La misma mejora en reps cuenta igual venga de quien venga.
    expect(swap(12, 10)).toBeCloseTo(swap(10, 12)!, 8);
  });

  it('más series dan más peso, y saltarse una no se lo quita', () => {
    const before = makeLog('a', [
      {
        name: 'Press',
        sets: [
          [60, 10],
          [60, 10],
          [60, 10],
        ],
      },
      { name: 'Curl', sets: [[10, 10]] },
    ]);
    const after = makeLog('b', [
      {
        name: 'Press',
        sets: [
          [60, 10],
          [60, 10],
          [-1, -1],
        ],
      },
      { name: 'Curl', sets: [[10, 10]] },
    ]);
    // Press −33,3 % con peso 3 de 4 → −25 %.
    const result = buildWorkoutImprovement(after, before);
    expect(result?.isImproved).toBe(false);
    expect(result?.percent).toBeCloseTo(25, 5);
  });

  it('repetir la sesión es 0 % exacto, no una mejora', () => {
    expect(buildWorkoutImprovement(previous, previous, 73.4)).toEqual({
      isImproved: false,
      percent: 0,
    });
  });
});

describe('exerciseLoad (peso corporal)', () => {
  const pullUp = { name: 'Dominada', catalogId: '0652' };

  it('dominadas y fondos usan el peso corporal; las flexiones, una parte', () => {
    expect(exerciseLoad([pullUp], 75, 0)).toBe(75);
    expect(exerciseLoad([{ name: 'x', catalogId: '1755' }], 75, 0)).toBe(75);
    expect(exerciseLoad([{ name: 'x', catalogId: '0662' }], 80, 0)).toBeCloseTo(
      52,
      5
    );
  });

  it('sin peso anotado, o en los demás, la carga virtual', () => {
    expect(exerciseLoad([pullUp], [], 0)).toBe(BODYWEIGHT_VIRTUAL_LOAD);
    expect(exerciseLoad([pullUp], undefined, 0)).toBe(BODYWEIGHT_VIRTUAL_LOAD);
    expect(exerciseLoad([{ name: 'Press banca' }], 75, 0)).toBe(
      BODYWEIGHT_VIRTUAL_LOAD
    );
  });

  it('usa el peso que se tenía en la fecha de la sesión', () => {
    const history = [
      { weight: 70, appliesFrom: 0, setAt: 0 },
      { weight: 75, appliesFrom: 1000, setAt: 1000 },
    ];
    expect(exerciseLoad([pullUp], history, 500)).toBe(70);
    expect(exerciseLoad([pullUp], history, 2000)).toBe(75);
  });

  it('sin catálogo se reconoce por el nombre, salvo asistidos y máquinas', () => {
    const load = (name: string) => exerciseLoad([{ name }], 100, 0);
    expect(load('Dominadas lastradas')).toBe(100);
    expect(load('Fondos en paralelas')).toBe(100);
    expect(load('Pull-ups')).toBe(100);
    expect(load('Flexiones')).toBe(65);
    expect(load('Fondos en banco')).toBe(65);
    expect(load('Dominadas asistidas')).toBe(BODYWEIGHT_VIRTUAL_LOAD);
    expect(load('Fondos en máquina')).toBe(BODYWEIGHT_VIRTUAL_LOAD);
    expect(load('Flexión lateral con mancuerna')).toBe(BODYWEIGHT_VIRTUAL_LOAD);
  });

  it('basta con que un lado lleve el ejercicio del catálogo', () => {
    expect(exerciseLoad([{ name: 'Barra fija' }, pullUp], 75, 0)).toBe(75);
  });

  it('subir lastre se mide sobre el cuerpo: 6 → 8,5 kg es un +3 %', () => {
    const load = exerciseLoad([pullUp], 75, 0);
    const result = buildImprovementFromStrengthScores(
      getSetPerformanceScore({ weight: 8.5, reps: 7 }, load),
      getSetPerformanceScore({ weight: 6, reps: 7 }, load)
    );
    expect(result?.percent).toBeCloseTo(3.09, 1);
  });

  it('la tabla solo tiene ejercicios del catálogo, y el principal de cada uno', () => {
    Object.keys(BODYWEIGHT_SHARE).forEach((id) => {
      expect(getCatalogExercise(id)).toBeDefined();
      expect(canonicalCatalogId(id)).toBe(id);
    });
  });
});

describe('workoutDurationMinutes', () => {
  const start = 1_700_000_000_000;
  const logWith = (stamps: number[]): WorkoutLog => ({
    id: 'l1',
    routineId: 'r1',
    dayId: 'd1',
    date: '2026-10-09',
    createdAt: start,
    updatedAt: start,
    exercises: stamps.map((timestamp, i) => ({
      id: `e${i}`,
      exerciseId: `x${i}`,
      exerciseName: `Ej ${i}`,
      order: i,
      rawInput: '60x8',
      parsedSets: [{ weight: 60, reps: 8 }],
      timestamp,
    })),
  });

  it('del inicio de la sesión a la última serie', () => {
    expect(
      workoutDurationMinutes(logWith([start + 20 * 60000, start + 55 * 60000]))
    ).toBe(55);
  });

  it('cambiar el entreno de día conserva la duración', () => {
    const log = logWith([start + 20 * 60000, start + 55 * 60000]);
    const day = -24 * 3600 * 1000;
    const moved: WorkoutLog = {
      ...log,
      createdAt: start + day,
      exercises: shiftExerciseTimestamps(log.exercises, day),
    };
    expect(workoutDurationMinutes(moved)).toBe(55);
    // Sin mover las horas de los ejercicios el hueco la dejaría en 0.
    expect(workoutDurationMinutes({ ...log, createdAt: start + day })).toBe(0);
  });

  it('0 si todo se apuntó de golpe al empezar', () => {
    expect(workoutDurationMinutes(logWith([start, start]))).toBe(0);
  });

  it('0 si sale una duración que no es de un entreno seguido', () => {
    expect(
      workoutDurationMinutes(logWith([start + 3 * 24 * 3600 * 1000]))
    ).toBe(0);
  });

  it('en vivo (registro) mide igual, ignorando ejercicios sin hora', () => {
    expect(
      sessionDurationMinutes(start, [
        undefined,
        start + 72 * 60000,
        start + 40 * 60000,
      ])
    ).toBe(72);
    expect(sessionDurationMinutes(undefined, [start + 60000])).toBe(0);
  });

  it('un ejercicio apuntado horas después no tira la duración', () => {
    // Caso real: sesión de 10:09 a 11:59 y el último ejercicio metido a las
    // 19:15. Antes daba 9 h → por encima del tope → no se enseñaba nada.
    const min = (m: number) => start + m * 60000;
    expect(
      sessionDurationMinutes(start, [
        min(17),
        min(31),
        min(49),
        min(58),
        min(73),
        min(85),
        min(110),
        min(546),
      ])
    ).toBe(110);
  });
});

describe('formatWorkoutDuration', () => {
  it('en minutos por debajo de la hora', () => {
    expect(formatWorkoutDuration(52)).toEqual({ value: '52', unit: 'min' });
    expect(formatWorkoutDuration(59.6)).toEqual({ value: '1:00', unit: 'h' });
  });

  it('en horas a partir de 60 min, con los minutos a dos cifras', () => {
    expect(formatWorkoutDuration(60)).toEqual({ value: '1:00', unit: 'h' });
    expect(formatWorkoutDuration(85)).toEqual({ value: '1:25', unit: 'h' });
    expect(formatWorkoutDuration(125)).toEqual({ value: '2:05', unit: 'h' });
  });
});

describe('isBodyweightExercise', () => {
  it('dominadas y fondos levantan el cuerpo; lo asistido y el press, no', () => {
    expect(isBodyweightExercise({ name: 'Dominadas' })).toBe(true);
    expect(isBodyweightExercise({ name: 'Fondos en paralelas' })).toBe(true);
    expect(isBodyweightExercise({ name: 'Dominadas asistidas' })).toBe(false);
    expect(isBodyweightExercise({ name: 'Press banca' })).toBe(false);
  });
});
