import type { WorkoutAppData } from '../../types';
import { supabase } from '../supabase';
import { t } from '../i18n';
import { upsertTolerant } from './optionalColumns';
import { isNetworkError } from './errors';
import {
  cloudDayRow,
  cloudExerciseNoteRow,
  cloudExerciseRow,
  cloudRoutineRow,
  own,
} from './cloudRows';
import type { OwnedIds } from '../importIds';
import { clearOutbox } from '../db';
import {
  appDataToRows,
  rowsToAppData,
  DbRows,
  RoutineRow,
  WorkoutDayRow,
  ExerciseRow,
  WorkoutLogRow,
  ExerciseLogRow,
  LogSetRow,
  CardioEntryRow,
  CardioLogRow,
  ExerciseNoteRow,
  SETTING_ACTIVE_ROUTINE_ID,
  SETTING_SELECTED_ROUTINE_ID,
  SETTING_INITIALIZED,
} from '../db/mappers';

// Backup/restore completo contra las tablas espejo de Supabase (Fase 2).
// Reutiliza los mappers locales (AppData ↔ filas). A cada fila se le añade
// user_id (propietario, exigido por RLS), updated_at (epoch ms) y deleted=false.

const CHUNK = 500; // upsert por lotes para no pasarse del límite de payload
// Los ids van en la URL del filtro `in`: con uuid (36 caracteres) y los de las
// series (`uuid:orden`), 100 por lote deja la petición muy por debajo del límite.
const DELETE_CHUNK = 100;
const PAGE = 1000; // PostgREST no devuelve más de 1000 filas por consulta

async function upsertAll(
  table: string,
  rows: Record<string, unknown>[]
): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const error = await upsertTolerant(
      table,
      rows.slice(i, i + CHUNK),
      (chunk) => supabase.from(table).upsert(chunk)
    );
    // RLS: alguna fila ya existe en la nube y es de otra cuenta (datos del móvil
    // que se subieron con una cuenta anterior).
    if (error?.code === '42501') {
      throw new Error(
        t(
          'Algunos datos de este móvil pertenecen a otra cuenta y no se pueden subir a esta.'
        )
      );
    }
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

// Ids del usuario en una tabla (vivos, o todos). Ordenado por id: sin ORDER BY la paginación
// por rangos puede repetir y saltarse filas (el orden no está garantizado).
async function fetchIds(
  table: string,
  userId: string,
  includeDeleted = false
): Promise<string[]> {
  const ids: string[] = [];
  for (let from = 0; ; from += PAGE) {
    const mine = supabase.from(table).select('id').eq('user_id', userId);
    const { data, error } = await (includeDeleted
      ? mine
      : mine.eq('deleted', false)
    )
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    const page = data ?? [];
    for (const row of page) ids.push((row as { id: string }).id);
    if (page.length < PAGE) break;
  }
  return ids;
}

/**
 * Lo que ya es de la cuenta en la nube, también lo borrado: al importar un
 * fichero separa lo suyo de lo de otra cuenta (ver lib/importIds.ts). Con lo
 * borrado porque restaurar una copia propia tras "Borrar datos" debe conservar
 * los ids. Sin red lanza.
 */
export async function fetchOwnedIds(userId: string): Promise<OwnedIds> {
  const [routines, logs, notes] = await Promise.all(
    ['routines', 'workout_logs', 'exercise_notes'].map((table) =>
      fetchIds(table, userId, true)
    )
  );
  return {
    routines: new Set(routines),
    logs: new Set(logs),
    notes: new Set(notes),
  };
}

// Marca borrado en la nube todo lo que este backup NO sube. Sin esto la copia
// solo crece: las filas que ya no existen en local (series de un entreno
// editado, y sobre todo las series subidas con id aleatorio antes de la Fase 3)
// se quedan vivas y cada restauración las vuelve a bajar, duplicando el
// historial. Tombstone (no DELETE) para que el borrado llegue a los demás
// dispositivos por el pull incremental.
async function tombstoneMissing(
  table: string,
  rows: Record<string, unknown>[],
  userId: string,
  now: number
): Promise<void> {
  const keep = new Set(rows.map((row) => String(row.id)));
  const stale = (await fetchIds(table, userId)).filter((id) => !keep.has(id));
  for (let i = 0; i < stale.length; i += DELETE_CHUNK) {
    const { error } = await supabase
      .from(table)
      .update({ deleted: true, updated_at: now })
      .eq('user_id', userId)
      .in('id', stale.slice(i, i + DELETE_CHUNK));
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

// Sube TODO el estado local a la nube (adopción del estado anónimo tras crear
// cuenta, o backup manual) y deja la nube como ESPEJO EXACTO de local: upsert de
// lo que hay + tombstone de lo que sobra. Idempotente: reejecutar no duplica.
// Devuelve el instante estampado en las filas (updated_at), para fijar el cursor
// de sync sin volver a bajarse lo recién subido.
export async function backupToCloud(
  data: WorkoutAppData,
  userId: string
): Promise<number> {
  // Las rutinas ENLAZADAS (de otra persona) no se suben: sus ids son de su
  // dueño y la RLS las rechazaría, igual que en el sync (pushRoutineUpsert).
  // Sus entrenos sí: son tuyos y apuntan a ellas por referencia débil.
  const rows = appDataToRows({
    ...data,
    routines: data.routines.filter((routine) => !routine.linkedOwnerId),
  });
  const now = Date.now();
  const mine = <T extends object>(r: T) => own(r, userId, now);

  // El plan pasa por las mismas filas que el sync (lib/cloud/cloudRows.ts): sin
  // las columnas solo locales de la rutina (con ellas la copia fallaba entera)
  // y con los textos dentro de los topes de la nube.
  const tables: [string, Record<string, unknown>[]][] = [
    ['routines', rows.routines.map((r) => cloudRoutineRow(r, userId, now))],
    ['workout_days', rows.workoutDays.map((d) => cloudDayRow(d, userId, now))],
    ['exercises', rows.exercises.map((e) => cloudExerciseRow(e, userId, now))],
    ['workout_logs', rows.workoutLogs.map(mine)],
    ['exercise_logs', rows.exerciseLogs.map(mine)],
    ['log_sets', rows.logSets.map(mine)],
    ['cardio_logs', rows.cardioLogs.map(mine)],
  ];
  for (const [table, tableRows] of tables) {
    await upsertAll(table, tableRows);
    await tombstoneMissing(table, tableRows, userId, now);
  }
  // Entradas de cardio: tabla nueva. Si aún no existe en la nube, la copia
  // sigue valiendo (el texto de cardio_logs lleva el dato). Sin red, falla.
  try {
    const entryRows = (rows.cardioEntries ?? []).map(mine);
    await upsertAll('cardio_entries', entryRows);
    await tombstoneMissing('cardio_entries', entryRows, userId, now);
  } catch (error) {
    if (isNetworkError(error)) throw error;
    console.warn(
      'cardio_entries:',
      error instanceof Error ? error.message : error
    );
  }
  // Notas por rutina y ejercicio: tabla nueva, mismo trato.
  try {
    const noteRows = (rows.exerciseNotes ?? []).map((n) =>
      cloudExerciseNoteRow(n, userId, now)
    );
    await upsertAll('exercise_notes', noteRows);
    await tombstoneMissing('exercise_notes', noteRows, userId, now);
  } catch (error) {
    if (isNetworkError(error)) throw error;
    console.warn(
      'exercise_notes:',
      error instanceof Error ? error.message : error
    );
  }

  const active =
    rows.settings.find((s) => s.key === SETTING_ACTIVE_ROUTINE_ID)?.value ??
    null;
  const selected =
    rows.settings.find((s) => s.key === SETTING_SELECTED_ROUTINE_ID)?.value ??
    null;
  const { error } = await supabase.from('user_settings').upsert({
    user_id: userId,
    active_routine_id: active,
    selected_routine_id: selected,
    updated_at: now,
  });
  if (error) throw new Error(`user_settings: ${error.message}`);

  // El snapshot completo ya está en la nube: los deltas pendientes del outbox
  // (historial acumulado, posibles formatos viejos) quedan obsoletos y se
  // descartan para que el sync incremental arranque limpio.
  await clearOutbox();
  return now;
}

/**
 * ¿Tiene la cuenta rutinas o entrenos en la nube? null si no se ha podido saber
 * (sin red, sesión esperando a renovarse). Al entrar con datos sin cuenta en el
 * móvil (lib/spaces.ts): con la nube vacía se pasan a la cuenta sin preguntar.
 */
export async function accountHasCloudData(
  userId: string
): Promise<boolean | null> {
  try {
    for (const table of ['routines', 'workout_logs']) {
      const { data, error } = await supabase
        .from(table)
        .select('id')
        .eq('user_id', userId)
        .eq('deleted', false)
        .limit(1);
      if (error) return null;
      if (data?.length) return true;
    }
    return false;
  } catch {
    return null;
  }
}

// Descarga todo lo del usuario y lo reconstruye como AppData (para reemplazar el
// estado local al restaurar en un dispositivo nuevo). Ignora los tombstones.
export async function restoreFromCloud(
  userId: string
): Promise<WorkoutAppData> {
  // PostgREST limita cada consulta a 1000 filas → hay que PAGINAR o el restore
  // trunca (con semanas de historial, log_sets pasa de 1000 y se pierden series).
  // La paginación va ORDENADA POR ID: sin ORDER BY el orden entre consultas no
  // está garantizado y una misma fila puede caer en dos páginas (duplicando
  // series) mientras otra se pierde. Además, las columnas bigint
  // (created_at/updated_at) llegan como STRING (para no perder precisión); se
  // reconvierten a número o la lógica de semanas se rompe.
  const fetchTable = async (
    table: string
  ): Promise<Record<string, unknown>[]> => {
    const byId = new Map<string, Record<string, unknown>>();
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('user_id', userId)
        .eq('deleted', false)
        .order('id', { ascending: true })
        .range(from, from + PAGE - 1);
      if (error) throw new Error(`${table}: ${error.message}`);
      const page = data ?? [];
      for (const r of page) {
        byId.set(String(r.id), {
          ...r,
          ...(r.created_at != null ? { created_at: Number(r.created_at) } : {}),
          ...(r.updated_at != null ? { updated_at: Number(r.updated_at) } : {}),
        });
      }
      if (page.length < PAGE) break;
    }
    return [...byId.values()];
  };

  const [
    routines,
    workoutDays,
    exercises,
    workoutLogs,
    exerciseLogs,
    logSets,
    cardioLogs,
  ] = await Promise.all([
    fetchTable('routines'),
    fetchTable('workout_days'),
    fetchTable('exercises'),
    fetchTable('workout_logs'),
    fetchTable('exercise_logs'),
    fetchTable('log_sets'),
    fetchTable('cardio_logs'),
  ]);
  // Tolerante, como en el backup: sin la tabla, el cardio sale de su texto. Sin
  // red no: la restauración falla entera en vez de dar por buena una a medias.
  const cardioEntries = await fetchTable('cardio_entries').catch((e) => {
    if (isNetworkError(e)) throw e;
    return [];
  });
  const exerciseNotes = await fetchTable('exercise_notes').catch((e) => {
    if (isNetworkError(e)) throw e;
    return [];
  });

  const { data: us } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  const settings: { key: string; value: string }[] = [
    { key: SETTING_INITIALIZED, value: '1' },
  ];
  if (us?.active_routine_id)
    settings.push({
      key: SETTING_ACTIVE_ROUTINE_ID,
      value: us.active_routine_id,
    });
  if (us?.selected_routine_id)
    settings.push({
      key: SETTING_SELECTED_ROUTINE_ID,
      value: us.selected_routine_id,
    });

  const rows: DbRows = {
    settings,
    routines: routines as unknown as RoutineRow[],
    workoutDays: workoutDays as unknown as WorkoutDayRow[],
    exercises: exercises as unknown as ExerciseRow[],
    workoutLogs: workoutLogs as unknown as WorkoutLogRow[],
    exerciseLogs: exerciseLogs as unknown as ExerciseLogRow[],
    logSets: logSets as unknown as LogSetRow[],
    cardioLogs: cardioLogs as unknown as CardioLogRow[],
    cardioEntries: cardioEntries as unknown as CardioEntryRow[],
    exerciseNotes: exerciseNotes as unknown as ExerciseNoteRow[],
  };
  return rowsToAppData(rows);
}
