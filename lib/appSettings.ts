// Ajustes de apariencia de la app (tema e idioma). Se leen de forma SÍNCRONA
// al evaluar el bundle para que theme.ts e i18n.ts fijen sus valores iniciales
// antes de que el resto de módulos creen sus StyleSheets y textos. Tanto el tema
// como el idioma se cambian luego EN CALIENTE (theme.ts `setThemeMode`, i18n.ts
// `setLanguage`), sin reiniciar.
// Sin imports duros de react-native/expo-sqlite: este módulo también se evalúa
// en jest (node), donde cae a los valores por defecto.
//
// Los ajustes de la PERSONA (retos, logros vistos, Actividad publicada, copias
// automáticas) van por espacio de datos (`spaceKey`, ver lib/dataSpace.ts); los
// del móvil (tema, idioma, descanso, recordatorios), no.

import { spaceKey, type SpaceOwner } from './dataSpace';

export type ThemeMode = 'dark' | 'light';
/** Lo que se elige en Configuración; 'auto' sigue al tema del móvil. */
export type ThemePreference = ThemeMode | 'auto';
export type Language = 'es' | 'en';

const THEME_KEY = 'themeMode';
const LANGUAGE_KEY = 'language';
const AUTO_BACKUP_KEY = 'autoBackupEnabled';
const LAST_AUTO_BACKUP_KEY = 'lastAutoBackupAt';
const REST_TIMER_KEY = 'restTimerSeconds';
// En web (sin SQLite en SDK 51) se usa localStorage con este prefijo.
const WEB_PREFIX = 'gymbro_setting_';

type SettingsDb = {
  execSync(source: string): void;
  getFirstSync<T>(source: string, params: unknown[]): T | null;
  runSync(source: string, params: unknown[]): void;
};

let db: SettingsDb | null = null;

function isWeb(): boolean {
  try {
    const { Platform } = require('react-native');
    return Platform.OS === 'web';
  } catch {
    return false;
  }
}

function getDb(): SettingsDb | null {
  if (db) return db;
  try {
    const sqlite = require('expo-sqlite');
    const opened = sqlite.openDatabaseSync('gymbro-settings.db') as SettingsDb;
    opened.execSync(
      'CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);'
    );
    db = opened;
    return db;
  } catch {
    return null;
  }
}

// Lanza si no se puede leer: null es solo "no está guardado".
function readSettingOrThrow(key: string): string | null {
  if (isWeb()) {
    return typeof localStorage !== 'undefined'
      ? localStorage.getItem(WEB_PREFIX + key)
      : null;
  }
  const settings = getDb();
  if (!settings) throw new Error('gymbro-settings.db: no se puede abrir');
  const row = settings.getFirstSync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key]
  );
  return row?.value ?? null;
}

function readSetting(key: string): string | null {
  try {
    return readSettingOrThrow(key);
  } catch {
    return null;
  }
}

function writeSetting(key: string, value: string): void {
  try {
    if (isWeb()) {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(WEB_PREFIX + key, value);
      }
      return;
    }
    getDb()?.runSync(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      [key, value]
    );
  } catch {}
}

export function getStoredThemePreference(): ThemePreference {
  const stored = readSetting(THEME_KEY);
  return stored === 'light' || stored === 'auto' ? stored : 'dark';
}

export function setStoredThemePreference(preference: ThemePreference): void {
  writeSetting(THEME_KEY, preference);
}

/** El tema del móvil ahora mismo; oscuro si no se puede saber. */
export function getSystemThemeMode(): ThemeMode {
  try {
    const { Appearance } = require('react-native');
    return Appearance.getColorScheme() === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export const resolveThemeMode = (preference: ThemePreference): ThemeMode =>
  preference === 'auto' ? getSystemThemeMode() : preference;

export function getStoredLanguage(): Language {
  return readSetting(LANGUAGE_KEY) === 'en' ? 'en' : 'es';
}

export function setStoredLanguage(language: Language): void {
  writeSetting(LANGUAGE_KEY, language);
}

// Backup automático local: activado por defecto (la app es local-only, así que
// un backup silencioso es la única red de seguridad sin export manual).
export function getAutoBackupEnabled(): boolean {
  return readSetting(AUTO_BACKUP_KEY) !== 'false';
}

export function setAutoBackupEnabled(enabled: boolean): void {
  writeSetting(AUTO_BACKUP_KEY, enabled ? 'true' : 'false');
}

// Recordatorios de entreno (lib/workoutReminder.ts): activados por defecto;
// solo avisan a quien ya entrena y con el permiso de notificaciones concedido.
const WORKOUT_REMINDERS_KEY = 'workoutRemindersEnabled';

export function getWorkoutRemindersEnabled(): boolean {
  return readSetting(WORKOUT_REMINDERS_KEY) !== 'false';
}

export function setWorkoutRemindersEnabled(enabled: boolean): void {
  writeSetting(WORKOUT_REMINDERS_KEY, enabled ? 'true' : 'false');
}

/** Marca de tiempo (ms) del último backup automático, o 0 si nunca. */
export function getLastAutoBackupAt(): number {
  const raw = readSetting(spaceKey(LAST_AUTO_BACKUP_KEY));
  const value = raw ? parseInt(raw, 10) : 0;
  return Number.isFinite(value) ? value : 0;
}

export function setLastAutoBackupAt(timestamp: number): void {
  writeSetting(spaceKey(LAST_AUTO_BACKUP_KEY), String(timestamp));
}

// Descanso por defecto entre series, en segundos. Es un ajuste de la PERSONA
// (antes vivía en cada rutina; ver lib/restTimerStore). `null` = nunca fijado:
// la migración de la BD lo siembra con el de la rutina activa la primera vez.
export function getStoredRestTimerSeconds(): number | null {
  const raw = readSetting(REST_TIMER_KEY);
  const value = raw ? parseInt(raw, 10) : NaN;
  // 0 es un valor fijado de verdad ("sin descanso"), no un "nunca fijado":
  // devolverlo como null resucitaría el valor por defecto en cada arranque.
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function setStoredRestTimerSeconds(seconds: number): void {
  writeSetting(REST_TIMER_KEY, String(seconds));
}

// ¿Se ofreció ya arreglar el aviso tardío del descanso? (RestAlertOffer): una
// sola vez por móvil; después queda el botón junto al ajuste del descanso.
const REST_ALERT_OFFERED_KEY = 'restAlertOffered';

export function getRestAlertOffered(): boolean {
  return readSetting(REST_ALERT_OFFERED_KEY) === '1';
}

export function setRestAlertOffered(): void {
  writeSetting(REST_ALERT_OFFERED_KEY, '1');
}

// Retos semanales superados, como lista de claves `id@periodo` (ver
// lib/level.ts). Es lo ÚNICO de los retos que se guarda: el nivel de la cuenta
// sale de aquí y no debe bajar aunque se borre historial.
const CHALLENGE_WINS_KEY = 'challengeWins';

export function getStoredChallengeWins(): string[] {
  const raw = readSetting(spaceKey(CHALLENGE_WINS_KEY));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function setStoredChallengeWins(wins: string[]): void {
  writeSetting(spaceKey(CHALLENGE_WINS_KEY), JSON.stringify(wins));
}

// Peso de la barra de cada ejercicio (kg), por su identidad
// (lib/exerciseIdentity). Solo los cambiados: los demás, la olímpica (`BAR_KG`).
// Vive en el móvil: no va en la nube ni en las copias.
const BAR_WEIGHTS_KEY = 'barWeights';

export function getStoredBarWeights(): Record<string, number> {
  const raw = readSetting(spaceKey(BAR_WEIGHTS_KEY));
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, number] =>
          typeof entry[1] === 'number' && entry[1] >= 0
      )
    );
  } catch {
    return {};
  }
}

export function setStoredBarWeights(weights: Record<string, number>): void {
  writeSetting(spaceKey(BAR_WEIGHTS_KEY), JSON.stringify(weights));
}

// Se han borrado o reemplazado los datos de la cuenta: el nivel PÚBLICO puede
// bajar una vez hasta el de la app (ver `useRecordAccountLevel`). Guardado y no
// en memoria: si la app se cierra antes de subirlo, se sube al volver.
const LEVEL_DROP_KEY = 'publicLevelDrop';

export function getPublicLevelDrop(): boolean {
  return readSetting(spaceKey(LEVEL_DROP_KEY)) === '1';
}

export function setPublicLevelDrop(pending: boolean): void {
  if (pending) writeSetting(spaceKey(LEVEL_DROP_KEY), '1');
  else removeSetting(spaceKey(LEVEL_DROP_KEY));
}

// Lo de sin cuenta incluye un fichero importado: sus ids pueden ser de otra
// cuenta en la nube, y al pasarlo a una hay que cambiarlos (lib/spaces.ts).
const FOREIGN_IDS_KEY = 'foreignIds';

export function getForeignIds(): boolean {
  return readSetting(spaceKey(FOREIGN_IDS_KEY)) === '1';
}

export function setForeignIds(present: boolean): void {
  if (present) writeSetting(spaceKey(FOREIGN_IDS_KEY), '1');
  else removeSetting(spaceKey(FOREIGN_IDS_KEY));
}

// Logros (insignias) de los que ya se ha avisado, por id. Sirve solo para no
// repetir el popup de "¡Nuevo logro!": las insignias en sí se rederivan del
// historial (lib/badges.ts). `null` = nunca guardado (primer arranque con
// esta versión): quien lo lea debe sembrarlo con lo ya desbloqueado sin
// avisar, para no soltar un popup por cada logro viejo.
const SEEN_BADGES_KEY = 'seenBadges';

export function getStoredSeenBadges(): string[] | null {
  const raw = readSetting(spaceKey(SEEN_BADGES_KEY));
  if (raw === null || raw === undefined) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function setStoredSeenBadges(ids: string[]): void {
  writeSetting(spaceKey(SEEN_BADGES_KEY), JSON.stringify(ids));
}

/** Vuelve a "nunca guardado": la próxima vez se siembra sin avisar. */
export function clearStoredSeenBadges(): void {
  removeSetting(spaceKey(SEEN_BADGES_KEY));
}

// Hitos de la Actividad ya publicados en la nube, por clave `kind:ref` (ver
// lib/activity.ts). Evita reenviar en cada arranque lo que ya está subido: la
// tabla es idempotente (`unique (user_id, kind, ref)`), así que esto es un
// ahorro de red, no la fuente de verdad. Borrarlo solo provoca una resubida.
const PUBLISHED_ACTIVITY_KEY = 'publishedActivity';

export function getStoredPublishedActivity(): string[] {
  const raw = readSetting(spaceKey(PUBLISHED_ACTIVITY_KEY));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function setStoredPublishedActivity(keys: string[]): void {
  writeSetting(spaceKey(PUBLISHED_ACTIVITY_KEY), JSON.stringify(keys));
}

// ¿Ya se separaron los registros que llevaban fuerza y cardio en un mismo log?
// (ver splitMixedCardioLogs). Se marca tras la primera pasada —también cuando no
// había ninguno que partir, como en una instalación nueva— y a partir de ahí no
// se vuelve a comprobar. OJO: un log mixto que llegue DESPUÉS por sync, desde un
// dispositivo con una versión anterior de la app, ya no se separará; borrar esta
// clave vuelve a armar la comprobación.
const CARDIO_SPLIT_KEY = 'cardioSplitDone';

export function getStoredCardioSplitDone(): boolean {
  return readSetting(spaceKey(CARDIO_SPLIT_KEY)) === '1';
}

export function setStoredCardioSplitDone(): void {
  writeSetting(spaceKey(CARDIO_SPLIT_KEY), '1');
}

// ── Espacios de datos (lib/spaces.ts) ────────────────────────────────────────
// Qué fichero SQLite es de cada dueño (una cuenta o "sin cuenta"). Va aquí, en
// la BD de ajustes del móvil, porque se lee antes de abrir ninguna de datos.

const SPACE_FILE_PREFIX = 'spaceFile:';
const SPACES_READY_KEY = 'spacesReady';
const ANON_OWNER = 'anon';

const spaceFileKey = (owner: SpaceOwner): string =>
  SPACE_FILE_PREFIX + (owner ?? ANON_OWNER);

function removeSetting(key: string): void {
  try {
    if (isWeb()) {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(WEB_PREFIX + key);
      }
      return;
    }
    getDb()?.runSync('DELETE FROM settings WHERE key = ?', [key]);
  } catch {}
}

/**
 * Fichero del espacio de `owner`, o null si aún no tiene. Lanza si no se puede
 * leer: tomarlo por "no tiene" le estrenaría uno vacío y el suyo quedaría
 * huérfano.
 */
export function getStoredSpaceFile(owner: SpaceOwner): string | null {
  return readSettingOrThrow(spaceFileKey(owner));
}

/** Asigna (o quita, con null) el fichero del espacio de `owner`. */
export function setStoredSpaceFile(
  owner: SpaceOwner,
  file: string | null
): void {
  if (file) writeSetting(spaceFileKey(owner), file);
  else removeSetting(spaceFileKey(owner));
}

/** ¿Se repartió ya el fichero de siempre? (una vez por instalación; lanza) */
export function getStoredSpacesReady(): boolean {
  return readSettingOrThrow(SPACES_READY_KEY) === '1';
}

export function setStoredSpacesReady(): void {
  writeSetting(SPACES_READY_KEY, '1');
}
