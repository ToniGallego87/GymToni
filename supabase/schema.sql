-- GymBro — Schema de la nube (Supabase / Postgres). Fase 2 (backup + cuentas).
--
-- Espejo de las tablas de dominio de la app (lib/db/schema.ts), más:
--   · user_id  → propietario (RLS: cada quien solo ve/escribe lo suyo).
--   · updated_at (epoch ms, bigint) → mismo formato que el local; el sync (Fase 3)
--     lo usa para el pull incremental y el last-write-wins.
--   · deleted (bool) → tombstone (borrado propagable).
--
-- Notas de diseño:
--   · Los id son TEXT (uuid v4 generados en el cliente), igual que en local.
--   · NO se ponen FKs entre tablas espejo: durante el sync las filas llegan en
--     orden arbitrario y una FK estricta rompería el upsert. La integridad la
--     mantiene la app. La única FK real es user_id → auth.users.
--   · Ejecutar este archivo entero en el SQL Editor de Supabase.

-- ─────────────────────────── profiles ───────────────────────────
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url   text,
  bio          text,
  is_public    boolean not null default false,
  updated_at   bigint  not null default 0
);

-- Nivel de la cuenta (retos semanales superados + logros; lib/level.ts). Lo
-- escribe el usuario y lo leen los demás en el perfil público.
alter table public.profiles
  add column if not exists level int not null default 1;
alter table public.profiles
  add column if not exists xp int not null default 0;

-- Ajustes por usuario (rutina activa / seleccionada). Una fila por usuario.
create table if not exists public.user_settings (
  user_id             uuid primary key references auth.users(id) on delete cascade,
  active_routine_id   text,
  selected_routine_id text,
  updated_at          bigint not null default 0
);
-- Retos semanales ganados (`reto@periodo`, lib/level.ts): de ellos sale el
-- nivel, que así es el mismo en todos los móviles de la cuenta.
alter table public.user_settings
  add column if not exists challenge_wins text[] not null default '{}';
-- Último "Borrar datos" de la cuenta (lib/cloud/sync.ts → markCloudCleared): los
-- demás móviles quitan también sus rutinas enlazadas, que no están en la nube.
alter table public.user_settings
  add column if not exists wiped_at bigint not null default 0;

-- ─────────────────────── tablas de dominio (espejo) ───────────────────────
create table if not exists public.routines (
  id             text primary key,
  user_id        uuid not null references auth.users(id) on delete cascade,
  name           text not null,
  description    text,
  timer_duration integer,
  created_at     bigint not null,
  updated_at     bigint not null default 0,
  deleted        boolean not null default false
);

create table if not exists public.workout_days (
  id          text primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  routines_id text,
  day_number  integer not null,
  name        text not null,
  emoji       text not null default '',
  description text,
  updated_at  bigint not null default 0,
  deleted     boolean not null default false,
  -- 1 = archivado: salió del plan con entrenamientos y se guarda para el
  -- historial (lib/routines.ts `archiveDay`). Sin default a propósito: NULL =
  -- "no lo sé" y la bajada no pisa el valor local.
  archived    integer
);

-- Para bases ya creadas.
alter table public.workout_days
  add column if not exists archived integer;

create table if not exists public.exercises (
  id              text primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  workout_days_id text,
  name            text not null,
  exercise_order  integer not null,
  target_reps     text,
  target_sets     integer,
  catalog_id      text,
  updated_at      bigint not null default 0,
  deleted         boolean not null default false
);

create table if not exists public.workout_logs (
  id              text primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  routines_id     text,
  workout_days_id text,
  date            text not null,
  created_at      bigint not null,
  updated_at      bigint not null default 0,
  starts_new_week integer not null default 0,
  cardio_only     integer not null default 0,
  is_deload       integer not null default 0,
  -- Nota de la SESIÓN (el contexto del día). Distinta de exercise_logs.notes
  -- y de cardio_logs.notes, que son de un ejercicio y del cardio.
  notes           text,
  deleted         boolean not null default false
);

-- Para bases ya creadas: la columna de la nota de sesión se añade aparte
-- (create table if not exists no altera una tabla que ya existe).
alter table public.workout_logs
  add column if not exists notes text;

create table if not exists public.exercise_logs (
  id              text primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  workout_logs_id text,
  exercises_id    text,
  exercise_name   text not null,
  exercise_order  integer not null,
  raw_input       text not null default '',
  notes           text,
  created_at      bigint not null,
  updated_at      bigint not null default 0,
  deleted         boolean not null default false
);

create table if not exists public.log_sets (
  id               text primary key,
  user_id          uuid not null references auth.users(id) on delete cascade,
  exercise_logs_id text,
  set_order        integer not null,
  weight           real not null,
  reps             integer not null,
  updated_at       bigint not null default 0,
  deleted          boolean not null default false,
  -- Serie extra (de más sobre el objetivo): no puntúa en la mejora. Sin
  -- default a propósito: NULL = "no lo sé" y la bajada no pisa el valor local.
  is_extra         integer
);

-- Para bases ya creadas.
alter table public.log_sets
  add column if not exists is_extra integer;

create table if not exists public.cardio_logs (
  id              text primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  workout_logs_id text,
  type            text not null,
  raw_input       text not null default '',
  duration        real,
  distance        real,
  pace            text,
  notes           text,
  updated_at      bigint not null default 0,
  deleted         boolean not null default false
);

-- Una fila por entrada de cardio, como log_sets para la fuerza. Son la fuente
-- de verdad: cardio_logs.raw_input es legado (se escribe sacado de ellas
-- para los móviles sin actualizar; si no cuadra con las filas, manda él).
-- discipline = id fijo del selector (treadmill-walk…), null para "Otro" (label).
create table if not exists public.cardio_entries (
  id              text primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  cardio_logs_id  text not null,
  workout_logs_id text not null,
  entry_order     integer not null,
  discipline      text,
  label           text not null,
  minutes         double precision,
  speed           double precision,
  incline         double precision,
  updated_at      bigint not null default 0,
  deleted         boolean not null default false
);

-- Nota de un ejercicio en una rutina (0.9.1): una por rutina y ejercicio, que
-- sale cada vez que se entrena (lib/exerciseNotes.ts). Tuya aunque la rutina
-- sea de otra persona (enlazada de Comunidad): por eso va aparte y no en
-- exercises. exercise_key = identidad del ejercicio (lib/exerciseIdentity.ts).
-- text vacío = nota borrada (manda sobre las viejas de exercise_logs.notes).
create table if not exists public.exercise_notes (
  id           text primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  routines_id  text not null,
  exercise_key text not null,
  text         text not null default '',
  updated_at   bigint not null default 0,
  deleted      boolean not null default false
);
alter table public.exercise_notes drop constraint if exists exercise_notes_text_len;
alter table public.exercise_notes add constraint exercise_notes_text_len check (
  char_length(text) <= 2000
  and char_length(exercise_key) <= 240
  and char_length(routines_id) <= 100
);

-- Índices para el pull incremental (Fase 3): por usuario y updated_at.
create index if not exists idx_routines_user      on public.routines(user_id, updated_at);
create index if not exists idx_days_user          on public.workout_days(user_id, updated_at);
create index if not exists idx_exercises_user     on public.exercises(user_id, updated_at);
create index if not exists idx_logs_user          on public.workout_logs(user_id, updated_at);
create index if not exists idx_exlogs_user        on public.exercise_logs(user_id, updated_at);
create index if not exists idx_sets_user          on public.log_sets(user_id, updated_at);
create index if not exists idx_cardio_user        on public.cardio_logs(user_id, updated_at);
create index if not exists idx_centries_user      on public.cardio_entries(user_id, updated_at);
create index if not exists idx_notes_user         on public.exercise_notes(user_id, updated_at);

-- Sello de "¿hay algo nuevo?" para el sync: el mayor updated_at del usuario en
-- todas sus tablas, en UNA petición. Si no supera el cursor local, el cliente
-- se ahorra las ocho consultas del pull (lib/cloud/sync.ts → remoteHasChanges).
-- Usa los índices (user_id, updated_at) de arriba; security invoker: la RLS
-- sigue mandando.
create or replace function public.sync_max_updated()
returns bigint language sql stable security invoker set search_path = public as $$
  select greatest(
    coalesce((select max(updated_at) from routines      where user_id = auth.uid()), 0),
    coalesce((select max(updated_at) from workout_days  where user_id = auth.uid()), 0),
    coalesce((select max(updated_at) from exercises     where user_id = auth.uid()), 0),
    coalesce((select max(updated_at) from workout_logs  where user_id = auth.uid()), 0),
    coalesce((select max(updated_at) from exercise_logs where user_id = auth.uid()), 0),
    coalesce((select max(updated_at) from log_sets      where user_id = auth.uid()), 0),
    coalesce((select max(updated_at) from cardio_logs   where user_id = auth.uid()), 0),
    coalesce((select max(updated_at) from cardio_entries where user_id = auth.uid()), 0),
    coalesce((select max(updated_at) from exercise_notes where user_id = auth.uid()), 0),
    coalesce((select updated_at      from user_settings where user_id = auth.uid()), 0)
  );
$$;
grant execute on function public.sync_max_updated() to authenticated;

-- "Borrar datos" / reemplazar la nube al importar (lib/cloud/sync.ts →
-- pushCloudWipe): todo el plan y el historial marcados borrados en UNA
-- transacción, para que otro móvil no baje un estado a medias. Security
-- invoker: la RLS sigue mandando. No toca ajustes ni lo social.
create or replace function public.wipe_my_data(stamp bigint)
returns void language plpgsql security invoker set search_path = public as $$
begin
  update log_sets       set deleted = true, updated_at = stamp where user_id = auth.uid() and not deleted;
  update exercise_logs  set deleted = true, updated_at = stamp where user_id = auth.uid() and not deleted;
  update cardio_entries set deleted = true, updated_at = stamp where user_id = auth.uid() and not deleted;
  update cardio_logs    set deleted = true, updated_at = stamp where user_id = auth.uid() and not deleted;
  update workout_logs   set deleted = true, updated_at = stamp where user_id = auth.uid() and not deleted;
  update exercise_notes set deleted = true, updated_at = stamp where user_id = auth.uid() and not deleted;
  update exercises      set deleted = true, updated_at = stamp where user_id = auth.uid() and not deleted;
  update workout_days   set deleted = true, updated_at = stamp where user_id = auth.uid() and not deleted;
  update routines       set deleted = true, updated_at = stamp where user_id = auth.uid() and not deleted;
end;
$$;
revoke execute on function public.wipe_my_data(bigint) from public, anon;
grant execute on function public.wipe_my_data(bigint) to authenticated;

-- ─────────────────────────── RLS ───────────────────────────
-- Cada usuario solo accede a sus filas. En las tablas de dominio la clave es
-- user_id; en profiles/user_settings es la propia PK.
alter table public.profiles      enable row level security;
alter table public.user_settings enable row level security;
alter table public.routines      enable row level security;
alter table public.workout_days  enable row level security;
alter table public.exercises     enable row level security;
alter table public.workout_logs  enable row level security;
alter table public.exercise_logs enable row level security;
alter table public.log_sets      enable row level security;
alter table public.cardio_logs   enable row level security;
alter table public.cardio_entries enable row level security;
alter table public.exercise_notes enable row level security;

create policy "own profile" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy "own settings" on public.user_settings
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own routines" on public.routines
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own days" on public.workout_days
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own exercises" on public.exercises
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own logs" on public.workout_logs
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own exlogs" on public.exercise_logs
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own sets" on public.log_sets
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own cardio" on public.cardio_logs
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own cardio entries" on public.cardio_entries
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own exercise notes" on public.exercise_notes;
create policy "own exercise notes" on public.exercise_notes
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Crear la fila de profile automáticamente al registrarse un usuario.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────────────── app_releases (aviso de actualización) ───────────────────
-- Una fila por plataforma con la última versión publicada en la tienda. La app
-- la consulta al arrancar (lib/cloud/release.ts) y, si es mayor que la
-- instalada (app.json → expo.version), avisa con un popup y un enlace a Google
-- Play. Hace falta porque la app se distribuye por Play con expo-updates
-- deshabilitado: el dispositivo no tiene otra forma de saber que hay versión
-- nueva.
--
-- Se publica a mano al cerrar cada versión (SQL Editor de Supabase):
--   insert into public.app_releases (platform, version, updated_at)
--   values ('android', '0.7.3', extract(epoch from now()) * 1000)
--   on conflict (platform) do update
--     set version = excluded.version, updated_at = excluded.updated_at;
create table if not exists public.app_releases (
  platform   text primary key,
  version    text not null,
  store_url  text,
  updated_at bigint not null default 0
);

-- Lectura para todo el mundo, también sin sesión: el aviso tiene que funcionar
-- sin haber iniciado sesión. No hay policy de escritura a propósito, así que
-- desde el cliente nadie puede publicar una versión (solo el service_role).
alter table public.app_releases enable row level security;

create policy "read releases" on public.app_releases
  for select using (true);

-- ─────────────── Aceptación de los textos legales (2026-11-19) ───────────────
-- Constancia en el SERVIDOR de cada aceptación de los Términos, la Política
-- (con la edad mínima) y el consentimiento de los datos de salud. La app los
-- guarda en los metadatos de la cuenta (lib/legalConsent.ts) al crearla y al
-- volver a aceptar; pero esos metadatos los reescribe el propio usuario y la
-- fecha es la de su móvil. Aquí cada cambio de versión deja una fila con la
-- hora del servidor, que nadie puede tocar desde el cliente (no hay políticas
-- de escritura: solo escribe el trigger). Cae en cascada con la cuenta.
create table if not exists public.legal_acceptances (
  id             bigint generated always as identity primary key,
  user_id        uuid not null references auth.users(id) on delete cascade,
  terms_version  text not null,
  health_consent boolean not null default false,
  min_age        integer,
  accepted_at    timestamptz not null default now()
);
create index if not exists idx_legal_acceptances_user
  on public.legal_acceptances(user_id, accepted_at desc);

alter table public.legal_acceptances enable row level security;

drop policy if exists "read own legal acceptances" on public.legal_acceptances;
create policy "read own legal acceptances" on public.legal_acceptances
  for select using (user_id = auth.uid());

-- Al crear la cuenta o cambiar sus metadatos: si trae una versión aceptada
-- nueva (o el consentimiento de salud cambia), una fila. Nunca falla por datos
-- raros (la edad que no sea un número se guarda vacía): un error aquí
-- bloquearía crear cuentas.
create or replace function public.record_legal_acceptance()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  old_meta jsonb := case when tg_op = 'UPDATE'
    then coalesce(old.raw_user_meta_data, '{}'::jsonb) else '{}'::jsonb end;
  accepted_version text := meta ->> 'terms_version';
begin
  if accepted_version is null then return new; end if;
  if tg_op = 'UPDATE'
     and accepted_version is not distinct from (old_meta ->> 'terms_version')
     and (meta ->> 'health_consent_at') is not distinct from (old_meta ->> 'health_consent_at')
  then
    return new;
  end if;
  insert into public.legal_acceptances (user_id, terms_version, health_consent, min_age)
  values (
    new.id,
    left(accepted_version, 40),
    (meta ->> 'health_consent_at') is not null,
    case when (meta ->> 'min_age') ~ '^[0-9]{1,3}$'
      then (meta ->> 'min_age')::integer end
  );
  return new;
end;
$$;
revoke execute on function public.record_legal_acceptance() from public, anon, authenticated;

drop trigger if exists record_legal_acceptance on auth.users;
create trigger record_legal_acceptance
  after insert or update of raw_user_meta_data on auth.users
  for each row execute function public.record_legal_acceptance();
