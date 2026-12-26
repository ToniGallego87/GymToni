// Backup automático local: escritura silenciosa y periódica del JSON de la app
// en una carpeta persistente del dispositivo, sin cloud ni diálogo de compartir.
// Es la red de seguridad que NO depende de tener cuenta: la nube (opcional,
// desde 0.7.0) cubre la sincronización entre móviles, pero sin sesión esto es lo
// único que salva los datos de un móvil perdido sin exportar a mano.
//
// El payload es EL MISMO que el export manual (lo arma App.tsx): aquí solo se
// orquesta el "cada cuánto" y el "dónde", reutilizando lib/fileIO.ts.
import {
  canWriteLocalBackup,
  getLocalBackupSize,
  listLocalBackups,
  pruneLocalBackups,
  readLocalBackup,
  writeLocalBackup,
} from './fileIO';
import {
  getAutoBackupEnabled,
  getLastAutoBackupAt,
  setLastAutoBackupAt,
} from './appSettings';
import { spaceKey } from './dataSpace';
import { dateKey } from './utils';

/**
 * Subcarpeta (bajo documentDirectory) donde viven los backups automáticos. Una
 * por espacio de datos (lib/dataSpace.ts): las copias son de la persona, y sin
 * cuenta no se debe poder restaurar la de una cuenta.
 */
const autoBackupDir = (): string => spaceKey('backups').replace('@', '-');
/** Backups que se conservan; los más antiguos se van borrando (rotación). */
export const MAX_AUTO_BACKUPS = 7;
/** Intervalo mínimo entre backups automáticos: uno al día. */
export const AUTO_BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

/** ¿Toca hacer un backup automático ahora (activado y pasado el intervalo)? */
export function isAutoBackupDue(now: number = Date.now()): boolean {
  if (!canWriteLocalBackup() || !getAutoBackupEnabled()) return false;
  return now - getLastAutoBackupAt() >= AUTO_BACKUP_INTERVAL_MS;
}

/**
 * Escribe un backup, rota los antiguos y guarda la marca de tiempo. Devuelve la
 * URI del fichero escrito. No comprueba el intervalo: eso lo decide el llamante
 * con `isAutoBackupDue` (así el botón "backup ahora" puede forzarlo).
 */
export async function runAutoBackup(
  json: string,
  now: number = Date.now()
): Promise<string> {
  const fileName = `gymbro-backup-${dateKey(new Date(now))}.json`;
  const uri = await writeLocalBackup(autoBackupDir(), fileName, json);
  await pruneLocalBackups(autoBackupDir(), MAX_AUTO_BACKUPS);
  setLastAutoBackupAt(now);
  return uri;
}

/**
 * Copia de antes de borrar o reemplazar los datos de una cuenta (también en su
 * nube). Con la hora en el nombre: la del día lleva solo la fecha, y otra copia
 * ese mismo día la pisaría con lo que hubiera entonces (quizá ya nada). Entra
 * en la misma rotación y no mueve la marca de la copia diaria.
 */
export async function runBackupBeforeReplace(
  json: string,
  now: number = Date.now()
): Promise<string> {
  const at = new Date(now);
  const time = [at.getHours(), at.getMinutes(), at.getSeconds()]
    .map((n) => String(n).padStart(2, '0'))
    .join('');
  const fileName = `gymbro-backup-${dateKey(at)}-${time}.json`;
  const uri = await writeLocalBackup(autoBackupDir(), fileName, json);
  await pruneLocalBackups(autoBackupDir(), MAX_AUTO_BACKUPS);
  return uri;
}

export interface AutoBackupFile {
  fileName: string;
  /** Clave `YYYY-MM-DD` sacada del nombre (`gymbro-backup-AAAA-MM-DD.json`). */
  date: string | null;
  size: number;
}

// `AAAA-MM-DD.json` (la del día) o `AAAA-MM-DD-HHMMSS.json` (la de antes de
// borrar o reemplazar, ver runBackupBeforeReplace).
const BACKUP_DATE = /(\d{4}-\d{2}-\d{2})(?:-\d{6})?\.json$/;

/** Backups automáticos del dispositivo, el más reciente primero. */
export async function listAutoBackups(): Promise<AutoBackupFile[]> {
  const names = await listLocalBackups(autoBackupDir());
  const files = await Promise.all(
    names.map(async (fileName) => ({
      fileName,
      date: fileName.match(BACKUP_DATE)?.[1] ?? null,
      size: await getLocalBackupSize(autoBackupDir(), fileName),
    }))
  );
  return files.reverse();
}

export function readAutoBackup(fileName: string): Promise<string> {
  return readLocalBackup(autoBackupDir(), fileName);
}
