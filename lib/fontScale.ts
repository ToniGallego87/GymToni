/**
 * Android 14+ no agranda la letra en línea recta: con la letra del sistema al
 * 150 %, 14 sp pasan a 22 pero 28 solo a 29,3. Y React Native escala por
 * separado `fontSize` y `lineHeight`, así que el renglón crece MENOS que su
 * letra: el título de la barra (23/28) quedaba en 27,5/29,3 y perdía el rabillo
 * de la "g". Aquí se repite la curva para saber cuándo pasa.
 *
 * Tablas de `FontScaleConverterFactory` (AOSP): sp → dp por escala.
 */
const SP = [8, 10, 12, 14, 18, 20, 24, 30, 100];
const CURVES: [scale: number, dp: number[]][] = [
  [1, SP],
  [1.15, [9.2, 11.5, 13.8, 16.4, 19.8, 21.8, 25.2, 30, 100]],
  [1.3, [10.4, 13, 15.6, 18.8, 21.6, 23.6, 26.4, 30, 100]],
  [1.5, [12, 15, 18, 22, 24, 26, 28, 30, 100]],
  [1.8, [14.4, 18, 21.6, 24.4, 27.6, 30.8, 32.8, 34.8, 100]],
  [2, [16, 20, 24, 26, 30, 34, 36, 38, 100]],
];

/** Lo que necesita Figtree entre renglones (ver `displayLineHeight.test.ts`). */
const MIN_LINE_RATIO = 1.14;

function onCurve(sp: number, dp: number[]): number {
  if (sp <= SP[0]) return (sp * dp[0]) / SP[0];
  for (let i = 1; i < SP.length; i++) {
    if (sp <= SP[i]) {
      const t = (sp - SP[i - 1]) / (SP[i] - SP[i - 1]);
      return dp[i - 1] + t * (dp[i] - dp[i - 1]);
    }
  }
  return sp;
}

export interface FontScaling {
  /** Letra del sistema (`PixelRatio.getFontScale()`). */
  scale: number;
  /** Con la curva de Android 14+; si no, en línea recta. */
  curved: boolean;
  /** `maxFontSizeMultiplier` del texto. */
  max?: number | null;
}

/** Lo que mide en pantalla un tamaño de letra o de renglón. */
export function scaledSize(
  sp: number,
  { scale, curved, max }: FontScaling
): number {
  let size = sp * scale;
  if (curved && scale > 1) {
    const next = CURVES.findIndex(([s]) => s >= scale);
    if (next < 0) {
      size = Math.max(sp, onCurve(sp, CURVES[CURVES.length - 1][1]));
    } else {
      const [highScale, high] = CURVES[next];
      const [lowScale, low] = CURVES[Math.max(0, next - 1)];
      const t =
        highScale === lowScale
          ? 1
          : (scale - lowScale) / (highScale - lowScale);
      size = onCurve(sp, low) * (1 - t) + onCurve(sp, high) * t;
    }
  }
  return max != null && max >= 1 ? Math.min(size, sp * max) : size;
}

/**
 * El `lineHeight` que hay que pedir para que, ya escalado, quepa la letra. El
 * mismo que se pasa si ya cabía (letra normal, iOS y Android 13 o anterior).
 */
export function fittingLineHeight(
  fontSize: number,
  lineHeight: number,
  scaling: FontScaling
): number {
  // Renglón apretado a propósito: se respeta su proporción.
  const ratio = Math.min(MIN_LINE_RATIO, lineHeight / fontSize);
  const needed = scaledSize(fontSize, scaling) * ratio;
  let fitted = lineHeight;
  while (scaledSize(fitted, scaling) < needed - 0.01) fitted += 0.5;
  return fitted;
}
