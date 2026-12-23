export const SCHEMA_VERSION = 13;

// Convención: FK = nombre de la tabla referenciada + _id (p. ej. workout_days_id).
// Plan (routines/workout_days/exercises): integridad estricta, CASCADE.
// Historial (workout_logs/...): referencias débiles (SET NULL) para que
// sobreviva a cambios del plan; exercise_name es snapshot intencionado.
//
// `updated_at` (epoch ms) en todas las tablas de dominio: metadato de
// sincronización (Fase 1 del backend). Lo escribe cada upsert; el sync lo usará
// para el pull incremental y el last-write-wins. `sync_outbox` acumula cada
// cambio pendiente de subir a la nube (ver .github/docs/backend-fase1-runbook.md).
//
// `linked_owner_id` / `source_routine_id` / `source_author` / `source_owner_id`
// en `routines` son columnas SOLO LOCALES (procedencia de una rutina traída de
// la comunidad): no existen en la tabla espejo de Supabase y el push las
// descarta.
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS routines (
  id                TEXT PRIMARY KEY,
  name              TEXT NOT NULL,
  description       TEXT,
  timer_duration    INTEGER, -- sin uso desde v7 (el descanso es ajuste de la persona)
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL DEFAULT 0,
  linked_owner_id   TEXT,
  source_routine_id TEXT,
  source_author     TEXT,
  source_owner_id   TEXT
);

CREATE TABLE IF NOT EXISTS workout_days (
  id          TEXT PRIMARY KEY,
  routines_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  day_number  INTEGER NOT NULL,
  name        TEXT NOT NULL,
  emoji       TEXT NOT NULL DEFAULT '',
  description TEXT,
  updated_at  INTEGER NOT NULL DEFAULT 0,
  -- 1 = archivado (salió del plan con entrenamientos; ver lib/routines.ts).
  archived    INTEGER
);

CREATE TABLE IF NOT EXISTS exercises (
  id              TEXT PRIMARY KEY,
  workout_days_id TEXT NOT NULL REFERENCES workout_days(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  exercise_order  INTEGER NOT NULL,
  target_reps     TEXT,
  target_sets     INTEGER,
  catalog_id      TEXT,
  updated_at      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS workout_logs (
  id              TEXT PRIMARY KEY,
  routines_id     TEXT REFERENCES routines(id)     ON DELETE SET NULL,
  workout_days_id TEXT REFERENCES workout_days(id) ON DELETE SET NULL,
  date            TEXT NOT NULL,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL,
  starts_new_week INTEGER NOT NULL DEFAULT 0,
  cardio_only     INTEGER NOT NULL DEFAULT 0,
  is_deload       INTEGER NOT NULL DEFAULT 0,
  -- Nota de la SESIÓN ("gym lleno, cambié banca por mancuernas"): explica los
  -- datos raros del día. Distinta de las notas por ejercicio (exercise_logs).
  notes           TEXT
);

CREATE TABLE IF NOT EXISTS exercise_logs (
  id              TEXT PRIMARY KEY,
  workout_logs_id TEXT NOT NULL REFERENCES workout_logs(id) ON DELETE CASCADE,
  exercises_id    TEXT,
  exercise_name   TEXT NOT NULL,
  -- Ejercicio del catálogo con el que se entrenó: identifica el ejercicio en el
  -- historial (el nombre es la etiqueta). NULL en los apuntes anteriores a v10.
  catalog_id      TEXT,
  exercise_order  INTEGER NOT NULL,
  raw_input       TEXT NOT NULL DEFAULT '',
  notes           TEXT,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS log_sets (
  id               TEXT PRIMARY KEY,
  exercise_logs_id TEXT NOT NULL REFERENCES exercise_logs(id) ON DELETE CASCADE,
  set_order        INTEGER NOT NULL,
  weight           REAL NOT NULL,
  reps             INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL DEFAULT 0,
  -- Serie extra (de más sobre el objetivo, v11): no puntúa en la mejora.
  -- Anulable como catalog_id: la bajada de una nube sin la columna trae NULL.
  is_extra         INTEGER
);

CREATE TABLE IF NOT EXISTS cardio_logs (
  id              TEXT PRIMARY KEY,
  workout_logs_id TEXT NOT NULL UNIQUE REFERENCES workout_logs(id) ON DELETE CASCADE,
  type            TEXT NOT NULL,
  raw_input       TEXT NOT NULL DEFAULT '',
  duration        REAL,
  distance        REAL,
  pace            TEXT,
  notes           TEXT,
  updated_at      INTEGER NOT NULL DEFAULT 0
);

-- Una fila por entrada de cardio, como log_sets para la fuerza (v9). Son la
-- fuente de verdad: cardio_logs.raw_input es legado (se escribe sacado de ellas);
-- workout_logs_id va duplicado para que el sync filtre por log sin cruzar.
CREATE TABLE IF NOT EXISTS cardio_entries (
  id              TEXT PRIMARY KEY,
  cardio_logs_id  TEXT NOT NULL REFERENCES cardio_logs(id) ON DELETE CASCADE,
  workout_logs_id TEXT NOT NULL,
  entry_order     INTEGER NOT NULL,
  discipline      TEXT,
  label           TEXT NOT NULL,
  minutes         REAL,
  speed           REAL,
  incline         REAL,
  updated_at      INTEGER NOT NULL DEFAULT 0
);

-- Nota de un ejercicio en una rutina (v12): una por rutina y ejercicio, que
-- sale cada vez que se entrena (ver lib/exerciseNotes.ts). Sin FK a routines:
-- puede ser de una rutina enlazada de Comunidad, y el sync la trae suelta.
-- exercise_key = identidad del ejercicio (lib/exerciseIdentity.ts). Vacía =
-- borrada (manda sobre las notas viejas por entreno de exercise_logs.notes).
CREATE TABLE IF NOT EXISTS exercise_notes (
  id           TEXT PRIMARY KEY,
  routines_id  TEXT NOT NULL,
  exercise_key TEXT NOT NULL,
  text         TEXT NOT NULL DEFAULT '',
  updated_at   INTEGER NOT NULL DEFAULT 0
);

-- Cola de cambios pendientes de subir a la nube (sync artesanal, Fase 1).
-- Una fila por operación granular; el motor de sync (Fase 3) la vacía.
CREATE TABLE IF NOT EXISTS sync_outbox (
  id         TEXT PRIMARY KEY,
  entity     TEXT NOT NULL,
  entity_id  TEXT NOT NULL,
  op         TEXT NOT NULL,
  payload    TEXT,
  updated_at INTEGER NOT NULL,
  attempts   INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_days_routine     ON workout_days(routines_id);
CREATE INDEX IF NOT EXISTS idx_exercises_day    ON exercises(workout_days_id);
CREATE INDEX IF NOT EXISTS idx_logs_date        ON workout_logs(date);
CREATE INDEX IF NOT EXISTS idx_logs_routine_day ON workout_logs(routines_id, workout_days_id);
CREATE INDEX IF NOT EXISTS idx_exlogs_log       ON exercise_logs(workout_logs_id);
CREATE INDEX IF NOT EXISTS idx_exlogs_exercise  ON exercise_logs(exercises_id);
CREATE INDEX IF NOT EXISTS idx_sets_exlog       ON log_sets(exercise_logs_id);
CREATE INDEX IF NOT EXISTS idx_outbox_entity    ON sync_outbox(entity, entity_id);
CREATE INDEX IF NOT EXISTS idx_centries_cardio  ON cardio_entries(cardio_logs_id);
CREATE INDEX IF NOT EXISTS idx_centries_log     ON cardio_entries(workout_logs_id);
CREATE INDEX IF NOT EXISTS idx_notes_routine    ON exercise_notes(routines_id);
`;
