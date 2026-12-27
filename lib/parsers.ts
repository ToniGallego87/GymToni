import { ParsedSet } from '../types';
import { localizeDecimals } from './i18n';

// Topes de cordura para peso/reps: por encima son claramente un error de
// tecleo (p. ej. "2000x8" en vez de "20x8"), no una marca real. Compartido
// entre la validación al añadir una serie (ExerciseInputField) y el parseo de
// texto de series ya guardadas (esta función), para que un valor disparatado
// no pueda colarse por ninguna de las dos vías.
export const MAX_SET_WEIGHT_KG = 500;
export const MAX_SET_REPS = 100;
// En lo que se mide por tiempo las "reps" son segundos: una plancha de dos
// minutos (120) es una marca normal, no un error de tecleo.
export const MAX_SET_SECONDS = 3600;

/**
 * ¿El objetivo se mide en tiempo ("30s", "45 seg", "1 min") y no en
 * repeticiones? Fuente única: rotula la casilla del registro ("Segundos"),
 * escribe las series ("30 s") y dice dónde no toca subir de peso.
 */
export function isTimeBasedReps(targetReps?: string | number | null): boolean {
  return !!targetReps && /\d+\s*(s\b|seg|sec|min)/i.test(String(targetReps));
}

/**
 * Parsea un string de formato "60x8, 65x6, 65x4" a array de sets.
 * - Soporta decimales: "12.5x15".
 * - Soporta pesos combinados (p. ej. mancuernas) sumándolos: "8+8x11" -> { weight: 16, reps: 11 }.
 * - Una serie extra (de más sobre el objetivo) lleva un "*" al final: "55x10*".
 *   No puede ser un "+" delante, que ya es la suma de cargas combinadas.
 * - Ignora entradas sin reps ("80x"), con formato no reconocido o fuera de
 *   rango (MAX_SET_WEIGHT_KG / MAX_SET_SECONDS: el texto no dice si son
 *   repeticiones o segundos, así que manda el tope más alto).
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
        reps <= MAX_SET_SECONDS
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

/** "8 reps" / "30 s", con espacio duro: la cifra no se separa de su unidad. */
function repsWithUnit(reps: number, timeBased: boolean): string {
  if (timeBased) return `${reps}\u00A0s`;
  return `${reps}\u00A0${reps === 1 ? 'rep' : 'reps'}`;
}

/**
 * Una serie tal como se LEE en pantalla (el texto que se guarda es
 * `formatSeriesString`): "60×8", sin peso "15 reps", por tiempo "30 s" y con
 * lastre "20×30 s". Un "0×15" obligaba a descifrar que era sin peso. Saltada,
 * "—". El decimal, en el separador del idioma.
 */
export function formatParsedSet(set: ParsedSet, timeBased = false): string {
  if (isSkippedSet(set)) return '—';
  if (set.weight === 0) return repsWithUnit(set.reps, timeBased);
  const reps = timeBased ? repsWithUnit(set.reps, true) : String(set.reps);
  return localizeDecimals(`${set.weight}×${reps}`);
}

/**
 * Entre series de una misma línea. El espacio duro delante del "·" hace que, si
 * no cabe, se corte siempre entre series.
 */
export const SET_SEPARATOR = '\u00A0· ';

/**
 * Las series de una sesión en una línea, una pieza por serie (se unen con
 * `SET_SEPARATOR`): "60×8 · 60×8 · +55×10". Si ninguna lleva peso, la unidad se
 * dice una vez, al final: "8 · 7 · 8 reps".
 */
export function setListParts(sets: ParsedSet[], timeBased = false): string[] {
  const unweighted = sets.length > 1 && sets.every((set) => set.weight === 0);
  return sets.map((set, i) => {
    let text = unweighted ? String(set.reps) : formatParsedSet(set, timeBased);
    if (unweighted && i === sets.length - 1) {
      text += `\u00A0${timeBased ? 's' : 'reps'}`;
    }
    return set.extra ? `+${text}` : text;
  });
}

/**
 * Lo tecleado en una casilla de kilos: solo cifras y UN separador decimal (coma
 * o punto; se lee con `parseTypedNumber`).
 */
export function sanitizeDecimalInput(text: string): string {
  const clean = text.replace(/[^0-9.,]/g, '');
  const separator = clean.search(/[.,]/);
  if (separator === -1) return clean;
  return (
    clean.slice(0, separator + 1) +
    clean.slice(separator + 1).replace(/[.,]/g, '')
  );
}
