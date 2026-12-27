import {
  buildExerciseSessions,
  doubleProgressionSuggestion,
  ExerciseSummary,
  exerciseKeysWithEvolution,
  getExerciseRecords,
  getRecordSetIndexes,
  listExercises,
  sortExercises,
  suggestNextSet,
  targetRepRange,
  weightStepFromHistory,
} from '../exerciseProgress';
import { exerciseKeyOf } from '../exerciseIdentity';

// Clave de un ejercicio propio (sin catálogo): su nombre normalizado.
const exerciseKey = (name: string) => exerciseKeyOf({ name });
import { ParsedSet, WorkoutLog } from '../../types';

interface ExerciseSeed {
  name: string;
  sets: ParsedSet[];
  id?: string;
}

function makeLog(
  id: string,
  daysFromBase: number,
  exercises: ExerciseSeed[]
): WorkoutLog {
  const createdAt = 1_700_000_000_000 + daysFromBase * 24 * 3600 * 1000;
  return {
    id,
    routineId: 'r1',
    dayId: 'd1',
    date: new Date(createdAt).toISOString().slice(0, 10),
    exercises: exercises.map((exercise, index) => ({
      id: `${id}-e${index}`,
      exerciseId: exercise.id ?? `${id}-x${index}`,
      exerciseName: exercise.name,
      order: index,
      rawInput: '',
      parsedSets: exercise.sets,
      timestamp: createdAt,
    })),
    createdAt,
    updatedAt: createdAt,
  };
}

describe('exerciseKey', () => {
  it('agrupa el mismo ejercicio escrito distinto', () => {
    expect(exerciseKey('  Press   Banca ')).toBe('name:press banca');
    expect(exerciseKey('press banca')).toBe(exerciseKey('Press Banca'));
  });
});

describe('buildExerciseSessions', () => {
  it('ordena de la sesión más antigua a la más reciente', () => {
    const logs = [
      makeLog('l2', 7, [
        { name: 'Press banca', sets: [{ weight: 62, reps: 8 }] },
      ]),
      makeLog('l1', 0, [
        { name: 'Press banca', sets: [{ weight: 60, reps: 8 }] },
      ]),
    ];

    const sessions = buildExerciseSessions(logs, exerciseKey('press banca'));

    expect(sessions.map((s) => s.logId)).toEqual(['l1', 'l2']);
  });

  it('calcula las métricas de la sesión a partir de sus series', () => {
    const logs = [
      makeLog('l1', 0, [
        {
          name: 'Press banca',
          sets: [
            { weight: 60, reps: 8 },
            { weight: 70, reps: 5 },
          ],
        },
      ]),
    ];

    const [session] = buildExerciseSessions(logs, exerciseKey('press banca'));

    // Epley: 70 × (1 + 5/30) = 81,67 gana a 60 × (1 + 8/30) = 76.
    expect(session.bestOneRepMax).toBeCloseTo(81.67, 1);
    expect(session.maxWeight).toBe(70);
    expect(session.bestSetReps).toBe(8);
    expect(session.volume).toBe(60 * 8 + 70 * 5);
    expect(session.totalReps).toBe(13);
  });

  it('cruza el historial entre rutinas distintas (mismo nombre, otro id)', () => {
    const logs = [
      makeLog('l1', 0, [
        {
          name: 'Press banca',
          sets: [{ weight: 60, reps: 8 }],
          id: 'rutina-a',
        },
      ]),
      makeLog('l2', 30, [
        {
          name: 'Press banca',
          sets: [{ weight: 70, reps: 8 }],
          id: 'rutina-b',
        },
      ]),
    ];

    expect(
      buildExerciseSessions(logs, exerciseKey('press banca'))
    ).toHaveLength(2);
  });

  it('junta en una sesión el ejercicio repetido dentro del mismo log', () => {
    const logs = [
      makeLog('l1', 0, [
        { name: 'Press banca', sets: [{ weight: 60, reps: 8 }], id: 'x1' },
        { name: 'Press banca', sets: [{ weight: 65, reps: 6 }], id: 'x2' },
      ]),
    ];

    const sessions = buildExerciseSessions(logs, exerciseKey('press banca'));

    expect(sessions).toHaveLength(1);
    expect(sessions[0].sets).toHaveLength(2);
    expect(sessions[0].maxWeight).toBe(65);
  });

  it('ignora las sesiones sin series válidas del ejercicio', () => {
    const logs = [
      makeLog('l1', 0, [{ name: 'Press banca', sets: [] }]),
      makeLog('l2', 1, [
        { name: 'Press banca', sets: [{ weight: 60, reps: 0 }] },
      ]),
      makeLog('l3', 2, [
        { name: 'Sentadilla', sets: [{ weight: 80, reps: 5 }] },
      ]),
    ];

    expect(buildExerciseSessions(logs, exerciseKey('press banca'))).toEqual([]);
  });
});

describe('listExercises', () => {
  it('lista del entrenado más recientemente al más antiguo', () => {
    const logs = [
      makeLog('l1', 0, [
        { name: 'Sentadilla', sets: [{ weight: 80, reps: 5 }] },
      ]),
      makeLog('l2', 5, [
        { name: 'Press banca', sets: [{ weight: 60, reps: 8 }] },
      ]),
    ];

    expect(listExercises(logs).map((e) => e.name)).toEqual([
      'Press banca',
      'Sentadilla',
    ]);
  });

  it('cuenta sesiones y acumula los mejores registros por nombre', () => {
    const logs = [
      makeLog('l1', 0, [
        { name: 'Press banca', sets: [{ weight: 60, reps: 8 }] },
      ]),
      makeLog('l2', 7, [
        { name: 'press BANCA', sets: [{ weight: 70, reps: 5 }] },
      ]),
    ];

    const [exercise] = listExercises(logs);

    expect(exercise.key).toBe(exerciseKey('press banca'));
    // El nombre mostrado es el de la última vez que se escribió.
    expect(exercise.name).toBe('press BANCA');
    expect(exercise.sessionCount).toBe(2);
    expect(exercise.maxWeight).toBe(70);
    expect(exercise.bestOneRepMax).toBeCloseTo(81.67, 1);
  });

  it('el ejercicio repetido en un mismo log cuenta como una sesión', () => {
    const logs = [
      makeLog('l1', 0, [
        { name: 'Press banca', sets: [{ weight: 60, reps: 8 }], id: 'x1' },
        { name: 'Press banca', sets: [{ weight: 65, reps: 6 }], id: 'x2' },
      ]),
    ];

    expect(listExercises(logs)[0].sessionCount).toBe(1);
  });

  it('deja fuera los ejercicios sin ninguna serie registrada', () => {
    const logs = [
      makeLog('l1', 0, [
        { name: 'Press banca', sets: [{ weight: 60, reps: 8 }] },
        { name: 'Aperturas', sets: [] },
      ]),
    ];

    expect(listExercises(logs).map((e) => e.name)).toEqual(['Press banca']);
  });
});

describe('exerciseKeysWithEvolution', () => {
  it('solo los ejercicios con series fuera de la descarga', () => {
    const deload = {
      ...makeLog('l2', 3, [{ name: 'Remo', sets: [{ weight: 50, reps: 10 }] }]),
      isDeload: true,
    };
    const logs = [
      makeLog('l1', 0, [
        { name: 'Press banca', sets: [{ weight: 60, reps: 8 }] },
        { name: 'Aperturas', sets: [] },
      ]),
      deload,
    ];

    expect([...exerciseKeysWithEvolution(logs)]).toEqual([
      exerciseKey('press banca'),
    ]);
  });
});

describe('sortExercises', () => {
  const make = (
    name: string,
    sessionCount: number,
    lastTimestamp: number,
    bestOneRepMax: number
  ): ExerciseSummary => ({
    key: exerciseKey(name),
    name,
    sessionCount,
    lastTimestamp,
    lastDate: new Date(lastTimestamp).toISOString().slice(0, 10),
    bestOneRepMax,
    bestSetReps: 10,
    maxWeight: bestOneRepMax,
  });

  const banca = make('Press banca', 5, 300, 90);
  const sentadilla = make('Sentadilla', 9, 100, 120);
  const curl = make('Curl bíceps', 5, 200, 40);
  const exercises = [banca, sentadilla, curl];

  it('ordena por más reciente', () => {
    expect(sortExercises(exercises, 'recent').map((e) => e.name)).toEqual([
      'Press banca',
      'Curl bíceps',
      'Sentadilla',
    ]);
  });

  it('ordena por nombre con acentos en su sitio', () => {
    expect(sortExercises(exercises, 'name').map((e) => e.name)).toEqual([
      'Curl bíceps',
      'Press banca',
      'Sentadilla',
    ]);
  });

  it('ordena por número de sesiones y desempata por el más reciente', () => {
    expect(sortExercises(exercises, 'sessions').map((e) => e.name)).toEqual([
      'Sentadilla',
      'Press banca',
      'Curl bíceps',
    ]);
  });

  it('ordena por mejor 1RM', () => {
    expect(sortExercises(exercises, 'best').map((e) => e.name)).toEqual([
      'Sentadilla',
      'Press banca',
      'Curl bíceps',
    ]);
  });

  it('no toca la lista original', () => {
    sortExercises(exercises, 'name');

    expect(exercises.map((e) => e.name)).toEqual([
      'Press banca',
      'Sentadilla',
      'Curl bíceps',
    ]);
  });
});

describe('getExerciseRecords', () => {
  const logs = [
    makeLog('l1', 0, [
      {
        name: 'Press banca',
        sets: [
          { weight: 60, reps: 8 },
          { weight: 60, reps: 8 },
        ],
      },
    ]),
    makeLog('l2', 7, [
      {
        name: 'Press banca',
        sets: [
          { weight: 80, reps: 3 },
          { weight: 50, reps: 15 },
        ],
      },
    ]),
  ];

  it('saca cada récord con la fecha en la que se logró', () => {
    const sessions = buildExerciseSessions(logs, exerciseKey('press banca'));
    const records = getExerciseRecords(sessions);

    // 80 × (1 + 3/30) = 88 es el mejor 1RM estimado.
    expect(records.oneRepMax).toMatchObject({ weight: 80, reps: 3 });
    expect(records.oneRepMax?.value).toBeCloseTo(88, 5);
    expect(records.oneRepMax?.date).toBe(sessions[1].date);
    expect(records.maxWeight).toMatchObject({ value: 80, reps: 3 });
    expect(records.maxReps).toMatchObject({ value: 15, weight: 50 });
    // Volumen por sesión: 960 en la primera, 990 en la segunda.
    expect(records.bestVolume).toMatchObject({ value: 990 });
  });

  it('ante un empate se queda con la primera vez que se consiguió', () => {
    const repeated = [
      makeLog('l1', 0, [
        { name: 'Press banca', sets: [{ weight: 60, reps: 8 }] },
      ]),
      makeLog('l2', 7, [
        { name: 'Press banca', sets: [{ weight: 60, reps: 8 }] },
      ]),
    ];
    const sessions = buildExerciseSessions(
      repeated,
      exerciseKey('press banca')
    );

    expect(getExerciseRecords(sessions).maxWeight?.date).toBe(sessions[0].date);
  });

  it('un ejercicio sin carga externa no tiene récord de peso', () => {
    const bodyweight = [
      makeLog('l1', 0, [
        { name: 'Dominadas', sets: [{ weight: 0, reps: 10 }] },
      ]),
    ];
    const records = getExerciseRecords(
      buildExerciseSessions(bodyweight, exerciseKey('dominadas'))
    );

    expect(records.maxWeight).toBeNull();
    expect(records.oneRepMax).toBeNull();
    expect(records.maxReps).toMatchObject({ value: 10 });
  });

  it('sin sesiones no hay récords', () => {
    expect(getExerciseRecords([])).toEqual({
      oneRepMax: null,
      maxWeight: null,
      maxReps: null,
      bestVolume: null,
    });
  });
});

describe('getRecordSetIndexes', () => {
  const previous = [
    { weight: 80, reps: 8 },
    { weight: 85, reps: 5 },
  ];

  it('marca la serie con más peso que nunca', () => {
    expect([
      ...getRecordSetIndexes(previous, [{ weight: 87.5, reps: 3 }]),
    ]).toEqual([0]);
  });

  it('marca la serie con mejor 1RM estimado aunque no suba el peso', () => {
    expect([
      ...getRecordSetIndexes(previous, [{ weight: 80, reps: 12 }]),
    ]).toEqual([0]);
  });

  it('no marca series por debajo del récord', () => {
    expect(getRecordSetIndexes(previous, [{ weight: 80, reps: 8 }]).size).toBe(
      0
    );
  });

  it('repetir el peso del récord en la misma sesión no vuelve a contar', () => {
    const current = [
      { weight: 90, reps: 5 },
      { weight: 90, reps: 5 },
    ];
    expect([...getRecordSetIndexes(previous, current)]).toEqual([0]);
  });

  it('con varias series de récord solo marca la última (la mejor)', () => {
    const current = [
      { weight: 87.5, reps: 5 },
      { weight: 90, reps: 5 },
      { weight: 85, reps: 5 },
    ];
    expect([...getRecordSetIndexes(previous, current)]).toEqual([1]);
  });

  it('sin historial no hay récord, ni cuentan las series saltadas', () => {
    expect(getRecordSetIndexes([], [{ weight: 100, reps: 5 }]).size).toBe(0);
    expect(getRecordSetIndexes(previous, [{ weight: -1, reps: -1 }]).size).toBe(
      0
    );
  });
});

describe('weightStepFromHistory', () => {
  it('saca el escalón de barra del historial', () => {
    expect(weightStepFromHistory([60, 62.5, 65, 62.5])).toBe(2.5);
  });
  it('mancuernas de 2 en 2', () => {
    expect(weightStepFromHistory([20, 22, 24])).toBe(2);
  });
  it('1 kg sin historial o con un solo peso', () => {
    expect(weightStepFromHistory([])).toBe(1);
    expect(weightStepFromHistory([60, 60])).toBe(1);
  });
  it('1 kg si el escalón no es de material de gimnasio', () => {
    expect(weightStepFromHistory([60, 67])).toBe(1);
  });
  it('ignora el peso corporal (-1) y el 0', () => {
    expect(weightStepFromHistory([-1, 0, 40, 45])).toBe(5);
  });
  it('un escalón mayor se reduce al salto que lo divide', () => {
    expect(weightStepFromHistory([40, 50])).toBe(5);
    expect(weightStepFromHistory([60, 75])).toBe(5);
    expect(weightStepFromHistory([20, 27.5])).toBe(2.5);
    expect(weightStepFromHistory([10, 14])).toBe(2);
  });
  it('1 kg si ningún salto de material lo divide', () => {
    expect(weightStepFromHistory([60, 60.25])).toBe(1);
  });
});

describe('doble progresión', () => {
  const sets = (...pairs: [number, number][]) =>
    pairs.map(([weight, reps]) => ({ weight, reps }));

  it('lee el rango del objetivo', () => {
    expect(targetRepRange('8-10')).toEqual({ min: 8, max: 10 });
    expect(targetRepRange('10')).toEqual({ min: 10, max: 10 });
    expect(targetRepRange('10-12/lado')).toEqual({ min: 10, max: 12 });
    expect(targetRepRange('30-45s')).toBeNull();
    expect(targetRepRange(undefined)).toBeNull();
  });

  it('al tope en todas las series, sube el salto con el mínimo del rango', () => {
    expect(
      doubleProgressionSuggestion(
        sets([60, 10], [60, 10], [60, 10]),
        '8-10',
        3,
        2.5
      )
    ).toEqual({ weight: 62.5, reps: 8 });
  });

  it('si una serie se quedó corta, no toca', () => {
    expect(
      doubleProgressionSuggestion(
        sets([60, 10], [60, 9], [60, 10]),
        '8-10',
        3,
        2.5
      )
    ).toBeNull();
  });

  it('con menos series que el plan, o saltadas, no toca', () => {
    expect(
      doubleProgressionSuggestion(sets([60, 10], [60, 10]), '8-10', 3, 2.5)
    ).toBeNull();
    expect(
      doubleProgressionSuggestion(
        sets([60, 10], [60, 10], [-1, -1]),
        '8-10',
        3,
        2.5
      )
    ).toBeNull();
  });

  it('las extras no cuentan', () => {
    expect(
      doubleProgressionSuggestion(
        [...sets([60, 10], [60, 10]), { weight: 40, reps: 5, extra: true }],
        '8-10',
        2,
        2.5
      )
    ).toEqual({ weight: 62.5, reps: 8 });
  });

  it('sin rango, por tiempo o sin peso, nada', () => {
    expect(
      doubleProgressionSuggestion(sets([60, 10]), undefined, 1, 2.5)
    ).toBeNull();
    expect(
      doubleProgressionSuggestion(sets([0, 45]), '30-45s', 1, 2.5)
    ).toBeNull();
    expect(
      doubleProgressionSuggestion(sets([0, 12]), '10-12', 1, 2.5)
    ).toBeNull();
  });
});

describe('suggestNextSet', () => {
  const sets = (...list: [number, number][]): ParsedSet[] =>
    list.map(([weight, reps]) => ({ weight, reps }));
  const ramp = sets([50, 10], [60, 10], [65, 8]);

  it('sigue la rampa de la vez anterior', () => {
    expect(suggestNextSet(ramp, sets([50, 10]))).toEqual({
      weight: 60,
      reps: 10,
    });
    expect(suggestNextSet(ramp, sets([50, 10], [60, 9]))).toEqual({
      weight: 65,
      reps: 8,
    });
  });

  it('con más peso que entonces, repite el salto y no el peso', () => {
    expect(suggestNextSet(ramp, sets([52.5, 9]))).toEqual({
      weight: 62.5,
      reps: 9,
    });
  });

  it('también hacia abajo, sin pasar de cero ni quedarse sin reps', () => {
    expect(suggestNextSet(sets([60, 10], [40, 12]), sets([60, 10]))).toEqual({
      weight: 40,
      reps: 12,
    });
    expect(suggestNextSet(sets([20, 10], [30, 2]), sets([22, 5]))).toEqual({
      weight: 32,
      reps: 1,
    });
  });

  it('a peso fijo o sin serie que mirar, manda la última de hoy', () => {
    expect(suggestNextSet(sets([60, 10], [60, 8]), sets([60, 10]))).toBeNull();
    expect(suggestNextSet(ramp, [])).toBeNull();
    expect(suggestNextSet([], sets([50, 10]))).toBeNull();
    expect(suggestNextSet(ramp, sets([50, 10], [60, 10], [65, 8]))).toBeNull();
  });

  it('si hoy se empieza donde entonces se acabó, no sigue subiendo', () => {
    expect(suggestNextSet(ramp, sets([60, 8]))).toBeNull();
  });

  it('si tocaba subir, sigue la misma rampa un escalón más arriba', () => {
    // 60 · 65 · 70 al tope y +5: hoy 65 · 70 · 75 con el mínimo del rango.
    const topped = sets([60, 12], [65, 12], [70, 12]);
    expect(suggestNextSet(topped, sets([65, 10]), false, 5)).toEqual({
      weight: 70,
      reps: 10,
    });
    expect(suggestNextSet(topped, sets([65, 10], [70, 10]), false, 5)).toEqual({
      weight: 75,
      reps: 10,
    });
    // Sin hacer caso a la subida, la rampa de siempre.
    expect(suggestNextSet(topped, sets([60, 12]), false, 5)).toEqual({
      weight: 65,
      reps: 12,
    });
    expect(suggestNextSet(topped, sets([65, 10]))).toBeNull();
  });

  it('sin llegar al tope de reps no sube de peso, pero sí baja', () => {
    expect(suggestNextSet(ramp, sets([50, 9]), false, 0, 10)).toBeNull();
    expect(suggestNextSet(ramp, sets([50, 10]), false, 0, 10)).toEqual({
      weight: 60,
      reps: 10,
    });
    expect(
      suggestNextSet(sets([60, 10], [40, 12]), sets([60, 8]), false, 0, 12)
    ).toEqual({ weight: 40, reps: 12 });
  });

  it('las saltadas y las extras no son un escalón', () => {
    const previous: ParsedSet[] = [
      { weight: 50, reps: 10 },
      { weight: -1, reps: -1 },
      { weight: 90, reps: 3, extra: true },
      { weight: 60, reps: 10 },
    ];
    expect(suggestNextSet(previous, sets([50, 10]))).toEqual({
      weight: 60,
      reps: 10,
    });
  });

  it('en descarga el salto se rebaja como el peso', () => {
    // 50 al 75 % = 37,5; el salto de 10, 7,5.
    expect(suggestNextSet(ramp, sets([37.5, 10]), true)).toEqual({
      weight: 45,
      reps: 10,
    });
  });
});

describe('listExercises, sin peso', () => {
  it('guarda la mejor marca de reps o segundos', () => {
    const logs = [
      makeLog('a', 0, [{ name: 'Plancha', sets: [{ weight: 0, reps: 50 }] }]),
      makeLog('b', 7, [{ name: 'Plancha', sets: [{ weight: 0, reps: 45 }] }]),
    ];
    expect(listExercises(logs)[0]).toMatchObject({
      bestOneRepMax: 0,
      bestSetReps: 50,
    });
  });
});
