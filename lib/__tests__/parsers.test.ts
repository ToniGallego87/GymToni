import {
  parseSeriesString,
  formatParsedSet,
  formatSeriesString,
  isSkippedSet,
  loggedSetsOf,
  planSetCount,
} from '../parsers';

describe('serie extra en el texto (rawInput)', () => {
  it('el "*" final marca la serie extra', () => {
    expect(parseSeriesString('60x8, 60x8, 55x10*')).toEqual([
      { weight: 60, reps: 8 },
      { weight: 60, reps: 8 },
      { weight: 55, reps: 10, extra: true },
    ]);
  });

  it('el "+" sigue siendo carga combinada, no extra', () => {
    expect(parseSeriesString('8+8x11')).toEqual([{ weight: 16, reps: 11 }]);
  });

  it('formatSeriesString es el inverso: omitidas "-" y extra "*"', () => {
    const sets = [
      { weight: 60, reps: 8 },
      { weight: -1, reps: -1 },
      { weight: 55, reps: 10, extra: true },
    ];
    expect(formatSeriesString(sets)).toBe('60x8, -, 55x10*');
    expect(parseSeriesString(formatSeriesString(sets))).toEqual([
      { weight: 60, reps: 8 },
      { weight: 55, reps: 10, extra: true },
    ]);
  });
});

describe('parseSeriesString', () => {
  it('parsea series separadas por comas', () => {
    expect(parseSeriesString('60x8, 65x6, 65x4')).toEqual([
      { weight: 60, reps: 8 },
      { weight: 65, reps: 6 },
      { weight: 65, reps: 4 },
    ]);
  });

  it('soporta decimales', () => {
    expect(parseSeriesString('12.5x15')).toEqual([{ weight: 12.5, reps: 15 }]);
  });

  it('suma pesos combinados (mancuernas)', () => {
    expect(parseSeriesString('8+8x11')).toEqual([{ weight: 16, reps: 11 }]);
  });

  it('ignora entradas sin reps', () => {
    expect(parseSeriesString('80x')).toEqual([]);
  });

  it('devuelve array vacío para entrada vacía', () => {
    expect(parseSeriesString('')).toEqual([]);
    expect(parseSeriesString('   ')).toEqual([]);
  });

  it('ignora tramos no parseables pero conserva los válidos', () => {
    expect(parseSeriesString('60x8, descanso, 65x6')).toEqual([
      { weight: 60, reps: 8 },
      { weight: 65, reps: 6 },
    ]);
  });
});

describe('formatParsedSet', () => {
  it('formatea un set normal', () => {
    expect(formatParsedSet({ weight: 60, reps: 8 })).toBe('60x8');
  });

  it('muestra guion para sets centinela', () => {
    expect(formatParsedSet({ weight: -1, reps: -1 })).toBe('—');
  });
});

describe('series de un ejercicio guardado (loggedSetsOf)', () => {
  it('manda lo parseado', () => {
    const parsedSets = [{ weight: 60, reps: 8 }];
    expect(loggedSetsOf({ parsedSets, rawInput: '99x1' })).toBe(parsedSets);
  });

  it('sin parseadas, las del texto (un registro viejo)', () => {
    expect(loggedSetsOf({ parsedSets: [], rawInput: '60x8, 65x6' })).toEqual([
      { weight: 60, reps: 8 },
      { weight: 65, reps: 6 },
    ]);
  });

  it('nada, un guion o un texto vacío no dan series', () => {
    expect(loggedSetsOf(null)).toEqual([]);
    expect(loggedSetsOf(undefined)).toEqual([]);
    expect(loggedSetsOf({ rawInput: '-' })).toEqual([]);
    expect(loggedSetsOf({ rawInput: '  ' })).toEqual([]);
  });
});

describe('series saltadas y del plan', () => {
  it('saltada es la de -1 en peso o reps', () => {
    expect(isSkippedSet({ weight: -1, reps: -1 })).toBe(true);
    expect(isSkippedSet({ weight: 0, reps: 10 })).toBe(false);
  });

  it('las del plan cuentan las saltadas y no las extra', () => {
    expect(
      planSetCount([
        { weight: 60, reps: 8 },
        { weight: -1, reps: -1 },
        { weight: 55, reps: 10, extra: true },
      ])
    ).toBe(2);
    expect(planSetCount(undefined)).toBe(0);
  });
});
