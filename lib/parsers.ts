import { ParsedSet } from '../types';
import { localizeDecimals } from './i18n';

// Topes de cordura para peso/reps: por encima son claramente un error de
// tecleo (p. ej. "2000x8" en vez de "20x8"), no una marca real. Compartido
// entre la validación al añadir una serie (ExerciseInputField) y el parseo de
// texto de series ya guardadas (esta función), para que un valor disparatado
// no pueda colarse por ninguna de las dos vías.
export const MAX_SET_WEIGHT_KG = 500;
export const MAX_SET_REPS = 100;

/**
 * Parsea un string de formato "60x8, 65x6, 65x4" a array de sets.
 * - Soporta decimales: "12.5x15".
 * - Soporta pesos combinados (p. ej. mancuernas) sumándolos: "8+8x11" -> { weight: 16, reps: 11 }.
 * - Una serie extra (de más sobre el objetivo) lleva un "*" al final: "55x10*".
 *   No puede ser un "+" delante, que ya es la suma de cargas combinadas.
 * - Ignora entradas sin reps ("80x"), con formato no reconocido o fuera de
 *   rango (MAX_SET_WEIGHT_KG / MAX_SET_REPS).
 * Retorna array vacío si no puede parsear nada.
 */
export function parseSeriesString(input: string): ParsedSet[] {
  if (!input || !input.trim()) return [];

  const sets: ParsedSet[] = [];

  // Dividir por comas
  const seriesArray = input.split(',');

  for (const series of seriesArray) {
    const trimmed = series.trim();

    // Extraer patrón "PESO x REPS". El peso admite sumas (8+8) para cargas combinadas.
    const match = trimmed.match(/^([\d.+]+)\s*x\s*([\d.]+)/i);

    if (match) {
      const weight = match[1]
        .split('+')
        .reduce((total, part) => total + (parseFloat(part) || 0), 0);
      const reps = parseFloat(match[2]);

      if (
        !isNaN(weight) &&
        !isNaN(reps) &&
        weight <= MAX_SET_WEIGHT_KG &&
        reps <= MAX_SET_REPS
      ) {
        sets.push(
          trimmed.endsWith('*')
            ? { weight, reps, extra: true }
            : { weight, reps }
        );
      }
    }
  }

  return sets;
}

/**
 * ¿Serie saltada? "Saltar resto" la guarda con peso y reps a -1 ("—" al
 * pintarla, "-" en el `rawInput`). Fuente única de esa marca.
 */
export function isSkippedSet(set: ParsedSet): boolean {
  return set.weight === -1 || set.reps === -1;
}

/**
 * Series del PLAN de un ejercicio: las saltadas cuentan (cierran el objetivo)
 * y las extra no (van por encima de él).
 */
export function planSetCount(sets: ParsedSet[] | undefined): number {
  return (sets ?? []).filter((set) => !set.extra).length;
}

/**
 * Series de un ejercicio ya guardado: las parseadas y, en un registro viejo que
 * solo traiga el texto, las de su `rawInput` ("-" y lo que no es serie no dan
 * nada). Lo que leen el registro, su referencia "Anterior" y el Detalle.
 */
export function loggedSetsOf(
  exerciseLog:
    | { parsedSets?: ParsedSet[]; rawInput?: string }
    | null
    | undefined
): ParsedSet[] {
  if (!exerciseLog) return [];
  if (exerciseLog.parsedSets?.length) return exerciseLog.parsedSets;
  return parseSeriesString(exerciseLog.rawInput ?? '');
}

/**
 * Texto de las series de un ejercicio (`rawInput`), el inverso de
 * `parseSeriesString`: "60x8, 60x8, -, 55x10*". Las omitidas ("Saltar resto")
 * son "-" y las extra llevan "*".
 */
export function formatSeriesString(sets: ParsedSet[]): string {
  return sets
    .map((s) =>
      isSkippedSet(s) ? '-' : `${s.weight}x${s.reps}${s.extra ? '*' : ''}`
    )
    .join(', ');
}

/**
 * Formatea un set parseado a string legible
 */
export function formatParsedSet(set: ParsedSet): string {
  if (isSkippedSet(set)) {
    return '—';
  }
  // Pintado: el decimal va en el separador del idioma ("22,5x10" en español).
  return localizeDecimals(`${set.weight}x${set.reps}`);
}
