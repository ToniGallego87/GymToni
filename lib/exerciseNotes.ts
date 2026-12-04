import { ExerciseNote, WorkoutLog } from '../types';
import {
  ExerciseKeyResolver,
  ExerciseRef,
  resolveStoredKey,
} from './exerciseIdentity';
import { truncateText } from './utils';

/**
 * Notas de ejercicio: UNA por rutina y ejercicio, que sale cada vez que se
 * entrena ese ejercicio en esa rutina (en cualquier día que lo tenga).
 *
 * Hasta 0.9 la nota era de cada entreno (`ExerciseLog.notes`): una por semana.
 * Esas notas no se tocan; mientras el ejercicio no tenga nota propia, se
 * enseñan juntas, de la más antigua a la más reciente y con su fecha delante
 * ("01/02 En polea, 07/02 Agarre cerrado"; si es una sola, sin fecha). En cuanto se escribe o se borra la
 * nota, manda la nueva (borrar es dejarla vacía, que también manda).
 *
 * Que se calcule al leer, en vez de convertir una vez, es a propósito: los
 * entrenos con notas viejas pueden llegar después por el sync (de un móvil sin
 * actualizar, o al restaurar), y una conversión hecha en un móvil y subida a
 * la nube pisaría la nota que otro ya hubiera editado.
 *
 * Módulo PURO (sin React ni BD): se prueba en jest.
 */

/** Tope de la nota (el mismo `CHECK` de la nube, supabase/schema.sql). */
export const EXERCISE_NOTE_MAX_LENGTH = 2000;

const indexKey = (routineId: string, exerciseKey: string): string =>
  `${routineId}\n${exerciseKey}`;

/** "2026-02-07" → "07/02". */
export function formatNoteDate(date: string): string {
  const [, month, day] = (date || '').split('-');
  return month && day ? `${day.slice(0, 2)}/${month}` : date;
}

/**
 * Junta las notas viejas de un ejercicio en una: por fecha, con la fecha
 * delante y sin repetir la misma nota de una semana a otra (se queda la
 * primera vez que se escribió). Si queda una sola, va sin fecha: solo hace
 * falta para distinguir unas de otras.
 */
export function mergeLegacyNotes(
  entries: { date: string; text: string }[]
): string {
  const seen = new Set<string>();
  const parts: { date: string; text: string }[] = [];
  const sorted = [...entries].sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : 0
  );
  for (const { date, text } of sorted) {
    const clean = text.trim();
    const id = clean.toLocaleLowerCase();
    if (!clean || seen.has(id)) continue;
    seen.add(id);
    parts.push({ date, text: clean });
  }
  if (parts.length === 1) return parts[0].text;
  return parts
    .map(({ date, text }) => `${formatNoteDate(date)} ${text}`)
    .join(', ');
}

/** Notas viejas (por entreno) juntadas por rutina y ejercicio. */
export function legacyExerciseNotes(
  logs: WorkoutLog[],
  resolve: ExerciseKeyResolver
): Map<string, string> {
  const byKey = new Map<string, { date: string; text: string }[]>();
  for (const log of logs) {
    if (!log.routineId) continue;
    for (const exerciseLog of log.exercises || []) {
      if (!exerciseLog.notes?.trim()) continue;
      const key = indexKey(
        log.routineId,
        resolve({
          name: exerciseLog.exerciseName,
          catalogId: exerciseLog.catalogId,
        })
      );
      const list = byKey.get(key) ?? [];
      list.push({ date: log.date, text: exerciseLog.notes });
      byKey.set(key, list);
    }
  }
  const merged = new Map<string, string>();
  byKey.forEach((entries, key) => {
    const text = mergeLegacyNotes(entries);
    if (text) merged.set(key, text);
  });
  return merged;
}

/**
 * La nota que toca a cada rutina y ejercicio: la propia si la hay (la más
 * reciente, si dos móviles crearon una a la vez) y, si no, las viejas juntas.
 */
export function buildExerciseNoteIndex(
  logs: WorkoutLog[],
  notes: ExerciseNote[] | undefined,
  resolve: ExerciseKeyResolver
): Map<string, string> {
  const index = legacyExerciseNotes(logs, resolve);
  const newestFirst = [...(notes ?? [])].sort(
    (a, b) => b.updatedAt - a.updatedAt
  );
  const decided = new Set<string>();
  for (const note of newestFirst) {
    const key = indexKey(
      note.routineId,
      resolveStoredKey(note.exerciseKey, resolve)
    );
    if (decided.has(key)) continue;
    decided.add(key);
    index.set(key, note.text);
  }
  return index;
}

/** Texto de la nota de un ejercicio en una rutina ('' si no tiene). */
export function exerciseNoteText(
  index: Map<string, string>,
  routineId: string,
  exerciseKey: string
): string {
  return index.get(indexKey(routineId, exerciseKey)) ?? '';
}

/**
 * La nota a guardar al escribir en un ejercicio: reutiliza el id de la que ya
 * hubiera (aunque se guardara con la clave de antes de vincular el nombre al
 * catálogo) para no ir dejando filas sueltas.
 */
export function nextExerciseNote(
  notes: ExerciseNote[] | undefined,
  routineId: string,
  exercise: ExerciseRef,
  text: string,
  resolve: ExerciseKeyResolver,
  now: number,
  newId: () => string
): ExerciseNote {
  const exerciseKey = resolve(exercise);
  const existing = [...(notes ?? [])]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .find(
      (note) =>
        note.routineId === routineId &&
        resolveStoredKey(note.exerciseKey, resolve) === exerciseKey
    );
  return {
    id: existing?.id ?? newId(),
    routineId,
    exerciseKey,
    text: truncateText(text, EXERCISE_NOTE_MAX_LENGTH),
    updatedAt: now,
  };
}

/** Guarda (o sustituye por id) una nota en la lista. */
export function upsertExerciseNote(
  notes: ExerciseNote[] | undefined,
  note: ExerciseNote
): ExerciseNote[] {
  const list = notes ?? [];
  return list.some((n) => n.id === note.id)
    ? list.map((n) => (n.id === note.id ? note : n))
    : [...list, note];
}

/** Notas válidas de una copia o un fichero (descarta lo que no lo sea). */
export function sanitizeExerciseNotes(value: unknown): ExerciseNote[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (note): note is ExerciseNote =>
      !!note &&
      typeof note.id === 'string' &&
      typeof note.routineId === 'string' &&
      typeof note.exerciseKey === 'string' &&
      typeof note.text === 'string' &&
      typeof note.updatedAt === 'number'
  );
}
