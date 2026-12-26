import { niceDomain } from '../chartDomain';

const ticks = (min: number, max: number) => {
  const domain = niceDomain({ min, max });
  return [domain.max, (domain.max + domain.min) / 2, domain.min];
};

describe('niceDomain', () => {
  it('las tres marcas salen en números redondos', () => {
    expect(ticks(0, 11)).toEqual([12, 6, 0]);
    expect(ticks(0, 87)).toEqual([100, 50, 0]);
    expect(ticks(0, 2991)).toEqual([3000, 1500, 0]);
  });

  it('con valores negativos baja del cero sin perder el paso', () => {
    expect(ticks(-3, 11)).toEqual([12, 4, -4]);
  });

  it('en rangos estrechos usa decimales, sin aplastar las barras', () => {
    expect(ticks(4.6, 5.4)).toEqual([5.4, 5, 4.6]);
  });

  it('nunca recorta lo que hay que dibujar', () => {
    for (const [min, max] of [
      [0, 0.3],
      [60, 65],
      [-7.2, 0],
      [12, 1234],
    ]) {
      const domain = niceDomain({ min, max });
      expect(domain.min).toBeLessThanOrEqual(min);
      expect(domain.max).toBeGreaterThanOrEqual(max);
    }
  });

  it('sin rango se queda como está', () => {
    expect(niceDomain({ min: 5, max: 5 })).toEqual({ min: 5, max: 5 });
  });
});
