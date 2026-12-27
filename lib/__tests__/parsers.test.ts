import { ParsedSet } from '../../types';
import {
  SET_SEPARATOR,
  parseSeriesString,
  formatParsedSet,
  formatSeriesString,
  isTimeBasedReps,
  isSkippedSet,
  loggedSetsOf,
  planSetCount,
  sanitizeDecimalInput,
  setListParts,
} from '../parsers';

describe('sanitizeDecimalInput', () => {
  it('solo cifras y un separador decimal', () => {
    expect(sanitizeDecimalInput('22,5')).toBe('22,5');
    expect(sanitizeDecimalInput('-7.5 kg')).toBe('7.5');
    expect(sanitizeDecimalInput('1,2.3,4')).toBe('1,234');
    expect(sanitizeDecimalInput('')).toBe('');
  });
});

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
  it('una plancha de dos minutos no es un error de tecleo', () => {
    expect(parseSeriesString('0x120')).toEqual([{ weight: 0, reps: 120 }]);
  });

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
    expect(formatParsedSet({ weight: 60, reps: 8 })).toBe('60×8');
  });

  it('sin peso dice solo las repeticiones', () => {
    expect(formatParsedSet({ weight: 0, reps: 15 })).toBe('15\u00A0reps');
    expect(formatParsedSet({ weight: 0, reps: 1 })).toBe('1\u00A0rep');
  });

  it('por tiempo, en segundos', () => {
    expect(formatParsedSet({ weight: 0, reps: 30 }, true)).toBe('30\u00A0s');
    expect(formatParsedSet({ weight: 20, reps: 30 }, true)).toBe(
      '20×30\u00A0s'
    );
  });

  it('muestra guion para sets centinela', () => {
    expect(formatParsedSet({ weight: -1, reps: -1 })).toBe('—');
  });
});

describe('setListParts', () => {
  const formatSetList = (sets: ParsedSet[], timeBased?: boolean) =>
    setListParts(sets, timeBased).join(SET_SEPARATOR);
  const set = (weight: number, reps: number, extra?: true) =>
    extra ? { weight, reps, extra } : { weight, reps };

  it('une las series con su peso', () => {
    expect(formatSetList([set(60, 8), set(60, 7), set(55, 10, true)])).toBe(
      '60×8\u00A0· 60×7\u00A0· +55×10'
    );
  });

  it('todas sin peso: la unidad, una vez al final', () => {
    expect(formatSetList([set(0, 8), set(0, 7)])).toBe('8\u00A0· 7\u00A0reps');
    expect(formatSetList([set(0, 40), set(0, 30)], true)).toBe(
      '40\u00A0· 30\u00A0s'
    );
  });

  it('una saltada no rompe la línea', () => {
    expect(formatSetList([set(0, 8), set(0, 7), set(-1, -1)])).toBe(
      '8\u00A0reps\u00A0· 7\u00A0reps\u00A0· —'
    );
    expect(formatSetList([set(-1, -1)])).toBe('—');
    expect(formatSetList([])).toBe('');
  });
});

describe('isTimeBasedReps', () => {
  it('reconoce segundos y minutos', () => {
    ['30s', '30-45 s', '45 seg', '1 min'].forEach((reps) =>
      expect(isTimeBasedReps(reps)).toBe(true)
    );
  });

  it('las repeticiones no', () => {
    ['8-10', '10-12/lado', '10 semi', '', undefined].forEach((reps) =>
      expect(isTimeBasedReps(reps)).toBe(false)
    );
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
