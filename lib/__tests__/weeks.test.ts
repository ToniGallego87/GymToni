import {
  buildWeekProgress,
  progressChartWeeks,
  computeStreak,
  getWeekImprovement,
  groupLogsIntoWeekBlocks,
  hasEnoughDaysForAchievements,
  isWeekCompleted,
  logsBeforeBlock,
  planWeekMove,
  currentWeekDayState,
  weekMoveNeedsConfirm,
  workoutsUpToBlock,
  WeekMovePlan,
} from '../weeks';
import { ParsedSet, WorkoutDay, WorkoutLog, WorkoutRoutine } from '../../types';

function makeLog(
  id: string,
  dayNumber: number,
  daysFromBase: number,
  startsNewWeek?: boolean
): WorkoutLog {
  const createdAt = 1_700_000_000_000 + daysFromBase * 24 * 3600 * 1000;
  return {
    id,
    routineId: 'r1',
    dayId: `d${dayNumber}`,
    date: new Date(createdAt).toISOString().slice(0, 10),
    exercises: [],
    createdAt,
    updatedAt: createdAt,
    ...(startsNewWeek ? { startsNewWeek: true } : {}),
  };
}

/** Log con una serie: sirve para que la semana puntúe (peso x reps). */
function makeScoredLog(
  id: string,
  dayNumber: number,
  daysFromBase: number,
  sets: ParsedSet[]
): WorkoutLog {
  const log = makeLog(id, dayNumber, daysFromBase);
  return {
    ...log,
    exercises: [
      {
        id: `${id}-ex`,
        exerciseId: `e${dayNumber}`,
        exerciseName: 'Press banca',
        order: 1,
        rawInput: '',
        parsedSets: sets,
        timestamp: log.createdAt,
      },
    ],
  };
}

function makeDays(count: number): WorkoutDay[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `d${index + 1}`,
    dayNumber: index + 1,
    name: `Día ${index + 1}`,
    emoji: 'dumbbell',
    exercises: [],
  }));
}

// El número de día se resuelve por el dayId ("d3" -> 3).
const dayNumberOf = (log: WorkoutLog) => Number(log.dayId.replace('d', ''));

describe('groupLogsIntoWeekBlocks', () => {
  it('sin decirle cómo, separa por el día del entreno, esté o no en la rutina', () => {
    // Un día borrado o archivado cierra semana igual: con un número de día por
    // pantalla, Inicio y el Calendario numeraban las semanas distinto.
    const archived = (id: string, days: number) => ({
      ...makeLog(id, 1, days),
      dayId: 'dia-que-ya-no-existe',
    });
    const blocks = groupLogsIntoWeekBlocks([
      makeLog('a', 1, 0),
      archived('b', 1),
      makeLog('c', 1, 7),
      archived('d', 8),
    ]);
    expect(blocks[1].map((l) => l.id)).toEqual(['a', 'b']);
    expect(blocks[2].map((l) => l.id)).toEqual(['c', 'd']);
  });

  it('cierra bloque al repetir un día ya entrenado', () => {
    const logs = [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
      makeLog('c', 1, 7), // repite día 1 -> nueva semana
    ];
    const blocks = groupLogsIntoWeekBlocks(logs, dayNumberOf);
    expect(Object.keys(blocks)).toEqual(['1', '2']);
    expect(blocks[1].map((l) => l.id)).toEqual(['a', 'b']);
    expect(blocks[2].map((l) => l.id)).toEqual(['c']);
  });

  it('startsNewWeek fuerza una nueva semana aunque el día no se repita', () => {
    const logs = [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
      makeLog('c', 3, 2, true), // fuerza nueva semana con un día nuevo
      makeLog('d', 4, 3),
    ];
    const blocks = groupLogsIntoWeekBlocks(logs, dayNumberOf);
    expect(Object.keys(blocks)).toEqual(['1', '2']);
    expect(blocks[1].map((l) => l.id)).toEqual(['a', 'b']);
    expect(blocks[2].map((l) => l.id)).toEqual(['c', 'd']);
  });

  it('startsNewWeek en el primer log no crea un bloque vacío', () => {
    const logs = [makeLog('a', 1, 0, true), makeLog('b', 2, 1)];
    const blocks = groupLogsIntoWeekBlocks(logs, dayNumberOf);
    expect(Object.keys(blocks)).toEqual(['1']);
    expect(blocks[1].map((l) => l.id)).toEqual(['a', 'b']);
  });

  it('agrupa igual usando el dayId como clave del día', () => {
    const logs = [makeLog('a', 1, 0), makeLog('b', 2, 1), makeLog('c', 1, 7)];
    const blocks = groupLogsIntoWeekBlocks(logs, (log) => log.dayId);
    expect(blocks[1].map((l) => l.id)).toEqual(['a', 'b']);
    expect(blocks[2].map((l) => l.id)).toEqual(['c']);
  });
});

describe('isWeekCompleted', () => {
  const days = makeDays(2);

  it('está completa con todos los días de la rutina entrenados', () => {
    expect(
      isWeekCompleted([makeLog('a', 1, 0), makeLog('b', 2, 1)], days)
    ).toBe(true);
  });

  it('no está completa si falta algún día', () => {
    expect(isWeekCompleted([makeLog('a', 1, 0)], days)).toBe(false);
  });

  it('sin días o sin logs no está completa', () => {
    expect(isWeekCompleted([], days)).toBe(false);
    expect(isWeekCompleted([makeLog('a', 1, 0)], [])).toBe(false);
  });
});

describe('hasEnoughDaysForAchievements', () => {
  it('pide al menos la mitad de los días de la rutina', () => {
    const four = makeDays(4);
    expect(hasEnoughDaysForAchievements([makeLog('a', 1, 0)], four)).toBe(
      false
    );
    expect(
      hasEnoughDaysForAchievements(
        [makeLog('a', 1, 0), makeLog('b', 2, 1)],
        four
      )
    ).toBe(true);
  });

  it('con días impares redondea hacia arriba (3 de 5)', () => {
    const five = makeDays(5);
    expect(
      hasEnoughDaysForAchievements(
        [makeLog('a', 1, 0), makeLog('b', 2, 1)],
        five
      )
    ).toBe(false);
    expect(
      hasEnoughDaysForAchievements(
        [makeLog('a', 1, 0), makeLog('b', 2, 1), makeLog('c', 3, 2)],
        five
      )
    ).toBe(true);
  });

  it('un día repetido cuenta una vez y sin rutina no hay hitos', () => {
    expect(
      hasEnoughDaysForAchievements(
        [makeLog('a', 1, 0), makeLog('b', 1, 1)],
        makeDays(4)
      )
    ).toBe(false);
    expect(hasEnoughDaysForAchievements([makeLog('a', 1, 0)], [])).toBe(false);
  });
});

describe('computeStreak', () => {
  const days = makeDays(2);

  it('cuenta las semanas completas consecutivas y sus días', () => {
    const logs = [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
      makeLog('c', 1, 7),
      makeLog('d', 2, 8),
    ];
    const blocks = groupLogsIntoWeekBlocks(logs, dayNumberOf);

    expect(computeStreak(blocks, days)).toEqual({
      weeks: 2,
      days: 4,
      isPerfect: true,
    });
  });

  it('la semana en curso (incompleta) no rompe la racha ni suma', () => {
    const logs = [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
      makeLog('c', 1, 7), // semana 2 en curso: solo un día
    ];
    const blocks = groupLogsIntoWeekBlocks(logs, dayNumberOf);

    expect(computeStreak(blocks, days)).toMatchObject({ weeks: 1, days: 2 });
  });

  it('una semana pasada incompleta corta la racha y deja de ser perfecta', () => {
    const logs = [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
      makeLog('c', 1, 7), // semana 2: incompleta y ya cerrada
      makeLog('d', 1, 14),
      makeLog('e', 2, 15),
    ];
    const blocks = groupLogsIntoWeekBlocks(logs, dayNumberOf);

    expect(computeStreak(blocks, days)).toEqual({
      weeks: 1,
      days: 2,
      isPerfect: false,
    });
  });

  it('se puede reconstruir la racha tal como estaba en una semana pasada', () => {
    const logs = [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
      makeLog('c', 1, 7),
      makeLog('d', 2, 8),
    ];
    const blocks = groupLogsIntoWeekBlocks(logs, dayNumberOf);

    expect(computeStreak(blocks, days, 1)).toEqual({
      weeks: 1,
      days: 2,
      isPerfect: true,
    });
  });
});

describe('logsBeforeBlock / workoutsUpToBlock', () => {
  const blocks = groupLogsIntoWeekBlocks(
    [makeLog('a', 1, 0), makeLog('b', 2, 1), makeLog('c', 1, 7)],
    dayNumberOf
  );

  it('logsBeforeBlock devuelve solo el histórico previo', () => {
    expect(logsBeforeBlock(blocks, 2).map((l) => l.id)).toEqual(['a', 'b']);
    expect(logsBeforeBlock(blocks, 1)).toEqual([]);
  });

  it('workoutsUpToBlock cuenta los días distintos acumulados', () => {
    expect(workoutsUpToBlock(blocks, 1)).toBe(2);
    expect(workoutsUpToBlock(blocks, 2)).toBe(3);
  });
});

describe('getWeekImprovement', () => {
  const days = makeDays(1);

  it('compara solo los días entrenados esta semana', () => {
    const current = [makeScoredLog('b', 1, 7, [{ weight: 110, reps: 10 }])];
    const previous = [makeScoredLog('a', 1, 0, [{ weight: 100, reps: 10 }])];

    const improvement = getWeekImprovement(current, previous, days);
    expect(improvement?.isImproved).toBe(true);
    // Epley sobre la carga virtual (peso + BODYWEIGHT_VIRTUAL_LOAD=10): 100→110kg
    // ×10 reps da (120·4/3)/(110·4/3) − 1 = 9,0909%, no el 10% de la fórmula
    // previa (peso a pelo). Ver progress.ts y UPDATES 0.6.3.
    expect(improvement?.percent).toBeCloseTo(9.090909, 5);
  });

  it('un día que faltó la semana pasada se compara con la última vez que se hizo', () => {
    // d2 no se entrenó la semana pasada: su referencia es la de dos semanas
    // atrás, no un cero (que disparaba el % de la semana entera).
    const prior = [
      makeScoredLog('v2', 2, 0, [{ weight: 100, reps: 10 }]),
      makeScoredLog('v1', 1, 1, [{ weight: 100, reps: 10 }]),
      makeScoredLog('p1', 1, 7, [{ weight: 100, reps: 10 }]),
    ];
    const current = [
      makeScoredLog('c1', 1, 14, [{ weight: 110, reps: 10 }]),
      makeScoredLog('c2', 2, 15, [{ weight: 110, reps: 10 }]),
    ];

    const improvement = getWeekImprovement(current, prior, makeDays(2));
    expect(improvement?.isImproved).toBe(true);
    expect(improvement?.percent).toBeCloseTo(9.090909, 5);
  });

  it('un día estrenado esta semana queda fuera de la comparación', () => {
    const prior = [makeScoredLog('p1', 1, 0, [{ weight: 100, reps: 10 }])];
    const current = [
      makeScoredLog('c1', 1, 7, [{ weight: 110, reps: 10 }]),
      // Sin sesión previa: si contara, su puntuación entera pasaría por mejora.
      makeScoredLog('c2', 2, 8, [{ weight: 200, reps: 10 }]),
    ];

    const improvement = getWeekImprovement(current, prior, makeDays(2));
    expect(improvement?.percent).toBeCloseTo(9.090909, 5);
  });

  it('la referencia salta las sesiones de descarga', () => {
    const prior = [
      makeScoredLog('p1', 1, 0, [{ weight: 100, reps: 10 }]),
      {
        ...makeScoredLog('d1', 1, 7, [{ weight: 50, reps: 10 }]),
        isDeload: true,
      },
    ];
    const current = [makeScoredLog('c1', 1, 14, [{ weight: 110, reps: 10 }])];

    const improvement = getWeekImprovement(current, prior, makeDays(1));
    expect(improvement?.percent).toBeCloseTo(9.090909, 5);
  });

  it('sin ninguna referencia previa no hay porcentaje', () => {
    const current = [makeScoredLog('c1', 1, 7, [{ weight: 110, reps: 10 }])];
    expect(getWeekImprovement(current, [], makeDays(1))).toBeNull();
  });

  it('sin días entrenados no hay nada que comparar', () => {
    expect(getWeekImprovement([], [makeLog('a', 1, 0)], days)).toBeNull();
    expect(getWeekImprovement([makeLog('a', 1, 0)], [], [])).toBeNull();
  });
});

describe('buildWeekProgress', () => {
  const days = makeDays(2);

  it('sin rutina o sin logs devuelve una serie vacía', () => {
    expect(buildWeekProgress([], undefined, days)).toEqual([]);
    expect(buildWeekProgress([], 'r1', days)).toEqual([]);
  });

  it('la primera semana es la base (0%) y las siguientes la comparan', () => {
    const logs = [
      makeScoredLog('a', 1, 0, [{ weight: 100, reps: 10 }]),
      makeScoredLog('b', 2, 1, [{ weight: 100, reps: 10 }]),
      makeScoredLog('c', 1, 7, [{ weight: 110, reps: 10 }]),
      makeScoredLog('d', 2, 8, [{ weight: 110, reps: 10 }]),
    ];

    const points = buildWeekProgress(logs, 'r1', days);
    expect(points).toHaveLength(2);
    expect(points[0]).toMatchObject({ week: 1, improvement: 0 });
    expect(points[1].week).toBe(2);
    // 9,0909% con la carga virtual de progress.ts (ver test de getWeekImprovement).
    expect(points[1].improvement).toBeCloseTo(9.1, 1);
  });

  it('cada día se compara con su propia base, aunque debutara más tarde', () => {
    // La semana 1 solo tiene el día 1: el día 2 debuta en la semana 2 y su base
    // es él mismo (0%), no un cero que dispararía el % de la semana.
    const logs = [
      makeScoredLog('a', 1, 0, [{ weight: 100, reps: 10 }]),
      makeScoredLog('c', 1, 7, [{ weight: 110, reps: 10 }]),
      makeScoredLog('d', 2, 8, [{ weight: 100, reps: 10 }]),
    ];

    const points = buildWeekProgress(logs, 'r1', days);
    expect(points).toHaveLength(2);
    expect(points[0].improvement).toBe(0);
    // (120+110)/(110+110) − 1 = 4,5454%: solo sube lo que subió el día 1.
    expect(points[1].improvement).toBeCloseTo(4.5, 1);
  });

  it('marca en curso la última semana solo si le faltan días', () => {
    const complete = [
      makeScoredLog('a', 1, 0, [{ weight: 100, reps: 10 }]),
      makeScoredLog('b', 2, 1, [{ weight: 100, reps: 10 }]),
    ];
    expect(
      buildWeekProgress(complete, 'r1', days)[0].isCurrent
    ).toBeUndefined();

    const inProgress = [complete[0]];
    expect(buildWeekProgress(inProgress, 'r1', days)[0].isCurrent).toBe(true);
  });

  it('marca las semanas a las que les faltan días', () => {
    const logs = [
      makeScoredLog('a', 1, 0, [{ weight: 100, reps: 10 }]),
      makeScoredLog('b', 2, 1, [{ weight: 100, reps: 10 }]),
      makeScoredLog('c', 1, 7, [{ weight: 110, reps: 10 }]),
      makeScoredLog('d', 2, 8, [{ weight: 110, reps: 10 }]),
      makeScoredLog('e', 1, 14, [{ weight: 120, reps: 10 }]),
    ];

    const points = buildWeekProgress(logs, 'r1', days);
    expect(points.map((point) => point.isIncomplete)).toEqual([
      false,
      false,
      true,
    ]);
  });

  it('las sesiones de solo cardio no cuentan como fuerza', () => {
    const logs: WorkoutLog[] = [
      makeScoredLog('a', 1, 0, [{ weight: 100, reps: 10 }]),
      { ...makeLog('cardio', 2, 1), cardioOnly: true },
    ];

    const points = buildWeekProgress(logs, 'r1', days);
    expect(points).toHaveLength(1);
  });

  it('con filtro por día, las semanas sin ese día no puntúan', () => {
    const logs = [
      makeScoredLog('a', 1, 0, [{ weight: 100, reps: 10 }]),
      makeScoredLog('b', 2, 1, [{ weight: 100, reps: 10 }]),
      makeScoredLog('c', 2, 7, [{ weight: 200, reps: 10 }]), // semana 2 sin el día 1
    ];

    const points = buildWeekProgress(logs, 'r1', days, 'd1');
    expect(points[1]).toMatchObject({
      week: 2,
      improvement: 0,
      isIncomplete: true,
      // Sin dato que medir: el 0% no es estancamiento, es ausencia.
      isMissing: true,
    });
  });

  it('una semana incompleta sí compara: no se marca como sin dato', () => {
    const logs = [
      makeScoredLog('a', 1, 0, [{ weight: 100, reps: 10 }]),
      makeScoredLog('b', 2, 1, [{ weight: 100, reps: 10 }]),
      // Semana 2: solo el día 1, pero ese día sí se entrenó.
      makeScoredLog('c', 1, 7, [{ weight: 110, reps: 10 }]),
    ];

    const points = buildWeekProgress(logs, 'r1', days);
    expect(points[1].isIncomplete).toBe(true);
    expect(points[1].isMissing).toBeUndefined();
    expect(points[1].improvement).toBeGreaterThan(0);
  });

  it('con filtro por día, la base es la primera semana que entrenó ese día', () => {
    // La semana 1 solo entrenó el día 1: no puede ser la referencia del día 2
    // aunque sea la primera semana de carga.
    const logs = [
      makeScoredLog('a', 1, 0, [{ weight: 100, reps: 10 }]),
      makeScoredLog('b', 1, 7, [{ weight: 100, reps: 10 }]),
      makeScoredLog('c', 2, 8, [{ weight: 100, reps: 10 }]),
      makeScoredLog('d', 1, 14, [{ weight: 100, reps: 10 }]),
      makeScoredLog('e', 2, 15, [{ weight: 110, reps: 10 }]),
    ];

    const points = buildWeekProgress(logs, 'r1', days, 'd2');
    expect(points).toHaveLength(3);
    expect(points[0].isMissing).toBe(true);
    // La semana 2 es la primera con el día 2: se compara consigo misma, 0%.
    expect(points[1].week).toBe(2);
    expect(points[1].improvement).toBeCloseTo(0, 5);
    expect(points[1].isMissing).toBeUndefined();
    expect(points[2].improvement).toBeGreaterThan(0);
  });
});

describe('planWeekMove', () => {
  const key = (log: WorkoutLog) => log.dayId;
  // Bloques resultantes tras aplicar los cambios de un plan a los logs.
  const blocksAfter = (logs: WorkoutLog[], changed: WorkoutLog[]) => {
    const merged = logs.map(
      (log) => changed.find((c) => c.id === log.id) ?? log
    );
    const grouped = groupLogsIntoWeekBlocks(merged, key);
    return Object.keys(grouped)
      .map(Number)
      .sort((a, b) => a - b)
      .map((b) => grouped[b].map((l) => l.id));
  };

  it('mueve el último día a la semana siguiente si esa no tiene ese día', () => {
    // Semana 1: d1,d2,d3 · Semana 2: d1,d2 (sin d3).
    const logs = [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
      makeLog('c', 3, 2),
      makeLog('d', 1, 3),
      makeLog('e', 2, 4),
    ];
    const plan = planWeekMove(logs, 'c', 'next', key);
    expect(plan).not.toBeNull();
    expect(plan!.createsNewWeek).toBe(false);
    expect(blocksAfter(logs, plan!.changedLogs)).toEqual([
      ['a', 'b'],
      ['c', 'd', 'e'],
    ]);
  });

  it('no mueve el último día si la semana siguiente ya tiene ese día', () => {
    const logs = [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
      makeLog('c', 3, 2),
      makeLog('d', 1, 3),
      makeLog('e', 2, 4),
      makeLog('f', 3, 5),
    ];
    expect(planWeekMove(logs, 'c', 'next', key)).toBeNull();
  });

  it('mover el último día sin semana siguiente crea una semana nueva', () => {
    const logs = [makeLog('a', 1, 0), makeLog('b', 2, 1), makeLog('c', 3, 2)];
    const plan = planWeekMove(logs, 'c', 'next', key);
    expect(plan).not.toBeNull();
    expect(plan!.createsNewWeek).toBe(true);
    expect(blocksAfter(logs, plan!.changedLogs)).toEqual([['a', 'b'], ['c']]);
  });

  it('no mueve adelante el único día de la última semana (sería un no-op)', () => {
    const logs = [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
      makeLog('c', 1, 2), // semana 2 de un solo día (repite d1)
    ];
    expect(planWeekMove(logs, 'c', 'next', key)).toBeNull();
  });

  it('mover adelante cruzando una frontera manual la reubica en el día movido', () => {
    // Semana 1: d1 · Semana 2 (forzada): d3,d1.
    const logs = [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
      makeLog('c', 3, 2, true),
      makeLog('d', 1, 3),
    ];
    const plan = planWeekMove(logs, 'b', 'next', key);
    expect(plan).not.toBeNull();
    // 'b' (último de semana 1) se lleva la frontera; 'c' deja de forzarla.
    expect(blocksAfter(logs, plan!.changedLogs)).toEqual([
      ['a'],
      ['b', 'c', 'd'],
    ]);
  });

  it('mueve el primer día a la semana anterior si esa no tiene ese día', () => {
    // Semana 1: d2,d3 · Semana 2 (forzada): d1,d2,d3.
    const logs = [
      makeLog('a', 2, 0),
      makeLog('b', 3, 1),
      makeLog('c', 1, 2, true),
      makeLog('d', 2, 3),
      makeLog('e', 3, 4),
    ];
    const plan = planWeekMove(logs, 'c', 'prev', key);
    expect(plan).not.toBeNull();
    expect(plan!.removesSourceWeek).toBe(false);
    expect(blocksAfter(logs, plan!.changedLogs)).toEqual([
      ['a', 'b', 'c'],
      ['d', 'e'],
    ]);
  });

  it('no mueve el primer día si la semana anterior ya tiene ese día', () => {
    const logs = [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
      makeLog('c', 1, 2, true),
      makeLog('d', 2, 3),
    ];
    expect(planWeekMove(logs, 'c', 'prev', key)).toBeNull();
  });

  it('el primer día de la primera semana no puede ir atrás', () => {
    const logs = [makeLog('a', 1, 0), makeLog('b', 2, 1), makeLog('c', 3, 2)];
    expect(planWeekMove(logs, 'a', 'prev', key)).toBeNull();
  });

  it('mover atrás el único día de una semana la elimina', () => {
    // Semana 1: d1,d2 · Semana 2 (forzada): un solo día d3.
    const logs = [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
      makeLog('c', 3, 2, true),
    ];
    const plan = planWeekMove(logs, 'c', 'prev', key);
    expect(plan).not.toBeNull();
    expect(plan!.removesSourceWeek).toBe(true);
    expect(blocksAfter(logs, plan!.changedLogs)).toEqual([['a', 'b', 'c']]);
  });

  it('un día intermedio no se puede mover en ninguna dirección', () => {
    const logs = [makeLog('a', 1, 0), makeLog('b', 2, 1), makeLog('c', 3, 2)];
    expect(planWeekMove(logs, 'b', 'next', key)).toBeNull();
    expect(planWeekMove(logs, 'b', 'prev', key)).toBeNull();
  });
});

describe('weekMoveNeedsConfirm', () => {
  const plan = (removesSourceWeek: boolean): WeekMovePlan => ({
    changedLogs: [],
    createsNewWeek: false,
    removesSourceWeek,
  });

  it('pide confirmar si el movimiento vacía la semana de origen', () => {
    expect(
      weekMoveNeedsConfirm({
        plan: plan(true),
        sourceBlock: 2,
        direction: 'prev',
        isBlockCompleted: () => false,
      })
    ).toBe(true);
  });

  it('pide confirmar si toca una semana ya completada (origen o destino)', () => {
    // 'next' desde el bloque 2 → destino 3, que está completado.
    expect(
      weekMoveNeedsConfirm({
        plan: plan(false),
        sourceBlock: 2,
        direction: 'next',
        isBlockCompleted: (b) => b === 3,
      })
    ).toBe(true);
    // 'prev' desde el bloque 2: el propio origen (2) está completado.
    expect(
      weekMoveNeedsConfirm({
        plan: plan(false),
        sourceBlock: 2,
        direction: 'prev',
        isBlockCompleted: (b) => b === 2,
      })
    ).toBe(true);
  });

  it('no pide confirmar en semanas incompletas que no se vacían', () => {
    expect(
      weekMoveNeedsConfirm({
        plan: plan(false),
        sourceBlock: 2,
        direction: 'next',
        isBlockCompleted: () => false,
      })
    ).toBe(false);
  });
});

describe('currentWeekDayState', () => {
  // Día de los logs de `makeLog`: la semana sigue abierta (no ha caducado).
  const BASE_DAY = new Date(1_700_000_000_000).toISOString().slice(0, 10);
  const routine = (dayCount: number): WorkoutRoutine => ({
    id: 'r1',
    name: 'Rutina',
    days: makeDays(dayCount),
    isActive: true,
    createdAt: 1_700_000_000_000,
  });

  it('sugiere el primer día que falta en la semana en curso', () => {
    const state = currentWeekDayState(
      routine(4),
      [makeLog('a', 1, 0), makeLog('b', 2, 1)],
      BASE_DAY
    );
    expect([...state.trained].sort()).toEqual(['d1', 'd2']);
    expect(state.nextDay?.id).toBe('d3');
  });

  it('salta el hueco: si se entrenó el 3 sin el 2, el que falta sigue siendo el 2', () => {
    const state = currentWeekDayState(
      routine(4),
      [makeLog('a', 1, 0), makeLog('c', 3, 1)],
      BASE_DAY
    );
    expect(state.nextDay?.id).toBe('d2');
  });

  it('con la semana completa empieza una nueva: nada entrenado y toca el día 1', () => {
    const state = currentWeekDayState(routine(2), [
      makeLog('a', 1, 0),
      makeLog('b', 2, 1),
    ]);
    expect(state.trained.size).toBe(0);
    expect(state.nextDay?.id).toBe('d1');
  });

  it('numera la semana igual que Inicio y da el log de cada día hecho', () => {
    const logs = [makeLog('a', 1, 0), makeLog('b', 2, 1), makeLog('c', 1, 3)];
    const state = currentWeekDayState(routine(4), logs, BASE_DAY);
    // 'c' repite el día 1: semana 2 en curso, con el día 1 hecho.
    expect(state.weekNumber).toBe(2);
    expect(state.logByDayId.d1?.id).toBe('c');
    // Semana completa: la que toca es la siguiente.
    const done = currentWeekDayState(
      routine(2),
      [makeLog('a', 1, 0), makeLog('b', 2, 1)],
      BASE_DAY
    );
    expect(done.weekNumber).toBe(2);
    expect(currentWeekDayState(routine(3), []).weekNumber).toBe(1);
  });

  it('sin historial toca el primer día', () => {
    const state = currentWeekDayState(routine(3), []);
    expect(state.trained.size).toBe(0);
    expect(state.nextDay?.id).toBe('d1');
  });

  it('ignora el cardio suelto y las otras rutinas', () => {
    const otherRoutine: WorkoutLog = { ...makeLog('x', 1, 0), routineId: 'r2' };
    const cardioOnly: WorkoutLog = { ...makeLog('y', 2, 1), cardioOnly: true };
    const state = currentWeekDayState(routine(3), [otherRoutine, cardioOnly]);
    expect(state.trained.size).toBe(0);
    expect(state.nextDay?.id).toBe('d1');
  });

  it('sin rutina no sugiere nada', () => {
    const state = currentWeekDayState(undefined, [makeLog('a', 1, 0)]);
    expect(state.nextDay).toBeUndefined();
  });

  it('a los 7 días del primer entreno la semana caduca y toca el día 1', () => {
    const logs = [
      makeLogOn('a', 1, '2026-10-06'),
      makeLogOn('b', 2, '2026-10-07'),
    ];
    const before = currentWeekDayState(routine(4), logs, '2026-10-12');
    expect(before.nextDay?.id).toBe('d3');
    const after = currentWeekDayState(routine(4), logs, '2026-10-13');
    expect(after.trained.size).toBe(0);
    expect(after.nextDay?.id).toBe('d1');
  });

  it('una semana abierta antes del corte caduca para un entreno de después', () => {
    const logs = [makeLogOn('a', 1, '2026-09-20')];
    const state = currentWeekDayState(routine(4), logs, '2026-10-05');
    expect(state.nextDay?.id).toBe('d1');
  });
});

/** Log con fecha concreta (para la caducidad de semanas, que va por calendario). */
function makeLogOn(id: string, dayNumber: number, date: string): WorkoutLog {
  const createdAt = new Date(`${date}T10:00:00`).getTime();
  return {
    ...makeLog(id, dayNumber, 0),
    date,
    createdAt,
    updatedAt: createdAt,
  };
}

describe('caducidad de la semana a los 7 días', () => {
  it('un entreno a 7 días o más del primero abre semana nueva', () => {
    const logs = [
      makeLogOn('a', 1, '2026-10-06'),
      makeLogOn('b', 2, '2026-10-08'),
      makeLogOn('c', 3, '2026-10-13'), // 7 días después de "a"
    ];
    const blocks = groupLogsIntoWeekBlocks(logs, dayNumberOf);
    expect(blocks[1].map((l) => l.id)).toEqual(['a', 'b']);
    expect(blocks[2].map((l) => l.id)).toEqual(['c']);
  });

  it('a 6 días sigue en la misma semana', () => {
    const logs = [
      makeLogOn('a', 1, '2026-10-06'),
      makeLogOn('b', 2, '2026-10-12'),
    ];
    const blocks = groupLogsIntoWeekBlocks(logs, dayNumberOf);
    expect(Object.keys(blocks)).toEqual(['1']);
  });

  it('no toca el histórico anterior a la fecha de corte', () => {
    const logs = [
      makeLogOn('a', 1, '2026-09-01'),
      makeLogOn('b', 2, '2026-09-20'),
    ];
    const blocks = groupLogsIntoWeekBlocks(logs, dayNumberOf);
    expect(Object.keys(blocks)).toEqual(['1']);
  });

  it('no deja mover un día a la semana anterior si ya caducó', () => {
    const logs = [
      makeLogOn('a', 1, '2026-10-06'),
      makeLogOn('b', 2, '2026-10-14'),
    ];
    expect(planWeekMove(logs, 'b', 'prev', dayNumberOf)).toBeNull();
  });

  it('no deja adelantar un día si la semana siguiente se partiría', () => {
    const logs = [
      makeLogOn('a', 1, '2026-10-06'),
      makeLogOn('b', 2, '2026-10-07'),
      makeLogOn('c', 1, '2026-10-08'),
      makeLogOn('d', 3, '2026-10-14'),
    ];
    // "b" encabezaría la semana de "c"/"d", y "d" queda a 7 días de "b".
    expect(planWeekMove(logs, 'b', 'next', dayNumberOf)).toBeNull();
  });
});

describe('margen de 3 días para terminar la semana', () => {
  // Rutina de 5 días: el 5 se hace al octavo día (7 después del primero).
  const late = [
    makeLogOn('a1', 1, '2026-12-14'),
    makeLogOn('a2', 2, '2026-12-15'),
    makeLogOn('a3', 3, '2026-12-17'),
    makeLogOn('a4', 4, '2026-12-18'),
    makeLogOn('a5', 5, '2026-12-21'),
  ];
  const routine: WorkoutRoutine = {
    id: 'r1',
    name: 'Rutina',
    days: makeDays(5),
    isActive: true,
    createdAt: 0,
  };
  const idsByBlock = (logs: WorkoutLog[]) =>
    Object.values(groupLogsIntoWeekBlocks(logs)).map((b) => b.map((l) => l.id));

  it('el día pendiente hecho al octavo día completa su semana', () => {
    expect(idsByBlock(late)).toEqual([['a1', 'a2', 'a3', 'a4', 'a5']]);
    const state = currentWeekDayState(routine, late, '2026-12-22');
    expect(state.weekNumber).toBe(2);
    expect(state.nextDay?.id).toBe('d1');
  });

  it('la semana siguiente empieza por el día 1 y cuenta su propio plazo', () => {
    const logs = [
      ...late,
      makeLogOn('b1', 1, '2026-12-22'),
      makeLogOn('b2', 2, '2026-12-23'),
      makeLogOn('b5', 5, '2026-12-31'), // 9 días después de "b1"
    ];
    expect(idsByBlock(logs)[1]).toEqual(['b1', 'b2', 'b5']);
  });

  it('dentro del margen toca el día pendiente, y repetir uno abre semana', () => {
    const logs = late.slice(0, 4);
    expect(currentWeekDayState(routine, logs, '2026-12-21').nextDay?.id).toBe(
      'd5'
    );
    expect(idsByBlock([...logs, makeLogOn('b1', 1, '2026-12-21')])[1]).toEqual([
      'b1',
    ]);
  });

  it('a los 10 días del primero caduca', () => {
    const logs = late.slice(0, 4);
    expect(currentWeekDayState(routine, logs, '2026-12-23').nextDay?.id).toBe(
      'd5'
    );
    expect(currentWeekDayState(routine, logs, '2026-12-24').nextDay?.id).toBe(
      'd1'
    );
    expect(idsByBlock([...logs, makeLogOn('a5', 5, '2026-12-24')])[1]).toEqual([
      'a5',
    ]);
  });

  it('deja mover a la semana anterior un día que cabe en el margen', () => {
    const logs = [
      ...late.slice(0, 4),
      { ...late[4], startsNewWeek: true },
      makeLogOn('b1', 1, '2026-12-22'),
    ];
    const plan = planWeekMove(logs, 'a5', 'prev', dayNumberOf);
    expect(plan).not.toBeNull();
  });
});

describe('progressChartWeeks', () => {
  const days = makeDays(2);

  it('sin filtro deja fuera la semana 1 (base)', () => {
    const logs = [
      makeScoredLog('a', 1, 0, [{ weight: 100, reps: 10 }]),
      makeScoredLog('b', 2, 1, [{ weight: 100, reps: 10 }]),
      makeScoredLog('c', 1, 7, [{ weight: 110, reps: 10 }]),
    ];
    const weeks = progressChartWeeks(buildWeekProgress(logs, 'r1', days));
    expect(weeks.map((point) => point.week)).toEqual([2]);
  });

  it('un día aún sin entrenar no dibuja ninguna barra', () => {
    // Semana 1 sin el día 2 y semana 2 en curso, tampoco con él.
    const logs = [
      makeScoredLog('a', 1, 0, [{ weight: 100, reps: 10 }]),
      makeScoredLog('c', 1, 7, [{ weight: 110, reps: 10 }]),
    ];
    expect(
      progressChartWeeks(buildWeekProgress(logs, 'r1', days, 'd2'))
    ).toEqual([]);
  });

  it('un día que debutó tarde toma esa semana como base, no como barra', () => {
    const logs = [
      makeScoredLog('a', 1, 0, [{ weight: 100, reps: 10 }]),
      makeScoredLog('c', 1, 7, [{ weight: 110, reps: 10 }]),
      makeScoredLog('d', 2, 8, [{ weight: 100, reps: 10 }]),
    ];
    expect(
      progressChartWeeks(buildWeekProgress(logs, 'r1', days, 'd2'))
    ).toEqual([]);

    // A la semana siguiente ya hay con qué compararlo.
    const withThird = [
      ...logs,
      makeScoredLog('e', 2, 15, [{ weight: 110, reps: 10 }]),
    ];
    const weeks = progressChartWeeks(
      buildWeekProgress(withThird, 'r1', days, 'd2')
    );
    expect(weeks.map((point) => point.week)).toEqual([3]);
  });
});
