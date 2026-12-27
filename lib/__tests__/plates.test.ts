import {
  BAR_KG,
  groupPlates,
  isBarbellEquipment,
  platesPerSide,
} from '../plates';

describe('discos por lado', () => {
  it('reparte el peso sin la barra entre los dos lados', () => {
    expect(platesPerSide(60)).toEqual([20]);
    expect(platesPerSide(100)).toEqual([25, 15]);
    expect(platesPerSide(65)).toEqual([20, 2.5]);
    expect(platesPerSide(72.5)).toEqual([25, 1.25]);
    expect(platesPerSide(140)).toEqual([25, 25, 10]);
  });

  it('la barra sola es una lista vacía', () => {
    expect(platesPerSide(BAR_KG)).toEqual([]);
  });

  it('sin barra suficiente o sin discos que cuadren, nada', () => {
    expect(platesPerSide(15)).toBeNull();
    expect(platesPerSide(21)).toBeNull();
    expect(platesPerSide(Number.NaN)).toBeNull();
  });

  it('con otra barra, los discos salen de su peso', () => {
    expect(platesPerSide(50, 10)).toEqual([20]);
    expect(platesPerSide(10, 10)).toEqual([]);
    expect(platesPerSide(40, 0)).toEqual([20]);
    expect(platesPerSide(12.5, 15)).toBeNull();
  });

  it('agrupa los discos repetidos', () => {
    expect(groupPlates([25, 25, 10])).toEqual([
      { kg: 25, count: 2 },
      { kg: 10, count: 1 },
    ]);
    expect(groupPlates([])).toEqual([]);
  });

  it('solo los ejercicios de barra', () => {
    expect(isBarbellEquipment('barbell')).toBe(true);
    expect(isBarbellEquipment('olympic barbell')).toBe(true);
    expect(isBarbellEquipment('ez barbell')).toBe(false);
    expect(isBarbellEquipment('dumbbell')).toBe(false);
    expect(isBarbellEquipment(undefined)).toBe(false);
  });
});
