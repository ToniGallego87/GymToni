import { fittingLineHeight, scaledSize } from '../fontScale';

const android = (scale: number, max?: number) => ({
  scale,
  curved: true,
  max,
});

describe('scaledSize', () => {
  it('sigue la curva de Android 14+: lo grande crece menos', () => {
    expect(scaledSize(14, android(1.5))).toBeCloseTo(22);
    expect(scaledSize(23, android(1.5))).toBeCloseTo(27.5);
    expect(scaledSize(28, android(1.5))).toBeCloseTo(29.33, 1);
    expect(scaledSize(100, android(1.5))).toBeCloseTo(100);
  });

  it('entre dos escalas de la tabla, a medio camino', () => {
    expect(scaledSize(14, android(1.4))).toBeCloseTo(20.4);
  });

  it('sin curva escala en línea recta y respeta el tope', () => {
    expect(scaledSize(20, { scale: 1.5, curved: false })).toBe(30);
    expect(scaledSize(20, { scale: 1.5, curved: false, max: 1.2 })).toBe(24);
    expect(scaledSize(20, android(1.5, 1.15))).toBeCloseTo(23);
  });

  it('con la letra normal no cambia nada', () => {
    expect(scaledSize(23, android(1))).toBe(23);
    expect(scaledSize(23, android(0.85))).toBeCloseTo(19.55);
  });
});

describe('fittingLineHeight', () => {
  it('no toca un renglón en el que ya cabe la letra', () => {
    expect(fittingLineHeight(23, 28, android(1))).toBe(28);
    expect(fittingLineHeight(14, 20, android(1.3))).toBe(20);
    expect(fittingLineHeight(23, 28, { scale: 1.5, curved: false })).toBe(28);
  });

  it.each([1.15, 1.3, 1.5, 1.8, 2])(
    'a %s× el renglón ya escalado sigue dejando sitio a la letra',
    (scale) => {
      for (const [size, line] of [
        [23, 28],
        [21, 26],
        [20, 25],
        [17, 22],
        [15, 20],
        [38, 43],
      ]) {
        for (const max of [undefined, 1.15, 1.3]) {
          const s = android(scale, max);
          const fitted = scaledSize(fittingLineHeight(size, line, s), s);
          expect(fitted / scaledSize(size, s)).toBeGreaterThan(1.129);
        }
      }
    }
  );
});
