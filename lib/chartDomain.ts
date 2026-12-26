export interface ChartDomain {
  min: number;
  max: number;
}

// Paso mínimo del eje: las marcas se escriben con un decimal como mucho.
const MIN_UNIT = 0.1;

/**
 * El eje Y de una gráfica con sus tres marcas (arriba, medio y abajo) en
 * números redondos: "12 / 6 / 0" y no "11 / 5 / 0", donde el 5 era un 5,5
 * cortado y el eje no cuadraba. Se ensancha lo justo; nunca recorta.
 */
export function niceDomain({ min, max }: ChartDomain): ChartDomain {
  const range = max - min;
  if (!Number.isFinite(range) || range <= 0) return { min, max };

  // Paso "redondo" (1, 2 o 5 por una potencia de diez), cerca de un décimo.
  const raw = range / 10;
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const factor = [1, 2, 5, 10].find((n) => n >= raw / power - 1e-9) ?? 10;
  const unit = Math.max(MIN_UNIT, factor * power);

  const low = Math.floor(min / unit + 1e-9);
  let high = Math.ceil(max / unit - 1e-9);
  // Par de pasos, para que la marca del medio caiga en uno.
  if ((high - low) % 2 !== 0) high += 1;

  const clean = (value: number) => Number((value * unit).toFixed(6));
  return { min: clean(low), max: clean(high) };
}
