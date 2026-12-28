import { WorkoutLog, WorkoutDay, WorkoutRoutine } from '../types';
import { dateLocale, t } from './i18n';
import { theme } from './theme';

/**
 * Todos los días de una rutina: los del plan y los archivados (que salieron
 * del plan con entrenamientos). Para resolver el día de un entreno, nunca para
 * decidir qué se entrena.
 */
export function allRoutineDays(routine: WorkoutRoutine): WorkoutDay[] {
  return routine.archivedDays?.length
    ? [...routine.days, ...routine.archivedDays]
    : routine.days;
}

/**
 * Resuelve el día de un entreno por su id recorriendo todas las rutinas,
 * archivados incluidos: un día que salió del plan sigue pintando su historial.
 * Fuente única del bucle que Inicio, Detalle, el registro y el Calendario
 * reimplementaban por separado (getDay / getDayById / dayNumberForLog).
 */
export function findDayInRoutines(
  routines: WorkoutRoutine[],
  dayId: string
): WorkoutDay | undefined {
  for (const routine of routines) {
    const day = allRoutineDays(routine).find((d) => d.id === dayId);
    if (day) return day;
  }
  return undefined;
}

/** La rutina a la que pertenece un día (del plan o archivado). */
export function findRoutineOfDay(
  routines: WorkoutRoutine[],
  dayId: string
): WorkoutRoutine | undefined {
  return routines.find((routine) =>
    allRoutineDays(routine).some((d) => d.id === dayId)
  );
}

export function generateId(): string {
  const cryptoRef = (globalThis as { crypto?: { randomUUID?: () => string } })
    .crypto;
  if (cryptoRef?.randomUUID) {
    return cryptoRef.randomUUID();
  }

  // UUID v4 manual: Hermes no expone crypto.randomUUID.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

/** Mueve la fila `from` al hueco `to`; fuera de rango, la lista tal cual. */
export function moveRow<T>(rows: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= rows.length) return rows;
  const next = [...rows];
  const [moved] = next.splice(from, 1);
  next.splice(Math.min(to, next.length), 0, moved);
  return next;
}

/**
 * Una clave `YYYY-MM-DD` leída como fecha LOCAL, al mediodía.
 *
 * Las claves de día no llevan hora, así que hay que ponerle una para construir
 * el `Date` con el que se pinta. Se usa el mediodía y no la medianoche porque
 * es el punto del día que ningún salto horario puede mover de fecha; lo que se
 * ve es lo mismo, pero no depende de que la medianoche exista en el huso de
 * quien entrena.
 */
function dateFromKey(dateStr: string): Date {
  return new Date(`${dateStr}T12:00:00`);
}

/**
 * "12 jul" a partir de una clave `YYYY-MM-DD`.
 *
 * Fuente única del formato corto de fecha: lo escribían por su cuenta Cardio
 * (`dayMonth`, el rango de la semana) y Progreso por ejercicio (`shortDate`,
 * el eje de la gráfica y los récords) — la MISMA implementación letra por
 * letra bajo dos nombres distintos.
 */
export function shortDayMonth(dateStr: string): string {
  return dateFromKey(dateStr)
    .toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' })
    .replace('.', '');
}

/**
 * "Lun 12 jul" a partir de una clave `YYYY-MM-DD`: lo que se recuerda de un
 * entreno es el día de la semana, no el número. Si no es del año en curso
 * lleva el año ("Lun 12 jul 2025"). Fuente única de la fecha de un entreno:
 * historiales, registro, Detalle y Elige la sesión la escriben igual.
 */
export function weekdayDayMonth(
  dateStr: string,
  currentYear: number = new Date().getFullYear()
): string {
  const date = dateFromKey(dateStr);
  const weekday = date
    .toLocaleDateString(dateLocale, { weekday: 'short' })
    .replace('.', '');
  const year =
    date.getFullYear() === currentYear ? '' : ` ${date.getFullYear()}`;
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${shortDayMonth(
    dateStr
  )}${year}`;
}

/**
 * "12 de julio de 2025" a partir de una clave `YYYY-MM-DD`. El hermano largo
 * de `shortDayMonth`, con los mismos dos consumidores que lo tenían repetido
 * (Progreso por ejercicio y Logros).
 */
/** "ene 2026": mes y año, para decir desde cuándo sin alargar una línea. */
export function monthYear(dateStr: string): string {
  return new Date(
    Number(dateStr.slice(0, 4)),
    Number(dateStr.slice(5, 7)) - 1,
    1
  ).toLocaleDateString(dateLocale, { month: 'short', year: 'numeric' });
}

export function longDate(dateStr: string): string {
  return dateFromKey(dateStr)
    .toLocaleDateString(dateLocale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    .replace('.', '');
}
/**
 * Día de una fecha como clave `YYYY-MM-DD` en la zona horaria DEL MÓVIL.
 *
 * Fuente única de "qué día es este instante" en toda la app. Antes se sacaba
 * con `toISOString()`, que es UTC: en husos con desfase, un entreno metido de
 * madrugada se guardaba con la fecha del día anterior y el calendario marcaba
 * "hoy" en la casilla equivocada. El día de la app es el del reloj de quien
 * entrena, no el de Greenwich.
 */
export function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getToday(): string {
  return dateKey(new Date());
}

/** El ajuste de descanso tal como se lee: "2:30" o, a cero, "Sin descanso". */
export function restDurationLabel(seconds: number): string {
  return seconds > 0 ? formatRestTime(seconds) : t('Sin descanso');
}

/**
 * Segundos de descanso en `m:ss` ("150" → "2:30"). Fuente única del formateo
 * que la ficha de la rutina y el registro tenían duplicado con dos nombres
 * (`formatTime` / `formatTimerLabel`) y el mismo cuerpo.
 *
 * La cuenta atrás EN CURSO usa su propio formato (`mm:ss`, con los minutos
 * rellenados) en `ExerciseInputField`: ahí el ancho fijo evita que el número
 * baile mientras corre.
 */
export function formatRestTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${rest.toString().padStart(2, '0')}`;
}

/**
 * Duración de un entreno para enseñarla: en minutos hasta la hora ("52" min) y
 * en horas a partir de ahí ("1:25" h), para no tener que pasar "85 min" a
 * horas de cabeza. Separa cifra y unidad porque la tira del Detalle las pinta
 * en dos líneas; el subtítulo del registro las junta.
 */
export function formatWorkoutDuration(totalMinutes: number): {
  value: string;
  unit: string;
} {
  const minutes = Math.round(totalMinutes);
  if (minutes < 60) return { value: String(minutes), unit: 'min' };
  const rest = minutes % 60;
  return {
    value: `${Math.floor(minutes / 60)}:${rest.toString().padStart(2, '0')}`,
    unit: 'h',
  };
}

/**
 * Combina una fecha (YYYY-MM-DD) con la hora de un timestamp de referencia.
 * Se usa al reasignar un entreno a otro día: cambia el día pero conserva la
 * hora, para que `createdAt` (con el que se ordenan y agrupan las semanas)
 * siga el nuevo día manteniendo el orden intradía frente a otras sesiones.
 */
export function combineDateWithTime(
  dateStr: string,
  baseTimestamp: number
): number {
  const base = new Date(baseTimestamp);
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(
    year,
    month - 1,
    day,
    base.getHours(),
    base.getMinutes(),
    base.getSeconds(),
    base.getMilliseconds()
  ).getTime();
}

/**
 * Devuelve un timestamp comparable para un log.
 * Prioriza createdAt; si falta, deriva de la fecha (YYYY-MM-DD); si no, 0.
 */
export function getLogTimestamp(log: WorkoutLog | null | undefined): number {
  if (!log) return 0;
  if (typeof log.createdAt === 'number' && Number.isFinite(log.createdAt)) {
    return log.createdAt;
  }
  if (log.date) {
    return new Date(`${log.date}T00:00:00`).getTime();
  }
  return 0;
}

/**
 * Día de un log como clave `YYYY-MM-DD`, comparable con `getToday()`. Usa la
 * fecha guardada y, si el log es antiguo (o viene de un backup) y no la trae,
 * la deriva de `createdAt` con el MISMO criterio que `getToday()` (día local):
 * es la ÚNICA forma de responder "¿es de hoy?" en la app. Hermana de
 * `getLogTimestamp`: la misma caída a `createdAt`, pero en día en vez de
 * instante.
 *
 * La caída es por valor vacío (`||`), no solo por `undefined`: un `date: ""`
 * de un backup manipulado tiene que resolverse igual que la ausencia del campo.
 */
export function logDateKey(log: WorkoutLog): string {
  return log.date || dateKey(new Date(log.createdAt));
}

/**
 * Días desde que se pide borrar la cuenta hasta el borrado definitivo. El mismo
 * plazo usa supabase/functions/purge-deleted-accounts.
 */
export const ACCOUNT_DELETION_GRACE_DAYS = 30;

/** Día (`YYYY-MM-DD`, huso del móvil) en que se borrará una cuenta. */
export function accountPurgeDateKey(requestedAt: string): string {
  const purge = new Date(requestedAt);
  purge.setDate(purge.getDate() + ACCOUNT_DELETION_GRACE_DAYS);
  return dateKey(purge);
}

/**
 * Recorta un texto a `max` caracteres de verdad (puntos de código), no a
 * unidades UTF-16 como `slice`: un `slice` puede partir un emoji por la mitad y
 * dejar un carácter suelto que Postgres rechaza, tumbando el lote entero al
 * subirlo. Cuenta igual que el `char_length` de los CHECK de la nube.
 */
export function truncateText(text: string, max: number): string {
  if (text.length <= max) return text;
  const chars = Array.from(text);
  return chars.length <= max ? text : chars.slice(0, max).join('');
}

export type ImprovementKind = 'up' | 'down' | 'neutral';

/**
 * Color del tema para un tipo de mejora (verde sube / rojo baja / ámbar igual).
 * Fuente única para que las pantallas no reimplementen el mapeo tipo→color.
 */
export function getImprovementColor(kind: ImprovementKind): string {
  return kind === 'up'
    ? theme.colors.success
    : kind === 'down'
    ? theme.colors.error
    : theme.colors.warning;
}
