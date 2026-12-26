// Rutina pegada como texto (de un chat, una nota, una IA) → filas de ejercicio.
//
// Cada persona la escribe a su manera ("- Press banca: 4x8 reps", "1. Curl 4
// series de 10-12", "Día 1: Empuje"), así que aquí se entiende lo que haya y no
// se pide un formato. El propio de la app ("Press banca [4x6-8] {#0025}"), el
// que viaja al compartir por enlace o QR, entra por el mismo sitio.
import {
  createEmptyExercise,
  DAY_TITLE_MAX_LENGTH,
  EXERCISE_NAME_MAX_LENGTH,
  ExerciseForm,
  makeExercise,
  MAX_IMPORTED_EXERCISES_PER_DAY,
} from './exerciseForm';
import { GymIconName, isGymIconName } from './gymIcons';
import { truncateText } from './utils';

const DEFAULT_SETS = '3';
const DEFAULT_REPS = '10-12';

// Etiqueta de GIF asignado al final de la línea ("Press banca [4x6-8] {#0025}").
// Fija el ejercicio del catálogo para que su GIF viaje al compartir/importar.
const CATALOG_TAG = /\s*\{#([0-9A-Za-z_-]+)\}\s*$/;
// Icono del día al final de su título ("Día de brazo [#biceps]").
const ICON_TAG = /\s*\[#([a-z]+)\]\s*$/i;
// Formato de la app: "Press banca [4x6-8]".
const BRACKETS = /^(.*?)\s*\[(\d+)\s*x\s*([^\]]+)\]\s*$/i;

// Adornos al principio de la línea: "- ", "• ", "1. ", "2) ", "## ".
const BULLET = /^[-–—•·▪◦‣*]+\s*/;
const NUMBERED = /^\d{1,2}[.)]\s+/;
const LINE_MARKER = /^(?:[-–—•·▪◦‣*#>]+\s*|\d{1,2}[.)]\s+)/;

// Fila de tabla ("| Press banca | 4 | 8-10 |", o pegada con tabuladores).
const TABLE_ROW = /^\|?\s*([^|\t]+?)\s*[|\t]\s*(\d{1,2})\s*[|\t]\s*([^|\t]+)/;

// Líneas que acompañan a la rutina y no son ni un día ni un ejercicio.
const NOISE =
  /^(?:(?:semana|week)\s*\d+\s*:?\s*$|(?:descansos?|rest)\s*(?::|\d|entre|between|$)|(?:notas?|notes?|consejos?|tips?)\s*:|\|?\s*(?:ejercicio|exercise)s?\s*[|\t])/i;
const REST_DAY = /(?:^|[^a-zá-ú])(?:descanso|rest|libre|off)(?![a-zá-ú])/i;

const REPS =
  '\\d+(?:\\s*(?:-|–|—|\\/|a|to)\\s*\\d+)*|al fallo|fallo|failure|amrap|m[aá]x(?:imo)?';
const REPS_UNIT =
  'repeticiones|repetitions|reps?|segundos?|seconds?|segs?|secs?|minutos?|minutes?|mins?|s';
const PER_SIDE =
  '(?:\\/|por|per|each|cada)\\s*(?:lado|pierna|brazo|side|leg|arm)|c\\/l';
// "4x8", "4 × 8-10 reps", "4 series x 10", "4 series de 30 s", "3x12/lado"…, en
// cualquier parte de la línea. Delante, nada que sea la cola de otra cifra.
const SCHEME = new RegExp(
  '(^|[^\\d.,])(\\d{1,2})\\s*' +
    '(?:(?:series|sets?)\\s*(?:[x×*]|de|of)?|[x×*])\\s*' +
    `(${REPS})` +
    `(?:\\s*(${REPS_UNIT})(?![a-zá-ú]))?\\.?` +
    `(?:\\s*(${PER_SIDE}))?`,
  'i'
);
// Solo las series ("Remo 4 series") o solo las reps ("Dominadas 10", "Plancha 30s").
const ONLY_SETS = /^(.*?)[\s:–—-]+(\d{1,2})\s*(?:series|sets)\s*$/i;
const ONLY_REPS = new RegExp(
  `^(.+?)\\s*(?:[—–:]\\s*|\\s+)(\\d+(?:\\s*[-–]\\s*\\d+)?)\\s*(${REPS_UNIT})?\\s*$`,
  'i'
);

// Lo que va detrás del esquema y no es del nombre: descanso, esfuerzo, carga.
const NOT_NAME = /descans|rest|rir|rpe|tempo|kg|lb|%|\d/i;

const DAY_HEADER =
  /^(?:(?:d[ií]a|day|sesi[oó]n|session|entreno|entrenamiento|workout)\s*(?:\d+|[a-g])(?![a-zá-ú0-9])|(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?![a-zá-ú]))/i;
// "Día 1 - ", "Day 2: ": la app ya numera los días.
const DAY_NUMBER_PREFIX = /^(?:d[ií]a|day)\s*\d+\s*[-–—:.|)]*\s*/i;

function withoutEmphasis(line: string): string {
  return line
    .normalize('NFC')
    .replace(/\*\*|__|`/g, '')
    .trim();
}

/** Sin negritas de Markdown, viñetas ni numeración. */
function cleanLine(line: string): string {
  let text = withoutEmphasis(line);
  while (LINE_MARKER.test(text)) text = text.replace(LINE_MARKER, '');
  return text.trim().replace(TABLE_ROW, '$1 $2x$3');
}

/** Nombre sin los separadores que lo unían al esquema ("Press banca: "). */
function cleanName(name: string): string {
  return name
    .replace(/\s*[@(]?\s*\d+(?:[.,]\d+)?\s*(?:kg|lbs?)\)?\s*$/i, '')
    .replace(/[\s:;,.|([–—-]+$/, '')
    .replace(/^[\s:;,.|)\]–—-]+/, '')
    .trim();
}

/** Lo que sigue al esquema, si es parte del nombre ("con barra Z"). */
function nameTail(rest: string): string {
  const text = rest.trim();
  const inParens = text.match(/^\(([^)]*)\)/);
  if (inParens) return NOT_NAME.test(inParens[1]) ? '' : ` ${inParens[0]}`;
  return /^(?:con|en|with|on)\s/i.test(text) && !NOT_NAME.test(text)
    ? ` ${text}`
    : '';
}

/** Reps tal como las guarda la app: "8-10", "30s", "12/lado", "Al fallo". */
function normalizeReps(
  reps: string,
  unit: string | undefined,
  perSide: string | undefined
): string {
  let text = reps
    .replace(/\s*(?:–|—|\/|a|to)\s*(?=\d)/gi, '-')
    .replace(/\s*-\s*/g, '-');
  if (unit && /^s|^m/i.test(unit)) {
    if (/^m/i.test(unit)) {
      text = text.replace(/\d+/g, (n) => String(Number(n) * 60));
    }
    return `${text}s`;
  }
  if (perSide) text += /side|leg|arm/i.test(perSide) ? '/side' : '/lado';
  return text;
}

/**
 * Una línea importada → fila de ejercicio. Lo que no trae series o reps se queda
 * con las de siempre (3 × 10-12), y todo se puede corregir en el formulario.
 */
export function parseImportedExercise(line: string): ExerciseForm {
  const catalogId = line.match(CATALOG_TAG)?.[1];
  const text = cleanLine(line.replace(CATALOG_TAG, ''));

  const brackets = text.match(BRACKETS);
  if (brackets) {
    return makeExercise(brackets[1], brackets[2], brackets[3], catalogId);
  }

  const scheme = text.match(SCHEME);
  if (scheme && scheme.index !== undefined) {
    const before = cleanName(text.slice(0, scheme.index + scheme[1].length));
    const after = text.slice(scheme.index + scheme[0].length);
    // "4x8 Press banca": el nombre va detrás.
    const name = before
      ? before + nameTail(after)
      : cleanName(after.replace(/^\s*(?:de|of)\s+/i, ''));
    if (name) {
      return makeExercise(
        name,
        scheme[2],
        normalizeReps(scheme[3], scheme[4], scheme[5]),
        catalogId
      );
    }
  }

  const onlySets = text.match(ONLY_SETS);
  if (onlySets) {
    return makeExercise(
      cleanName(onlySets[1]),
      onlySets[2],
      DEFAULT_REPS,
      catalogId
    );
  }

  const onlyReps = text.match(ONLY_REPS);
  if (onlyReps) {
    return makeExercise(
      cleanName(onlyReps[1]),
      // "Bici 10 min" es una vez, no tres.
      /^m/i.test(onlyReps[3] ?? '') ? '1' : DEFAULT_SETS,
      normalizeReps(onlyReps[2], onlyReps[3], undefined),
      catalogId
    );
  }

  return {
    ...makeExercise('', DEFAULT_SETS, DEFAULT_REPS, catalogId),
    name: truncateText(text, EXERCISE_NAME_MAX_LENGTH),
  };
}

export function buildExercisesFromText(exercisesText: string): ExerciseForm[] {
  const exercises = exercisesText
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, MAX_IMPORTED_EXERCISES_PER_DAY)
    .map(parseImportedExercise);

  return exercises.length ? exercises : [createEmptyExercise()];
}

/**
 * Título de un día en texto plano, sin la etiqueta de su icono. Se recorta al
 * tope del formulario: lo pegado no pasa por el campo que ya lo limita, y un
 * título larguísimo dejaba el día imposible de subir a la nube.
 */
export function stripIconTag(titleLine: string): {
  title: string;
  icon?: GymIconName;
} {
  const tag = titleLine.match(ICON_TAG)?.[1]?.toLowerCase();
  const icon = isGymIconName(tag) ? tag : undefined;
  const title = icon ? titleLine.replace(ICON_TAG, '') : titleLine;
  return { title: truncateText(title.trim(), DAY_TITLE_MAX_LENGTH), icon };
}

/** ¿La línea es un ejercicio (series y reps, o elemento de una lista)? */
function looksLikeExercise(line: string, next = ''): boolean {
  const raw = withoutEmphasis(line);
  const text = cleanLine(line).replace(CATALOG_TAG, '');
  return (
    BRACKETS.test(text) ||
    SCHEME.test(text) ||
    BULLET.test(raw) ||
    // "1. Empuje" puede ser un día; seguido de "2. Remo", es una lista.
    (NUMBERED.test(raw) && NUMBERED.test(withoutEmphasis(next)))
  );
}

/** El nombre de un día sin emojis ni adornos delante. */
const headerText = (line: string): string =>
  cleanLine(line).replace(/^[^0-9A-Za-zÀ-ÿ(]+/, '');

/** ¿La línea abre un día ("Día 1: Empuje", "**Lunes**", "Tirón [#back]")? */
function isDayHeader(line: string): boolean {
  if (stripIconTag(line).icon) return true;
  const text = headerText(line);
  return DAY_HEADER.test(text) && !SCHEME.test(text);
}

/** El nombre del día, sin el "Día N" que la app ya pone. */
function headerTitle(line: string): string {
  const text = headerText(line).replace(/[\s:–—-]+$/, '');
  return (
    text
      .replace(DAY_NUMBER_PREFIX, '')
      .replace(/^\((.*)\)$/, '$1')
      .trim() || text
  );
}

export interface ParsedDay {
  /** Nombre del día, sin "Día N" delante; vacío si el texto no lo trae. */
  title: string;
  icon?: GymIconName;
  exercises: ExerciseForm[];
}

/** Rótulos dentro de un día ("Calentamiento:"): no son ejercicios. */
const isSubheading = (line: string): boolean =>
  withoutEmphasis(line).endsWith(':');

const toDay = (header: string, lines: string[]): ParsedDay => ({
  ...stripIconTag(headerTitle(header)),
  exercises: lines
    .filter((line) => line.trim() && !isSubheading(line))
    .slice(0, MAX_IMPORTED_EXERCISES_PER_DAY)
    .map(parseImportedExercise),
});

/**
 * Una rutina entera. Si nombra los días ("Día 1", "Lunes"), cada uno llega hasta
 * el siguiente y las líneas en blanco no cuentan. Si no, un día por bloque
 * separado por una línea en blanco, con su nombre en la primera línea; un bloque
 * que ya empieza por un ejercicio es la continuación del día anterior.
 */
export function parseRoutineText(text: string): ParsedDay[] {
  const lines = text
    .replace(/\r/g, '')
    .split('\n')
    .filter((line) => !NOISE.test(cleanLine(line)))
    // Una regla de Markdown ("---") separa, como una línea en blanco.
    .map((line) => (/[0-9A-Za-zÀ-ÿ]/.test(line) ? line : ''));

  const headers = lines.flatMap((line, i) => (isDayHeader(line) ? [i] : []));
  if (headers.length) {
    return headers
      .map((start, i) =>
        toDay(lines[start], lines.slice(start + 1, headers[i + 1]))
      )
      .filter((day) => day.exercises.length || !REST_DAY.test(day.title));
  }

  const blocks = lines
    .join('\n')
    .split(/\n\s*\n+/)
    .map((block) => block.split('\n').filter((line) => line.trim()))
    .filter((block) => block.length > 0);

  const days: { header: string; lines: string[] }[] = [];
  for (const block of blocks) {
    const [first, ...rest] = block;
    if (!looksLikeExercise(first, rest[0])) {
      days.push({ header: first, lines: rest });
    } else if (days.length) {
      days[days.length - 1].lines.push(...block);
    } else {
      days.push({ header: '', lines: block });
    }
  }
  return days.map((day) => toDay(day.header, day.lines));
}
