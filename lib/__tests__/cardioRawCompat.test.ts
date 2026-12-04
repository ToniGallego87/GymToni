jest.mock('../i18n', () => ({
  t: (key: string) => key,
  englishOf: () => undefined,
}));

import {
  cardioEntriesFromRaw,
  formatCardioRaw,
  reconcileCardioEntries,
} from '../cardio';
import { ensureCardioEntries } from '../normalize';
import type { CardioEntryData, WorkoutLog } from '../../types';

const walk: CardioEntryData = {
  discipline: 'treadmill-walk',
  label: 'Andar en cinta',
  minutes: 30,
  speed: 5.5,
  incline: 8,
};
const custom: CardioEntryData = {
  discipline: null,
  label: 'Remo',
  minutes: 12.5,
  speed: null,
  incline: null,
};

describe('texto de cardio para móviles sin actualizar', () => {
  it('formatCardioRaw devuelve las mismas entradas al trocearlo', () => {
    const raw = formatCardioRaw([walk, custom]);
    expect(raw).toBe('Andar en cinta: 30min, 5.5kmh, 8% | Remo: 12.5min');
    expect(cardioEntriesFromRaw(raw)).toEqual([walk, custom]);
  });

  it('si filas y texto cuadran, mandan las filas', () => {
    expect(reconcileCardioEntries([walk], formatCardioRaw([walk]))).toEqual([
      walk,
    ]);
  });

  it('si el texto lo cambió un móvil viejo, manda el texto', () => {
    const elliptical15: CardioEntryData = {
      discipline: 'elliptical',
      label: 'Elíptica',
      minutes: 15,
      speed: null,
      incline: null,
    };
    expect(reconcileCardioEntries([elliptical15], 'Elíptica: 40min')).toEqual([
      { ...elliptical15, minutes: 40 },
    ]);
  });

  it('sin texto valen las filas, y sin filas el texto', () => {
    expect(reconcileCardioEntries([walk], '')).toEqual([walk]);
    expect(reconcileCardioEntries([], 'Remo: 12.5min')).toEqual([custom]);
    expect(reconcileCardioEntries(undefined, undefined)).toEqual([]);
  });

  it('una copia JSON con filas atrasadas se queda con el texto', () => {
    const log = {
      id: 'l',
      date: '2026-11-01',
      exercises: [],
      createdAt: 0,
      cardio: {
        id: 'c',
        type: 'Remo',
        entries: [custom],
        rawInput: 'Remo: 20min',
      },
    } as unknown as WorkoutLog;
    const [fixed] = ensureCardioEntries([log]);
    expect(fixed.cardio?.entries).toEqual([{ ...custom, minutes: 20 }]);
    expect(fixed.cardio?.rawInput).toBeUndefined();
  });
});

describe('rótulos propios con caracteres del texto', () => {
  const custom = (label: string): CardioEntryData => ({
    discipline: null,
    label,
    minutes: 30,
    speed: null,
    incline: null,
  });

  it('el texto va sin ":" ni "|" en el rótulo (un móvil viejo no lo parte)', () => {
    expect(formatCardioRaw([custom('Bici: spinning | sala')])).toBe(
      'Bici spinning sala: 30min'
    );
  });

  it('si el texto es el que salió de las entradas, mandan ellas al recargar', () => {
    for (const label of ['Bici: spinning', 'Cinta 10%', 'Remo | 2']) {
      const entries = [custom(label)];
      expect(reconcileCardioEntries(entries, formatCardioRaw(entries))).toEqual(
        entries
      );
    }
  });

  it('si un móvil viejo editó el texto, sigue mandando el texto', () => {
    const entries = [custom('Bici: spinning')];
    expect(reconcileCardioEntries(entries, 'Bici spinning: 45min')).toEqual(
      [custom('Bici spinning')].map((e) => ({ ...e, minutes: 45 }))
    );
  });
});
