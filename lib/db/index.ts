import { Platform } from 'react-native';
import {
  ExerciseNote,
  WorkoutAppData,
  WorkoutDay,
  WorkoutLog,
  WorkoutRoutine,
} from '../../types';
import {
  CardioEntryRow,
  CardioLogRow,
  DbRows,
  ExerciseLogRow,
  ExerciseNoteRow,
  ExerciseRow,
  LogSetRow,
  RoutineRow,
  SETTING_ACTIVE_ROUTINE_ID,
  SETTING_SELECTED_ROUTINE_ID,
  SETTING_INITIALIZED,
  SettingRow,
  WorkoutDayRow,
  WorkoutLogRow,
  appDataToRows,
  dayToRows,
  exerciseNoteToRow,
  logToRows,
  routineToRows,
  rowsToAppData,
} from './mappers';
import { SCHEMA_SQL, SCHEMA_VERSION } from './schema';
import { CARDIO_ONLY_DAY_ID, cardioEntriesFromRaw } from '../cardio';
import { generateId } from '../utils';
import { seedRestDuration } from '../restTimerStore';
import { getSpaceFile } from '../dataSpace';

// Entidades que se sincronizan con la nube (sync artesanal, Fase 1). El sync
// (Fase 3) vacía sync_outbox; aquí solo se encolan las operaciones.
type SyncEntity =
  | 'routine'
  | 'workout_day'
  | 'workout_log'
  | 'settings'
  | 'exercise_note'
  // Borrar todo lo de la cuenta en la nube (borrar datos o reemplazarlos).
  | 'wipe';
type SyncOp = 'upsert' | 'delete';

// Encola una operación en sync_outbox dentro de la MISMA transacción que la
// escritura, para que el cambio y su registro de sync sean atómicos. `payload`
// es el snapshot JSON de la entidad (null en delete).
function enqueueOutbox(
  runner: SQLiteRunner,
  entity: SyncEntity,
  entityId: string,
  op: SyncOp,
  payload: string | null
): Promise<unknown> {
  return runner.runAsync(
    'INSERT INTO sync_outbox (id, entity, entity_id, op, payload, updated_at, attempts) VALUES (?, ?, ?, ?, ?, ?, 0)',
    [generateId(), entity, entityId, op, payload, Date.now()]
  );
}

type SQLiteDatabase = import('expo-sqlite').SQLiteDatabase;
type SQLiteBindParams = import('expo-sqlite').SQLiteBindParams;
type SQLiteStatement = import('expo-sqlite').SQLiteStatement;

// Subconjunto async común a la BD y al objeto de transacción exclusiva.
interface SQLiteRunner {
  execAsync(source: string): Promise<unknown>;
  runAsync(source: string, params: SQLiteBindParams): Promise<unknown>;
}

// Para inserciones masivas: prepara el statement una vez y lo reutiliza.
interface SQLiteBulkRunner {
  prepareAsync(source: string): Promise<SQLiteStatement>;
}

// Inserta muchas filas reutilizando un ÚNICO prepared statement por tabla.
// La importación completa mueve ~3000 filas: con runAsync (que prepara y
// finaliza un statement por fila) el aluvión de finalize hacía fallar la
// transacción en nativo ("NativeStatement.finalizeAsync()"), abortando la
// importación entera. Un statement por tabla baja de miles de finalize a uno.
async function bulkInsert<T>(
  runner: SQLiteBulkRunner,
  sql: string,
  rows: readonly T[],
  toParams: (row: T) => SQLiteBindParams
): Promise<void> {
  if (!rows.length) {
    return;
  }
  const statement = await runner.prepareAsync(sql);
  try {
    for (const row of rows) {
      await statement.executeAsync(toParams(row));
    }
  } finally {
    await statement.finalizeAsync();
  }
}

// El fichero es el del espacio de datos abierto (lib/dataSpace.ts): uno por
// cuenta que ha entrado en el móvil y otro sin cuenta. `dbFile` es el que está
// abierto (o abriéndose) en `dbPromise`.
let dbPromise: Promise<SQLiteDatabase> | null = null;
let dbFile: string | null = null;

/**
 * Suelta la BD abierta y la cierra. Lo siguiente que pida `getDb` abre el
 * fichero del espacio que haya entonces. Quien cambia de espacio (lib/spaces.ts)
 * espera antes a las escrituras y al sync en curso.
 */
export async function closeDb(): Promise<void> {
  const open = dbPromise;
  dbPromise = null;
  dbFile = null;
  if (!open) return;
  try {
    await (await open).closeAsync();
  } catch (error) {
    console.error('Error cerrando la BD:', error);
  }
}

/** Borra el fichero de un espacio que ya no es de nadie (no el abierto). */
export async function deleteDbFile(file: string): Promise<void> {
  if (Platform.OS === 'web' || file === dbFile) return;
  try {
    const SQLite = require('expo-sqlite') as typeof import('expo-sqlite');
    await SQLite.deleteDatabaseAsync(file);
  } catch (error) {
    console.error('Error borrando la BD de un espacio:', error);
  }
}

// Migración v7 (ver getDb): lee el descanso que tenía la rutina activa y lo
// deja como ajuste de la persona. Si no había ninguno, no toca nada y el
// ajuste se queda en su valor por defecto. Nunca puede tumbar la apertura de
// la BD: un fallo aquí solo pierde la semilla.
async function seedRestDurationFromRoutines(db: SQLiteDatabase): Promise<void> {
  try {
    const active = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM settings WHERE key = ?',
      [SETTING_ACTIVE_ROUTINE_ID]
    );
    const row =
      (active?.value
        ? await db.getFirstAsync<{ timer_duration: number | null }>(
            'SELECT timer_duration FROM routines WHERE id = ? AND timer_duration > 0',
            [active.value]
          )
        : null) ??
      (await db.getFirstAsync<{ timer_duration: number | null }>(
        'SELECT timer_duration FROM routines WHERE timer_duration > 0 ORDER BY created_at DESC'
      ));
    if (row?.timer_duration) seedRestDuration(row.timer_duration);
  } catch {}
}

// Rellena cardio_entries para los cardios que aún no tienen filas (migración
// v9). Idempotente: los ids son deterministas y se inserta con OR IGNORE.
async function backfillCardioEntries(db: SQLiteDatabase): Promise<void> {
  try {
    const cardios = await db.getAllAsync<CardioLogRow>(
      'SELECT * FROM cardio_logs WHERE id NOT IN (SELECT DISTINCT cardio_logs_id FROM cardio_entries)'
    );
    if (!cardios.length) return;
    await db.withTransactionAsync(async () => {
      for (const cardio of cardios) {
        const entries = cardioEntriesFromRaw(cardio.raw_input);
        for (let i = 0; i < entries.length; i++) {
          await insertCardioEntry(
            db,
            {
              id: `${cardio.id}:${i + 1}`,
              cardio_logs_id: cardio.id,
              workout_logs_id: cardio.workout_logs_id,
              entry_order: i + 1,
              ...entries[i],
            },
            'INSERT OR IGNORE'
          );
        }
      }
    });
  } catch (error) {
    // No es grave: sin filas, el cardio se sigue leyendo de su texto.
    console.error('Error rellenando cardio_entries:', error);
  }
}

// require perezoso: en web este módulo puede importarse (storage.ts) pero
// nunca debe ejecutar expo-sqlite, que no está soportado en web en SDK 51.
function getDb(): Promise<SQLiteDatabase> {
  if (!dbPromise) {
    const file = getSpaceFile();
    dbFile = file;
    const opening = (async () => {
      const SQLite = require('expo-sqlite') as typeof import('expo-sqlite');
      const db = await SQLite.openDatabaseAsync(file);
      // `busy_timeout`: con la BD ocupada, esperar en vez de fallar (por
      // defecto expo-sqlite no espera nada).
      await db.execAsync(
        'PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;'
      );
      const versionRow = await db.getFirstAsync<{ user_version: number }>(
        'PRAGMA user_version'
      );
      if ((versionRow?.user_version ?? 0) < SCHEMA_VERSION) {
        await db.execAsync(SCHEMA_SQL);
        // Migraciones incrementales para BD ya existentes: SCHEMA_SQL solo crea
        // tablas que faltan (CREATE IF NOT EXISTS), no altera las existentes.
        // ADD COLUMN falla si la columna ya existe (instalación nueva): se
        // ignora ese error para que sea idempotente.
        try {
          await db.execAsync(
            'ALTER TABLE workout_logs ADD COLUMN starts_new_week INTEGER NOT NULL DEFAULT 0'
          );
        } catch {}
        try {
          await db.execAsync(
            'ALTER TABLE workout_logs ADD COLUMN cardio_only INTEGER NOT NULL DEFAULT 0'
          );
        } catch {}
        try {
          await db.execAsync(
            'ALTER TABLE workout_logs ADD COLUMN is_deload INTEGER NOT NULL DEFAULT 0'
          );
        } catch {}
        try {
          await db.execAsync(
            'ALTER TABLE exercises ADD COLUMN catalog_id TEXT'
          );
        } catch {}
        // v4 (sync): updated_at en las tablas de dominio que no lo tenían.
        // workout_logs ya lo trae; sync_outbox se crea vía SCHEMA_SQL (IF NOT EXISTS).
        for (const table of [
          'routines',
          'workout_days',
          'exercises',
          'exercise_logs',
          'log_sets',
          'cardio_logs',
        ]) {
          try {
            await db.execAsync(
              `ALTER TABLE ${table} ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0`
            );
          } catch {}
        }
        // v5 (comunidad) + v6 (`source_owner_id`, el autor de una copia):
        // procedencia de una rutina traída del tablón. Solo local: la tabla
        // espejo de la nube no tiene estas columnas.
        for (const column of [
          'linked_owner_id TEXT',
          'source_routine_id TEXT',
          'source_author TEXT',
          'source_owner_id TEXT',
        ]) {
          try {
            await db.execAsync(`ALTER TABLE routines ADD COLUMN ${column}`);
          } catch {}
        }
        // v7: el descanso entre series pasa de cada rutina a un ajuste de la
        // persona. Se siembra con el que tenía la rutina activa (o, si no, la
        // primera que lo tuviera) para no cambiarle el descanso a nadie. La
        // columna `timer_duration` se queda (SQLite no la borra barato) y a
        // partir de aquí se escribe null.
        await seedRestDurationFromRoutines(db);
        // v8: nota de la SESIÓN (distinta de las notas por ejercicio). Explica
        // los datos raros del día al revisar el histórico.
        try {
          await db.execAsync('ALTER TABLE workout_logs ADD COLUMN notes TEXT');
        } catch {}
        // v9: el cardio pasa a una fila por entrada (cardio_entries, creada por
        // SCHEMA_SQL). Se rellena una vez con el histórico, troceando su texto.
        await backfillCardioEntries(db);
        // v10: ejercicio del catálogo en cada apunte del historial (identidad
        // del ejercicio, ver lib/exerciseIdentity.ts). Nullable: lo anterior
        // se queda a NULL y se resuelve por el nombre.
        try {
          await db.execAsync(
            'ALTER TABLE exercise_logs ADD COLUMN catalog_id TEXT'
          );
        } catch {}
        // v11: serie extra (de más sobre el objetivo), que no puntúa en la
        // mejora. Anulable (la bajada de una nube sin la columna trae NULL); lo
        // anterior se queda a NULL, que se lee como "no es extra".
        try {
          await db.execAsync(
            'ALTER TABLE log_sets ADD COLUMN is_extra INTEGER'
          );
        } catch {}
        // v12: notas por rutina y ejercicio (exercise_notes, creada por
        // SCHEMA_SQL). Las viejas por entreno se quedan donde están y se leen
        // juntas mientras no haya nota nueva (ver lib/exerciseNotes.ts).
        // v13: días archivados (salieron del plan con entrenamientos, ver
        // lib/routines.ts `archiveDay`). Anulable: lo anterior queda a NULL,
        // que se lee como "del plan".
        try {
          await db.execAsync(
            'ALTER TABLE workout_days ADD COLUMN archived INTEGER'
          );
        } catch {}
        await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
      }
      return db;
    })();
    dbPromise = opening;
    // Una apertura fallida no se guarda: la siguiente petición vuelve a abrir.
    opening.catch(() => {
      if (dbPromise !== opening) return;
      dbPromise = null;
      dbFile = null;
    });
  }
  return dbPromise;
}

// --- Inserciones por fila (orden de inserción = orden de dependencia FK) ---

function insertExercise(
  runner: SQLiteRunner,
  row: ExerciseRow
): Promise<unknown> {
  return runner.runAsync(
    'INSERT INTO exercises (id, workout_days_id, name, exercise_order, target_reps, target_sets, catalog_id, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      row.id,
      row.workout_days_id,
      row.name,
      row.exercise_order,
      row.target_reps,
      row.target_sets,
      row.catalog_id,
      Date.now(),
    ]
  );
}

function insertWorkoutLog(
  runner: SQLiteRunner,
  row: WorkoutLogRow
): Promise<unknown> {
  return runner.runAsync(
    'INSERT INTO workout_logs (id, routines_id, workout_days_id, date, created_at, updated_at, starts_new_week, cardio_only, is_deload, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      row.id,
      row.routines_id,
      row.workout_days_id,
      row.date,
      row.created_at,
      row.updated_at,
      row.starts_new_week,
      row.cardio_only,
      row.is_deload,
      row.notes,
    ]
  );
}

function insertExerciseLog(
  runner: SQLiteRunner,
  row: ExerciseLogRow
): Promise<unknown> {
  return runner.runAsync(
    'INSERT INTO exercise_logs (id, workout_logs_id, exercises_id, exercise_name, catalog_id, exercise_order, raw_input, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      row.id,
      row.workout_logs_id,
      row.exercises_id,
      row.exercise_name,
      row.catalog_id ?? null,
      row.exercise_order,
      row.raw_input,
      row.notes,
      row.created_at,
      Date.now(),
    ]
  );
}

function insertLogSet(runner: SQLiteRunner, row: LogSetRow): Promise<unknown> {
  return runner.runAsync(
    'INSERT INTO log_sets (id, exercise_logs_id, set_order, weight, reps, is_extra, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [
      row.id,
      row.exercise_logs_id,
      row.set_order,
      row.weight,
      row.reps,
      row.is_extra ?? 0,
      Date.now(),
    ]
  );
}

function insertCardioLog(
  runner: SQLiteRunner,
  row: CardioLogRow
): Promise<unknown> {
  return runner.runAsync(
    'INSERT INTO cardio_logs (id, workout_logs_id, type, raw_input, duration, distance, pace, notes, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      row.id,
      row.workout_logs_id,
      row.type,
      row.raw_input,
      row.duration,
      row.distance,
      row.pace,
      row.notes,
      Date.now(),
    ]
  );
}

// OR REPLACE por defecto: los ids son deterministas (`cardioId:orden`) y una
// fila huérfana de un borrado anterior no debe bloquear la inserción.
function insertCardioEntry(
  runner: SQLiteRunner,
  row: CardioEntryRow,
  verb: 'INSERT OR REPLACE' | 'INSERT OR IGNORE' = 'INSERT OR REPLACE'
): Promise<unknown> {
  return runner.runAsync(
    `${verb} INTO cardio_entries (id, cardio_logs_id, workout_logs_id, entry_order, discipline, label, minutes, speed, incline, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      row.id,
      row.cardio_logs_id,
      row.workout_logs_id,
      row.entry_order,
      row.discipline,
      row.label,
      row.minutes,
      row.speed,
      row.incline,
      Date.now(),
    ]
  );
}

async function insertLogRows(
  runner: SQLiteRunner,
  log: WorkoutLog
): Promise<void> {
  const rows = logToRows(log);
  await insertWorkoutLog(runner, rows.log);
  for (const exerciseLog of rows.exerciseLogs) {
    await insertExerciseLog(runner, exerciseLog);
  }
  for (const set of rows.logSets) {
    await insertLogSet(runner, set);
  }
  if (rows.cardio) {
    await insertCardioLog(runner, rows.cardio);
  }
  for (const entry of rows.cardioEntries) {
    await insertCardioEntry(runner, entry);
  }
}

// --- Lectura ---

/**
 * Lo guardado en la BD; null SOLO si está sin estrenar. Si no se puede leer,
 * lanza: quien recibe null siembra datos vacíos encima (ver loadAppData).
 */
export async function loadAppDataFromDb(): Promise<WorkoutAppData | null> {
  const db = await getDb();

  const settings = await db.getAllAsync<SettingRow>(
    'SELECT key, value FROM settings'
  );
  if (!settings.some((setting) => setting.key === SETTING_INITIALIZED)) {
    // Sin la marca pero con datos no está sin estrenar: se leen.
    const { routines, logs } = await dbCountUserData();
    if (routines === 0 && logs === 0) return null;
  }

  // Las siete tablas se piden A LA VEZ: son lecturas independientes y en
  // secuencia sumaban siete idas y vueltas al hilo nativo, que es lo que el
  // arranque espera con el splash puesto (la hidratación no puede empezar a
  // pintar hasta tenerlas todas).
  const [
    routines,
    workoutDays,
    exercises,
    workoutLogs,
    exerciseLogs,
    logSets,
    cardioLogs,
    cardioEntries,
    exerciseNotes,
  ] = await Promise.all([
    db.getAllAsync<RoutineRow>('SELECT * FROM routines'),
    db.getAllAsync<WorkoutDayRow>('SELECT * FROM workout_days'),
    db.getAllAsync<ExerciseRow>('SELECT * FROM exercises'),
    db.getAllAsync<WorkoutLogRow>('SELECT * FROM workout_logs'),
    db.getAllAsync<ExerciseLogRow>('SELECT * FROM exercise_logs'),
    db.getAllAsync<LogSetRow>('SELECT * FROM log_sets'),
    db.getAllAsync<CardioLogRow>('SELECT * FROM cardio_logs'),
    db.getAllAsync<CardioEntryRow>('SELECT * FROM cardio_entries'),
    db.getAllAsync<ExerciseNoteRow>('SELECT * FROM exercise_notes'),
  ]);

  const rows: DbRows = {
    settings,
    routines,
    workoutDays,
    exercises,
    workoutLogs,
    exerciseLogs,
    logSets,
    cardioLogs,
    cardioEntries,
    exerciseNotes,
  };

  return rowsToAppData(rows);
}

// --- Escritura completa (importación, migración legacy, seed inicial) ---

export async function saveAppDataToDb(data: WorkoutAppData): Promise<void> {
  const db = await getDb();
  const rows = appDataToRows(data);

  await db.withExclusiveTransactionAsync(async (txn) => {
    // Borrado explícito tabla a tabla (hijos antes que padres). NO depender de
    // ON DELETE CASCADE: withExclusiveTransactionAsync abre una conexión nueva
    // que NO tiene PRAGMA foreign_keys = ON (solo se aplica a la principal en
    // getDb), así que la cascada no se dispara. Si solo borrásemos
    // routines/workout_logs quedarían huérfanos en workout_days/exercises/...
    // y al reinsertar con los mismos IDs saltaría un UNIQUE/PK constraint
    // (que aflora enmascarado como "NativeStatement.finalizeAsync() rejected").
    await txn.execAsync(
      'DELETE FROM cardio_entries;' +
        'DELETE FROM cardio_logs;' +
        'DELETE FROM log_sets;' +
        'DELETE FROM exercise_logs;' +
        'DELETE FROM workout_logs;' +
        'DELETE FROM exercises;' +
        'DELETE FROM workout_days;' +
        'DELETE FROM routines;' +
        'DELETE FROM exercise_notes;' +
        'DELETE FROM settings;'
    );

    await bulkInsert(
      txn,
      'INSERT INTO settings (key, value) VALUES (?, ?)',
      rows.settings,
      (row) => [row.key, row.value]
    );
    await bulkInsert(
      txn,
      'INSERT INTO routines (id, name, description, timer_duration, created_at, linked_owner_id, source_routine_id, source_author, source_owner_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      rows.routines,
      (row) => [
        row.id,
        row.name,
        row.description,
        row.timer_duration,
        row.created_at,
        row.linked_owner_id,
        row.source_routine_id,
        row.source_author,
        row.source_owner_id,
      ]
    );
    await bulkInsert(
      txn,
      'INSERT INTO workout_days (id, routines_id, day_number, name, emoji, description, archived) VALUES (?, ?, ?, ?, ?, ?, ?)',
      rows.workoutDays,
      (row) => [
        row.id,
        row.routines_id,
        row.day_number,
        row.name,
        row.emoji,
        row.description,
        row.archived ?? 0,
      ]
    );
    await bulkInsert(
      txn,
      'INSERT INTO exercises (id, workout_days_id, name, exercise_order, target_reps, target_sets, catalog_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      rows.exercises,
      (row) => [
        row.id,
        row.workout_days_id,
        row.name,
        row.exercise_order,
        row.target_reps,
        row.target_sets,
        row.catalog_id,
      ]
    );
    await bulkInsert(
      txn,
      'INSERT INTO workout_logs (id, routines_id, workout_days_id, date, created_at, updated_at, starts_new_week, cardio_only, is_deload, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      rows.workoutLogs,
      (row) => [
        row.id,
        row.routines_id,
        row.workout_days_id,
        row.date,
        row.created_at,
        row.updated_at,
        row.starts_new_week,
        row.cardio_only,
        row.is_deload,
        row.notes,
      ]
    );
    await bulkInsert(
      txn,
      'INSERT INTO exercise_logs (id, workout_logs_id, exercises_id, exercise_name, catalog_id, exercise_order, raw_input, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      rows.exerciseLogs,
      (row) => [
        row.id,
        row.workout_logs_id,
        row.exercises_id,
        row.exercise_name,
        row.catalog_id ?? null,
        row.exercise_order,
        row.raw_input,
        row.notes,
        row.created_at,
      ]
    );
    await bulkInsert(
      txn,
      'INSERT INTO log_sets (id, exercise_logs_id, set_order, weight, reps, is_extra) VALUES (?, ?, ?, ?, ?, ?)',
      rows.logSets,
      (row) => [
        row.id,
        row.exercise_logs_id,
        row.set_order,
        row.weight,
        row.reps,
        row.is_extra ?? 0,
      ]
    );
    await bulkInsert(
      txn,
      'INSERT INTO cardio_logs (id, workout_logs_id, type, raw_input, duration, distance, pace, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      rows.cardioLogs,
      (row) => [
        row.id,
        row.workout_logs_id,
        row.type,
        row.raw_input,
        row.duration,
        row.distance,
        row.pace,
        row.notes,
      ]
    );
    await bulkInsert(
      txn,
      'INSERT OR REPLACE INTO cardio_entries (id, cardio_logs_id, workout_logs_id, entry_order, discipline, label, minutes, speed, incline) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      rows.cardioEntries ?? [],
      (row) => [
        row.id,
        row.cardio_logs_id,
        row.workout_logs_id,
        row.entry_order,
        row.discipline,
        row.label,
        row.minutes,
        row.speed,
        row.incline,
      ]
    );
    await bulkInsert(
      txn,
      'INSERT OR REPLACE INTO exercise_notes (id, routines_id, exercise_key, text, updated_at) VALUES (?, ?, ?, ?, ?)',
      rows.exerciseNotes ?? [],
      (row) => [
        row.id,
        row.routines_id,
        row.exercise_key,
        row.text,
        row.updated_at,
      ]
    );
  });
}

// Deja la BD vacía pero inicializada: tras vaciar, una rutina creada antes de
// reiniciar persiste (la marca initialized impide resucitar la seed).
// `wipeCloud` (espacio de una cuenta): encola además el borrado de todo en su
// nube, en la misma transacción. Sin eso el móvil quedaba vacío, la nube y los
// demás dispositivos intactos, y lo borrado volvía al reinstalar o entrar en
// otro móvil.
export async function clearAppDataInDb(
  options: { wipeCloud?: boolean } = {}
): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    // Borrado explícito: la cascada no aplica en esta conexión (ver saveAppDataToDb).
    await txn.execAsync(
      'DELETE FROM cardio_entries;' +
        'DELETE FROM cardio_logs;' +
        'DELETE FROM log_sets;' +
        'DELETE FROM exercise_logs;' +
        'DELETE FROM workout_logs;' +
        'DELETE FROM exercises;' +
        'DELETE FROM workout_days;' +
        'DELETE FROM routines;' +
        'DELETE FROM exercise_notes;' +
        'DELETE FROM settings;'
    );
    await txn.runAsync('INSERT INTO settings (key, value) VALUES (?, ?)', [
      SETTING_INITIALIZED,
      '1',
    ]);
    if (options.wipeCloud) {
      await enqueueCloudWipe(txn, WIPE_CLEAR);
      await enqueueSettings(txn, null, null);
    }
  });
}

// Borrado de TODO lo de la cuenta en la nube (ver pushCloudWipe en
// lib/cloud/sync.ts). Va por la cola como cualquier cambio: sin red espera, y
// lo que se encole detrás sube después. Se borra lo que haya en la nube, también
// lo que este móvil aún no había bajado; el payload solo dice por qué: con
// "Borrar datos" (`WIPE_CLEAR`) los demás móviles sueltan además sus rutinas
// enlazadas, que no están en la nube. Lo que hubiera en la cola
// se tira: ya no vale (todo se borra, o se vuelve a encolar detrás), y una
// entrada de antes que fallara una vez se reintentaría DESPUÉS del borrado y
// devolvería a la nube algo borrado.
export const WIPE_CLEAR = 'clear';
const WIPE_REPLACE = 'replace';

async function enqueueCloudWipe(
  runner: SQLiteRunner,
  reason: string
): Promise<void> {
  await runner.runAsync('DELETE FROM sync_outbox', []);
  await enqueueOutbox(runner, 'wipe', 'all', 'delete', reason);
}

/** Ids de las rutinas enlazadas de Comunidad que hay en este móvil. */
export async function dbLinkedRoutineIds(): Promise<string[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM routines WHERE linked_owner_id IS NOT NULL'
  );
  return rows.map((row) => row.id);
}

// --- Escrituras granulares (fase 2) ---

// Upsert que preserva la identidad de la rutina y de los días que perduran,
// para no romper (SET NULL) las referencias del historial a ellos. Solo los
// días realmente eliminados nulifican su referencia en los logs.
export async function dbUpsertRoutine(routine: WorkoutRoutine): Promise<void> {
  const db = await getDb();
  const { routine: routineRow, days } = routineToRows(routine);

  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      `INSERT INTO routines (id, name, description, timer_duration, created_at, updated_at, linked_owner_id, source_routine_id, source_author, source_owner_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         description = excluded.description,
         timer_duration = excluded.timer_duration,
         created_at = excluded.created_at,
         updated_at = excluded.updated_at,
         linked_owner_id = excluded.linked_owner_id,
         source_routine_id = excluded.source_routine_id,
         source_author = excluded.source_author,
         source_owner_id = excluded.source_owner_id`,
      [
        routineRow.id,
        routineRow.name,
        routineRow.description,
        routineRow.timer_duration,
        routineRow.created_at,
        Date.now(),
        routineRow.linked_owner_id,
        routineRow.source_routine_id,
        routineRow.source_author,
        routineRow.source_owner_id,
      ]
    );

    // Eliminar días que ya no existen en la rutina. Sus ejercicios se borran
    // explícitamente antes (sin FK on en esta conexión no hay cascada).
    const keepIds = days.map((day) => day.id);
    if (keepIds.length) {
      const placeholders = keepIds.map(() => '?').join(', ');
      await txn.runAsync(
        `DELETE FROM exercises WHERE workout_days_id IN (
           SELECT id FROM workout_days WHERE routines_id = ? AND id NOT IN (${placeholders}))`,
        [routine.id, ...keepIds]
      );
      await txn.runAsync(
        `DELETE FROM workout_days WHERE routines_id = ? AND id NOT IN (${placeholders})`,
        [routine.id, ...keepIds]
      );
    } else {
      await txn.runAsync(
        'DELETE FROM exercises WHERE workout_days_id IN (SELECT id FROM workout_days WHERE routines_id = ?)',
        [routine.id]
      );
      await txn.runAsync('DELETE FROM workout_days WHERE routines_id = ?', [
        routine.id,
      ]);
    }

    for (const day of routine.days) {
      await upsertDayWithExercises(txn, routine.id, day);
    }
    for (const day of routine.archivedDays ?? []) {
      await upsertDayWithExercises(txn, routine.id, day, true);
    }

    // Una rutina ENLAZADA es de otra persona: sus ids ya existen en la nube a
    // nombre de su dueño, así que subirla como propia chocaría contra la RLS.
    // Vive solo en este dispositivo (los entrenamientos que registres en ella
    // sí se sincronizan, son tuyos).
    if (!routine.linkedOwnerId) {
      await enqueueOutbox(
        txn,
        'routine',
        routine.id,
        'upsert',
        JSON.stringify(routine)
      );
    }
  });
}

async function upsertDayWithExercises(
  runner: SQLiteRunner,
  routineId: string,
  day: WorkoutDay,
  archived = false
): Promise<void> {
  const { day: dayRow, exercises } = dayToRows(routineId, day, archived);

  await runner.runAsync(
    `INSERT INTO workout_days (id, routines_id, day_number, name, emoji, description, archived, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       routines_id = excluded.routines_id,
       day_number = excluded.day_number,
       name = excluded.name,
       emoji = excluded.emoji,
       description = excluded.description,
       archived = excluded.archived,
       updated_at = excluded.updated_at`,
    [
      dayRow.id,
      dayRow.routines_id,
      dayRow.day_number,
      dayRow.name,
      dayRow.emoji,
      dayRow.description,
      dayRow.archived ?? 0,
      Date.now(),
    ]
  );

  // Los ejercicios no tienen FK entrante (exercises_id del historial es ref
  // débil), así que se reemplazan en bloque sin efectos colaterales.
  await runner.runAsync('DELETE FROM exercises WHERE workout_days_id = ?', [
    day.id,
  ]);
  for (const exercise of exercises) {
    await insertExercise(runner, exercise);
  }
}

// Entrenos de fuerza (no el cardio suelto, que lleva la rutina activa de ese
// día pero no es suyo): los que se van al borrar una rutina.
const STRENGTH_LOG_SQL = `cardio_only = 0 AND (workout_days_id IS NULL OR workout_days_id <> '${CARDIO_ONLY_DAY_ID}')`;
const STRENGTH_LOG_SQL_WL = `wl.cardio_only = 0 AND (wl.workout_days_id IS NULL OR wl.workout_days_id <> '${CARDIO_ONLY_DAY_ID}')`;

// Borra la rutina y su historial asociado (igual que el reducer).
export async function dbDeleteRoutine(routineId: string): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    // Borrado explícito de hijos (sin cascada en esta conexión): historial y
    // plan de la rutina, hijos antes que padres.
    await txn.runAsync(
      `DELETE FROM log_sets WHERE exercise_logs_id IN (
         SELECT el.id FROM exercise_logs el
         JOIN workout_logs wl ON el.workout_logs_id = wl.id
         WHERE wl.routines_id = ? AND ${STRENGTH_LOG_SQL_WL})`,
      [routineId]
    );
    await txn.runAsync(
      `DELETE FROM exercise_logs WHERE workout_logs_id IN (SELECT id FROM workout_logs WHERE routines_id = ? AND ${STRENGTH_LOG_SQL})`,
      [routineId]
    );
    await txn.runAsync(
      `DELETE FROM cardio_entries WHERE workout_logs_id IN (SELECT id FROM workout_logs WHERE routines_id = ? AND ${STRENGTH_LOG_SQL})`,
      [routineId]
    );
    await txn.runAsync(
      `DELETE FROM cardio_logs WHERE workout_logs_id IN (SELECT id FROM workout_logs WHERE routines_id = ? AND ${STRENGTH_LOG_SQL})`,
      [routineId]
    );
    await txn.runAsync(
      `DELETE FROM workout_logs WHERE routines_id = ? AND ${STRENGTH_LOG_SQL}`,
      [routineId]
    );
    await txn.runAsync(
      'DELETE FROM exercises WHERE workout_days_id IN (SELECT id FROM workout_days WHERE routines_id = ?)',
      [routineId]
    );
    await txn.runAsync('DELETE FROM workout_days WHERE routines_id = ?', [
      routineId,
    ]);
    await txn.runAsync('DELETE FROM routines WHERE id = ?', [routineId]);
    // Las notas de sus ejercicios se van con ella (en la nube, al subir el
    // borrado de la rutina: pushRoutineDelete).
    await txn.runAsync('DELETE FROM exercise_notes WHERE routines_id = ?', [
      routineId,
    ]);
    await enqueueOutbox(txn, 'routine', routineId, 'delete', null);
  });
}

export async function dbUpdateDay(
  routineId: string,
  day: WorkoutDay
): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await upsertDayWithExercises(txn, routineId, day);
    // El día por sí solo no lleva su routines_id (lo necesita la tabla espejo de
    // la nube), así que el snapshot del outbox guarda ambos.
    await enqueueOutbox(
      txn,
      'workout_day',
      day.id,
      'upsert',
      JSON.stringify({ routineId, day })
    );
  });
}

// Reemplazo atómico de un log: borrar por id (cascade hijos) + reinsertar.
export async function dbUpsertWorkoutLog(log: WorkoutLog): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    // Borrado explícito de hijos: sin FK on en esta conexión no hay cascada,
    // y reinsertar el log con sus mismos exercise_logs/cardio chocaría en PK.
    await txn.runAsync(
      'DELETE FROM log_sets WHERE exercise_logs_id IN (SELECT id FROM exercise_logs WHERE workout_logs_id = ?)',
      [log.id]
    );
    await txn.runAsync('DELETE FROM exercise_logs WHERE workout_logs_id = ?', [
      log.id,
    ]);
    await txn.runAsync(
      'DELETE FROM cardio_entries WHERE workout_logs_id = ? OR cardio_logs_id = ?',
      [log.id, log.cardio?.id ?? '']
    );
    await txn.runAsync('DELETE FROM cardio_logs WHERE workout_logs_id = ?', [
      log.id,
    ]);
    await txn.runAsync('DELETE FROM workout_logs WHERE id = ?', [log.id]);
    await insertLogRows(txn, log);
    // Solo cuenta el último cambio del entreno (la entrada lleva el log
    // entero), como con las notas: el autoguardado escribe en cada serie y
    // cada una subía el entreno completo otra vez.
    await txn.runAsync(
      "DELETE FROM sync_outbox WHERE entity = 'workout_log' AND entity_id = ? AND op = 'upsert'",
      [log.id]
    );
    await enqueueOutbox(
      txn,
      'workout_log',
      log.id,
      'upsert',
      JSON.stringify(log)
    );
  });
}

export async function dbDeleteWorkoutLog(logId: string): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM cardio_entries WHERE workout_logs_id = ?', [
      logId,
    ]);
    await txn.runAsync('DELETE FROM workout_logs WHERE id = ?', [logId]);
    await enqueueOutbox(txn, 'workout_log', logId, 'delete', null);
  });
}

// Nota de un ejercicio en una rutina: se guarda entera (sustituye por id).
export async function dbUpsertExerciseNote(note: ExerciseNote): Promise<void> {
  const db = await getDb();
  const row = exerciseNoteToRow(note);
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      'INSERT OR REPLACE INTO exercise_notes (id, routines_id, exercise_key, text, updated_at) VALUES (?, ?, ?, ?, ?)',
      [row.id, row.routines_id, row.exercise_key, row.text, row.updated_at]
    );
    // Solo cuenta el último cambio de la nota (la entrada lleva la nota
    // entera): las anteriores sin subir sobran. Así la cola no crece aunque la
    // nube tarde en tener la tabla (ver PushDeferred en lib/cloud/sync.ts).
    await txn.runAsync(
      "DELETE FROM sync_outbox WHERE entity = 'exercise_note' AND entity_id = ?",
      [note.id]
    );
    await enqueueOutbox(
      txn,
      'exercise_note',
      note.id,
      'upsert',
      JSON.stringify(row)
    );
  });
}

async function readSetting(
  db: SQLiteDatabase,
  key: string
): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key]
  );
  return row?.value ?? null;
}

// Encola el snapshot de ajustes de sincronización (rutina activa/seleccionada).
// La rutina activa se sincroniza vía user_settings en la nube; como no pasa por
// una escritura de dominio hay que registrarla explícitamente en el outbox.
function enqueueSettings(
  runner: SQLiteRunner,
  active: string | null,
  selected: string | null
): Promise<unknown> {
  return enqueueOutbox(
    runner,
    'settings',
    'user',
    'upsert',
    JSON.stringify({ active, selected })
  );
}

async function writeSetting(
  runner: SQLiteRunner,
  key: string,
  value: string | undefined
): Promise<void> {
  if (value) {
    await runner.runAsync(
      `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [key, value]
    );
  } else {
    await runner.runAsync('DELETE FROM settings WHERE key = ?', [key]);
  }
}

export async function dbSetActiveRoutine(
  routineId: string | undefined
): Promise<void> {
  const db = await getDb();
  const selected = await readSetting(db, SETTING_SELECTED_ROUTINE_ID);
  await db.withExclusiveTransactionAsync(async (txn) => {
    await writeSetting(txn, SETTING_ACTIVE_ROUTINE_ID, routineId);
    await enqueueSettings(txn, routineId ?? null, selected);
  });
}

export async function dbSetSelectedRoutine(
  routineId: string | undefined
): Promise<void> {
  const db = await getDb();
  const active = await readSetting(db, SETTING_ACTIVE_ROUTINE_ID);
  await db.withExclusiveTransactionAsync(async (txn) => {
    await writeSetting(txn, SETTING_SELECTED_ROUTINE_ID, routineId);
    await enqueueSettings(txn, active, routineId ?? null);
  });
}

// ─────────────────────────── Sync (Fase 3) ───────────────────────────
// El motor de sync (lib/cloud/sync.ts) es quien orquesta push/pull; aquí viven
// solo las operaciones locales de bajo nivel que necesita: leer/vaciar el outbox
// y aplicar los cambios que llegan de la nube directamente al SQLite, SIN volver
// a encolarlos en el outbox (o el cambio remoto rebotaría de vuelta a la nube).

export interface OutboxRow {
  id: string;
  entity: SyncEntity;
  entity_id: string;
  op: SyncOp;
  payload: string | null;
  updated_at: number;
  attempts: number;
}

// Lee el outbox en orden de llegada (rowid). El sync procesa en ese orden para
// respetar la secuencia de cambios (p. ej. crear y luego borrar la misma fila).
export async function getOutboxBatch(limit = 500): Promise<OutboxRow[]> {
  const db = await getDb();
  return db.getAllAsync<OutboxRow>(
    'SELECT id, entity, entity_id, op, payload, updated_at, attempts FROM sync_outbox ORDER BY rowid ASC LIMIT ?',
    [limit]
  );
}

/** Ids por entidad con un cambio local aún sin subir (ver `dropPendingLocal`). */
export interface PendingLocalIds {
  routines: string[];
  days: string[];
  logs: string[];
  /**
   * Ejercicios (en local) de los días y rutinas pendientes. El pull baja los
   * borrados de `exercises` sueltos (solo ids), así que sin esta lista no
   * podría saber que pertenecen a un día que aún no se ha subido.
   */
  exercises?: string[];
  /** Notas de ejercicio con un cambio local sin subir. */
  notes?: string[];
}

// Qué tiene el outbox pendiente de subir ahora mismo. El pull lo consulta para
// no pisar cambios locales que la nube todavía no conoce.
export async function getPendingOutboxIds(): Promise<PendingLocalIds> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ entity: SyncEntity; entity_id: string }>(
    'SELECT DISTINCT entity, entity_id FROM sync_outbox'
  );
  const pending: PendingLocalIds = { routines: [], days: [], logs: [] };
  for (const row of rows) {
    if (row.entity === 'routine') pending.routines.push(row.entity_id);
    else if (row.entity === 'workout_day') pending.days.push(row.entity_id);
    else if (row.entity === 'workout_log') pending.logs.push(row.entity_id);
    else if (row.entity === 'exercise_note')
      (pending.notes ??= []).push(row.entity_id);
  }
  const dayHolders = [...pending.days, ...pending.routines];
  if (dayHolders.length) {
    const marks = (n: number) => Array(n).fill('?').join(', ');
    const rows = await db.getAllAsync<{ id: string }>(
      `SELECT id FROM exercises
       WHERE workout_days_id IN (${marks(pending.days.length) || "''"})
          OR workout_days_id IN (
            SELECT id FROM workout_days
            WHERE routines_id IN (${marks(pending.routines.length) || "''"})
          )`,
      [...pending.days, ...pending.routines]
    );
    pending.exercises = rows.map((r) => r.id);
  }
  return pending;
}

// Encola el borrado de unos entrenos SIN tocar la BD (ya no están: los ha
// quitado la reparación al cargar, ver storage.ts). `saveAppDataToDb` reescribe
// la base entera pero no pasa por el outbox, así que sin esto el entreno
// duplicado seguiría vivo en la nube y el siguiente pull lo devolvería.
export async function dbEnqueueLogDeletes(logIds: string[]): Promise<void> {
  if (!logIds.length) return;
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const logId of logIds) {
      await enqueueOutbox(txn, 'workout_log', logId, 'delete', null);
    }
  });
}

// Lo mismo para los entrenos que la reparación ha REESCRITO (la base de una
// fusión): sin subirlos, la nube se quedaría con la versión de antes de fusionar
// y perdería lo que traía el duplicado que se borró.
export async function dbEnqueueLogUpserts(logs: WorkoutLog[]): Promise<void> {
  if (!logs.length) return;
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const log of logs) {
      await enqueueOutbox(
        txn,
        'workout_log',
        log.id,
        'upsert',
        JSON.stringify(log)
      );
    }
  });
}

/**
 * Encola la subida de TODO lo que hay en la BD (rutinas propias, entrenos,
 * notas y rutina activa). Al pasar los datos sin cuenta a una cuenta
 * (lib/spaces.ts): la cola de antes puede no tenerlo todo (una importación
 * reescribe la BD sin pasar por ella) y la nube de esa cuenta aún no lo tiene.
 * Subir de más no duplica: son upserts por id.
 *
 * `replaceCloud`: lo de la nube que no esté en el móvil se borra antes (al
 * importar un fichero o restaurar una copia con cuenta: el móvil se acaba de
 * reemplazar entero y la nube tiene que quedar igual). Va en la misma
 * transacción que las subidas, así nunca queda el borrado sin lo que lo repone.
 *
 * `discardPending`: tira antes la cola, que habla de ids que ya no existen (lo
 * de sin cuenta ha entrado en la cuenta con ids nuevos, lib/spaces.ts).
 */
export async function dbEnqueueAll(
  options: { replaceCloud?: boolean; discardPending?: boolean } = {}
): Promise<void> {
  const data = await loadAppDataFromDb();
  if (!data) return;
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    // Antes que las subidas: en la cola manda el orden.
    if (options.replaceCloud) await enqueueCloudWipe(txn, WIPE_REPLACE);
    else if (options.discardPending)
      await txn.runAsync('DELETE FROM sync_outbox', []);
    for (const routine of data.routines) {
      // Las enlazadas son de su autor (ver dbUpsertRoutine).
      if (routine.linkedOwnerId) continue;
      await enqueueOutbox(
        txn,
        'routine',
        routine.id,
        'upsert',
        JSON.stringify(routine)
      );
    }
    for (const log of data.logs) {
      await enqueueOutbox(
        txn,
        'workout_log',
        log.id,
        'upsert',
        JSON.stringify(log)
      );
    }
    for (const note of data.exerciseNotes ?? []) {
      await enqueueOutbox(
        txn,
        'exercise_note',
        note.id,
        'upsert',
        JSON.stringify(exerciseNoteToRow(note))
      );
    }
    await enqueueSettings(
      txn,
      data.activeRoutineId ?? null,
      data.selectedRoutineId ?? null
    );
  });
}

/** Cuántas rutinas y entrenos hay en la BD abierta. */
export async function dbCountUserData(): Promise<{
  routines: number;
  logs: number;
}> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ routines: number; logs: number }>(
    'SELECT (SELECT COUNT(*) FROM routines) AS routines, (SELECT COUNT(*) FROM workout_logs) AS logs'
  );
  return { routines: row?.routines ?? 0, logs: row?.logs ?? 0 };
}

export async function deleteOutboxEntries(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const db = await getDb();
  const placeholders = ids.map(() => '?').join(', ');
  await db.runAsync(
    `DELETE FROM sync_outbox WHERE id IN (${placeholders})`,
    ids
  );
}

// Suma 1 a los intentos de las entradas que fallaron al subir. Una entrada que
// agota los reintentos se descarta (el motor la trata como envenenada), para que
// un cambio corrupto no bloquee para siempre la cola detrás de él.
export async function incrementOutboxAttempts(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const db = await getDb();
  const placeholders = ids.map(() => '?').join(', ');
  await db.runAsync(
    `UPDATE sync_outbox SET attempts = attempts + 1 WHERE id IN (${placeholders})`,
    ids
  );
}

// Vacía el outbox. Un backup/restore completo (Fase 2) sube o baja TODO el
// estado, así que los deltas pendientes quedan obsoletos: se descartan para no
// re-subir historial viejo (posiblemente en formatos anteriores) en el sync.
export async function clearOutbox(): Promise<void> {
  // En web no hay expo-sqlite ni outbox (el backup usa el estado JSON): no-op.
  if (Platform.OS === 'web') return;
  const db = await getDb();
  await db.runAsync('DELETE FROM sync_outbox');
}

// Cambios que trae el pull para una tabla: filas a insertar/actualizar y filas a
// borrar (tombstones de la nube). Los settings viajan aparte (tabla settings).
//
// Los tombstones viajan como FILA COMPLETA, no como id suelto: `dropPendingLocal`
// necesita la columna del padre (`workout_logs_id`…) para descartar el borrado de
// un hijo cuyo log tiene cambios locales sin subir, igual que ya hace con los
// upserts. Con solo el id esa comprobación era imposible y el borrado se aplicaba
// siempre: así se perdió el cardio al separarlo de la fuerza en 0.8.1.
export interface RemoteTableChange {
  upserts: Record<string, unknown>[];
  deletes: Record<string, unknown>[];
}

export interface RemoteChanges {
  routines: RemoteTableChange;
  workoutDays: RemoteTableChange;
  exercises: RemoteTableChange;
  workoutLogs: RemoteTableChange;
  exerciseLogs: RemoteTableChange;
  logSets: RemoteTableChange;
  cardioLogs: RemoteTableChange;
  cardioEntries: RemoteTableChange;
  exerciseNotes: RemoteTableChange;
  settings: { active: string | null; selected: string | null } | null;
}

// `keepLocal`: columnas que una fila de la nube SIN valor no borra. Son las
// nuevas que la nube puede no tener aún (o que un móvil sin actualizar sube a
// null): bajarlas no debe vaciar el dato que este móvil ya tenía.
function buildUpsertSql(
  table: string,
  cols: string[],
  keepLocal: string[] = []
): string {
  const placeholders = cols.map(() => '?').join(', ');
  const setClause = cols
    .filter((col) => col !== 'id')
    .map((col) =>
      keepLocal.includes(col)
        ? `${col} = COALESCE(excluded.${col}, ${table}.${col})`
        : `${col} = excluded.${col}`
    )
    .join(', ');
  return `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})
     ON CONFLICT(id) DO UPDATE SET ${setClause}`;
}

// Orden padres→hijos: en el upsert da igual (la conexión de la transacción
// exclusiva no aplica FK, ver saveAppDataToDb), pero mantiene el código legible.
const REMOTE_TABLES: {
  key: keyof Omit<RemoteChanges, 'settings'>;
  table: string;
  cols: string[];
  keepLocal?: string[];
}[] = [
  {
    key: 'routines',
    table: 'routines',
    cols: [
      'id',
      'name',
      'description',
      'timer_duration',
      'created_at',
      'updated_at',
    ],
  },
  {
    key: 'workoutDays',
    table: 'workout_days',
    cols: [
      'id',
      'routines_id',
      'day_number',
      'name',
      'emoji',
      'description',
      'archived',
      'updated_at',
    ],
    // La nube puede no tener aún la columna (migración SQL manual).
    keepLocal: ['archived'],
  },
  {
    key: 'exercises',
    table: 'exercises',
    cols: [
      'id',
      'workout_days_id',
      'name',
      'exercise_order',
      'target_reps',
      'target_sets',
      'catalog_id',
      'updated_at',
    ],
  },
  {
    key: 'workoutLogs',
    table: 'workout_logs',
    cols: [
      'id',
      'routines_id',
      'workout_days_id',
      'date',
      'created_at',
      'updated_at',
      'starts_new_week',
      'cardio_only',
      'is_deload',
      'notes',
    ],
  },
  {
    key: 'exerciseLogs',
    table: 'exercise_logs',
    cols: [
      'id',
      'workout_logs_id',
      'exercises_id',
      'exercise_name',
      'catalog_id',
      'exercise_order',
      'raw_input',
      'notes',
      'created_at',
      'updated_at',
    ],
    // La nube puede no tener aún la columna (migración SQL manual).
    keepLocal: ['catalog_id'],
  },
  {
    key: 'logSets',
    table: 'log_sets',
    cols: [
      'id',
      'exercise_logs_id',
      'set_order',
      'weight',
      'reps',
      'is_extra',
      'updated_at',
    ],
    // La nube puede no tener aún la columna (migración SQL manual).
    keepLocal: ['is_extra'],
  },
  {
    key: 'cardioLogs',
    table: 'cardio_logs',
    cols: [
      'id',
      'workout_logs_id',
      'type',
      'raw_input',
      'duration',
      'distance',
      'pace',
      'notes',
      'updated_at',
    ],
  },
  {
    key: 'cardioEntries',
    table: 'cardio_entries',
    cols: [
      'id',
      'cardio_logs_id',
      'workout_logs_id',
      'entry_order',
      'discipline',
      'label',
      'minutes',
      'speed',
      'incline',
      'updated_at',
    ],
  },
  {
    key: 'exerciseNotes',
    table: 'exercise_notes',
    cols: ['id', 'routines_id', 'exercise_key', 'text', 'updated_at'],
  },
];

// Aplica en bloque, en una sola transacción, los cambios bajados de la nube.
// Borra por id (tombstones) y hace upsert de las filas vivas, tabla a tabla.
export async function applyRemoteChanges(
  changes: RemoteChanges
): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const { key, table, cols, keepLocal } of REMOTE_TABLES) {
      const change = changes[key];
      if (change.deletes.length) {
        const ids = change.deletes.map((row) => String(row.id));
        for (let i = 0; i < ids.length; i += 300) {
          const slice = ids.slice(i, i + 300);
          const placeholders = slice.map(() => '?').join(', ');
          await txn.runAsync(
            `DELETE FROM ${table} WHERE id IN (${placeholders})`,
            slice
          );
        }
      }
      if (change.upserts.length) {
        await bulkInsert(
          txn,
          buildUpsertSql(table, cols, keepLocal),
          change.upserts,
          (row) => cols.map((col) => row[col] ?? null) as SQLiteBindParams
        );
      }
    }

    if (changes.settings) {
      await writeSetting(
        txn,
        SETTING_ACTIVE_ROUTINE_ID,
        changes.settings.active ?? undefined
      );
      await writeSetting(
        txn,
        SETTING_SELECTED_ROUTINE_ID,
        changes.settings.selected ?? undefined
      );
    }
  });
}
