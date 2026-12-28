import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { haptics, REST_TIMER_VIBRATION } from './haptics';
import { setPipAutoEnter } from './pipTimer';
import { hideRestCountdown, showRestCountdown } from './restAlert';
import { theme } from './theme';
import { t } from './i18n';
import {
  getStoredRestTimerSeconds,
  setStoredRestTimerSeconds,
} from './appSettings';

// expo-notifications no existe en web: se carga solo en nativo.
const Notifications: typeof import('expo-notifications') | null =
  Platform.OS !== 'web' ? require('expo-notifications') : null;

// El temporizador de DESCANSO de la app, entero: la cuenta atrás, su
// notificación y la ventanita flotante.
//
// Vive AQUÍ y no en la pantalla de registro a propósito. Cuando era estado de
// esa pantalla, la navegación —montaje condicional por `screen.type`— lo
// desmontaba al salir, y con él se iban las tres cosas a la vez: la cuenta, el
// aviso programado y la ventanita. Resultado absurdo: minimizar la app entera
// conservaba el descanso (el PiP lo tenía resuelto) pero tocar "Calendario"
// para mirar algo entre serie y serie lo mataba. Como singleton, el descanso
// sobrevive a la navegación y solo muere cuando toca (ver `stopRestTimer`).
//
// Se guarda `endAt` (marca ABSOLUTA) y no los segundos que quedan: quien pinte
// resta contra el reloj, así que no puede haber dos cuentas desincronizadas y
// da igual cuánto tiempo estuviera el JS congelado en segundo plano.

export const REST_TIMER_CHANNEL_ID = 'rest-timer-v5';

export interface RestTimerSnapshot {
  /** Momento (Date.now) en el que arrancó: con `endAt` da el total, para la
   * rueda de progreso del registro. Un "+30s" mueve `endAt`, no esto. */
  startAt: number;
  /** Momento (Date.now) en el que termina el descanso. */
  endAt: number;
  /** Ejercicio que lo lanzó: el registro lo usa para saber en qué tarjeta va. */
  exerciseId: string;
  /** El que toca al acabar: el mismo o, si ya está completo, el siguiente. */
  exerciseName: string;
  /** Día de la rutina, para poder volver a su registro desde fuera. */
  dayId: string;
  dayName: string;
  routineId: string;
}

type Listener = () => void;

const listeners = new Set<Listener>();
let current: RestTimerSnapshot | null = null;
let notificationId: string | null = null;
let expiry: ReturnType<typeof setTimeout> | null = null;

export function getRestTimer(): RestTimerSnapshot | null {
  return current;
}

function publish(next: RestTimerSnapshot | null): void {
  if (current === next) return;
  current = next;
  for (const listener of Array.from(listeners)) listener();
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Descanso en curso (null si no hay ninguno). */
export function useRestTimer(): RestTimerSnapshot | null {
  return useSyncExternalStore(subscribe, getRestTimer, getRestTimer);
}

/** Segundos que quedan de un descanso, contra el reloj. Nunca negativo. */
export function restSecondsLeft(snapshot: RestTimerSnapshot | null): number {
  if (!snapshot) return 0;
  return Math.max(0, Math.ceil((snapshot.endAt - Date.now()) / 1000));
}

/**
 * Cuenta atrás viva del descanso en curso. La comparten la tarjeta del registro
 * y la ventanita flotante: las dos restan contra el mismo `endAt`, así que no
 * pueden marcar segundos distintos.
 */
export function useRestSecondsLeft(): number {
  const timer = useRestTimer();
  const [seconds, setSeconds] = useState(() => restSecondsLeft(timer));

  useEffect(() => {
    if (!timer) {
      setSeconds(0);
      return;
    }
    const tick = () => setSeconds(restSecondsLeft(timer));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  return seconds;
}

// ─────────────────────── Aviso de descanso terminado ───────────────────────

// Lo que aguanta en pantalla: para verlo al coger el móvil tras la vibración.
const FINISHED_NOTICE_MS = 15_000;
let finished: RestTimerSnapshot | null = null;
let finishedTimeout: ReturnType<typeof setTimeout> | null = null;

function setFinished(next: RestTimerSnapshot | null): void {
  if (finishedTimeout) clearTimeout(finishedTimeout);
  finishedTimeout = next
    ? setTimeout(() => setFinished(null), FINISHED_NOTICE_MS)
    : null;
  if (finished === next) return;
  finished = next;
  for (const listener of Array.from(listeners)) listener();
}

export function getFinishedRest(): RestTimerSnapshot | null {
  return finished;
}

/** Quita el aviso de "Descanso finalizado" (su ×). */
export function dismissFinishedRest(): void {
  setFinished(null);
}

/**
 * El descanso que acaba de llegar a cero (no el que se salta), durante unos
 * segundos: el registro lo dice en el sitio de la cuenta atrás, que antes solo
 * desaparecía. Se va con la siguiente serie, con otro descanso o con su ×.
 */
export function useFinishedRest(): RestTimerSnapshot | null {
  return useSyncExternalStore(subscribe, getFinishedRest, getFinishedRest);
}

// ──────────────── Descanso por defecto (ajuste de la persona) ────────────────
//
// Cuánto dura un descanso al arrancarlo. Es un ajuste del USUARIO, no de cada
// rutina: nadie descansa distinto según el plan, y tenerlo por rutina obligaba
// a repetirlo al crear o copiar una, lo dejaba bajo candado en las enlazadas de
// la comunidad y viajaba dentro del QR al compartir. Se edita desde
// Configuración (con el tema y el idioma) y desde el ⋯ del registro, y las dos
// escriben AQUÍ. Persiste con los demás ajustes de la app (appSettings), no en
// la BD de dominio.

export const DEFAULT_REST_SECONDS = 150;

// Topes y salto del ajuste. El descanso se toca con dos flechas (Configuración,
// `ValueStepper`), así que el rango tiene que ser cerrado: medio minuto por
// pulsación, de 0 (sin descanso) a 5 minutos. Más allá de 5 no hay descanso
// entre series que se cuente en minutos, y el paso de 30 s es el mismo que el
// "+30 s" de la cuenta atrás.
export const REST_STEP_SECONDS = 30;
export const MIN_REST_SECONDS = 0;
export const MAX_REST_SECONDS = 300;

/** Ajusta el descanso por defecto en pasos de 30 s dentro del rango. */
export function stepRestDuration(steps: number): void {
  const next =
    Math.round(getRestDuration() / REST_STEP_SECONDS) * REST_STEP_SECONDS +
    steps * REST_STEP_SECONDS;
  setRestDuration(Math.min(MAX_REST_SECONDS, Math.max(MIN_REST_SECONDS, next)));
}

const durationListeners = new Set<Listener>();
let restDuration = getStoredRestTimerSeconds() ?? DEFAULT_REST_SECONDS;

/** Descanso por defecto, en segundos (0 = sin descanso). */
export function getRestDuration(): number {
  return restDuration;
}

export function setRestDuration(seconds: number): void {
  // 0 es un valor válido (quien no descansa entre series lo baja a 0:00); lo
  // que no se acepta es un negativo ni un NaN del campo de texto del registro.
  if (!Number.isFinite(seconds) || seconds < 0) return;
  const next = Math.round(seconds);
  setStoredRestTimerSeconds(next);
  if (next === restDuration) return;
  restDuration = next;
  for (const listener of Array.from(durationListeners)) listener();
}

/**
 * Semilla de la migración (lib/db): el descanso que tenía la rutina activa
 * cuando el ajuste era por rutina. Solo cuenta si la persona aún no ha fijado
 * el suyo; después, no hace nada.
 */
export function seedRestDuration(seconds: number): void {
  if (getStoredRestTimerSeconds() !== null) return;
  setRestDuration(seconds);
}

function subscribeDuration(listener: Listener): () => void {
  durationListeners.add(listener);
  return () => {
    durationListeners.delete(listener);
  };
}

/** Descanso por defecto, vivo: re-renderiza al cambiarlo desde cualquier sitio. */
export function useRestDuration(): number {
  return useSyncExternalStore(
    subscribeDuration,
    getRestDuration,
    getRestDuration
  );
}

// ─────────────────────────── Notificación del final ───────────────────────────

async function cancelNotification(): Promise<void> {
  const pending = notificationId;
  notificationId = null;
  if (!pending || !Notifications) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(pending);
  } catch (error) {
    console.error('Error canceling timer notification:', error);
  }
}

// Identificador fijo del aviso de descanso: en Android, uno nuevo con el mismo
// id SUSTITUYE al que siga en la bandeja en vez de apilarse (serie a serie se
// juntaban varios "Descanso finalizado" iguales). Siempre hay como mucho uno, y
// es el del último descanso.
const REST_NOTIFICATION_ID = 'rest-timer';

// Quita de la bandeja el aviso de un descanso anterior que no se tocó: al
// empezar otro descanso, meter la serie o cerrar el día ya no dice nada útil.
async function dismissPresentedRestNotification(): Promise<void> {
  if (!Notifications) return;
  try {
    // Por su id fijo primero: si la bandeja no devuelve el `data` del aviso,
    // el filtro de abajo no lo encontraría.
    await Notifications.dismissNotificationAsync(REST_NOTIFICATION_ID).catch(
      () => undefined
    );
    const presented = await Notifications.getPresentedNotificationsAsync();
    await Promise.all(
      presented
        .filter(
          (n) =>
            (n.request.content.data as Record<string, unknown> | undefined)
              ?.source === 'rest-timer'
        )
        .map((n) =>
          Notifications!.dismissNotificationAsync(n.request.identifier)
        )
    );
  } catch (error) {
    console.error('Error dismissing timer notification:', error);
  }
}

async function scheduleNotification(
  seconds: number,
  snapshot: RestTimerSnapshot
): Promise<void> {
  if (!Notifications || seconds <= 0) return;
  await cancelNotification();
  await dismissPresentedRestNotification();

  try {
    notificationId = await Notifications.scheduleNotificationAsync({
      identifier: REST_NOTIFICATION_ID,
      content: {
        title: t('Descanso finalizado'),
        // Con el ejercicio: con la pantalla bloqueada es lo que hay que saber.
        body: snapshot.exerciseName
          ? t('Sigue con {exercise}', { exercise: snapshot.exerciseName })
          : t('Es hora de tu siguiente serie'),
        icon: 'notification_icon',
        color: theme.colors.primary,
        sound: 'default',
        vibrate: REST_TIMER_VIBRATION,
        priority: Notifications.AndroidNotificationPriority.MAX,
        // Tocar el aviso abre el registro de ese día (ver App.tsx).
        data: {
          source: 'rest-timer',
          dayId: snapshot.dayId,
          routineId: snapshot.routineId,
        },
      } as any,
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + seconds * 1000),
        channelId: REST_TIMER_CHANNEL_ID,
      },
    });
  } catch (error) {
    console.error('Error scheduling timer notification:', error);
  }
}

// ───────────────────────────── Ciclo de vida ─────────────────────────────

function disarmExpiry(): void {
  if (expiry) {
    clearTimeout(expiry);
    expiry = null;
  }
}

// Un final atendido más tarde que esto es que el móvil tenía la app congelada
// (pantalla apagada): con ella viva, el `setTimeout` salta a su hora.
const FROZEN_END_MS = 5000;

let endedFrozen = false;
const frozenEndListeners = new Set<Listener>();

/**
 * Avisa al volver a la app de un descanso que acabó con ella congelada: ahí solo
 * pudo avisar la notificación, que Android quizá retrasó (ver RestAlertOffer).
 */
export function onRestEndedFrozen(listener: Listener): () => void {
  frozenEndListeners.add(listener);
  return () => {
    frozenEndListeners.delete(listener);
  };
}

function closeExpired(): void {
  if (current && Date.now() - current.endAt > FROZEN_END_MS) endedFrozen = true;
  notificationId = null;
  // Antes de soltarlo: si no, entre los dos avisos la tarjeta se quitaba.
  setFinished(current);
  publish(null);
  setPipAutoEnter(false);
  hideRestCountdown();
}

// Cierra el descanso al llegar a cero y vibra. La notificación ya ha sonado
// sola en ese instante, así que aquí no hay nada que cancelar.
function armExpiry(endAt: number): void {
  disarmExpiry();
  expiry = setTimeout(
    () => {
      expiry = null;
      haptics.restDone();
      closeExpired();
    },
    Math.max(0, endAt - Date.now())
  );
}

/**
 * Arranca (o reinicia) el descanso. Enciende de paso la entrada automática en
 * la ventanita flotante: minimizar la app solo la abre si hay cuenta atrás.
 */
export function startRestTimer(
  input: Omit<RestTimerSnapshot, 'startAt' | 'endAt'> & { seconds: number }
): void {
  setFinished(null);
  const { seconds, ...rest } = input;
  const safeSeconds = Math.round(seconds);
  // Ajuste a 0:00 = sin descanso: ni cuenta ni aviso. Antes arrancaba una de un
  // segundo, con su vibración y su notificación en cada serie. Si quedaba uno
  // de antes de cambiar el ajuste, se cierra: la serie ya está metida.
  if (!(safeSeconds > 0)) {
    if (current) stopRestTimer();
    return;
  }
  const now = Date.now();
  const snapshot: RestTimerSnapshot = {
    ...rest,
    startAt: now,
    endAt: now + safeSeconds * 1000,
  };

  publish(snapshot);
  setPipAutoEnter(true);
  armExpiry(snapshot.endAt);
  showRestCountdown(snapshot.endAt, snapshot.exerciseName);
  void scheduleNotification(safeSeconds, snapshot);
}

/** Alarga el descanso en curso (el "+30s"). Reprograma también el aviso. */
export function extendRestTimer(extraSeconds: number): void {
  if (!current) return;

  const snapshot: RestTimerSnapshot = {
    ...current,
    endAt: current.endAt + extraSeconds * 1000,
  };
  publish(snapshot);
  armExpiry(snapshot.endAt);
  showRestCountdown(snapshot.endAt, snapshot.exerciseName);
  void scheduleNotification(restSecondsLeft(snapshot), snapshot);
}

/**
 * Corta el descanso: lo que hace el "Saltar" de la tarjeta y el de la barra
 * flotante. Cancela el aviso, que si no sonaría con el descanso ya cerrado.
 *
 * NAVEGAR NO LLAMA A ESTO: salir del registro a mirar el calendario entre serie
 * y serie no es dar por terminado el descanso, que era justo el defecto.
 */
export function stopRestTimer(): void {
  disarmExpiry();
  setFinished(null);
  publish(null);
  setPipAutoEnter(false);
  hideRestCountdown();
  void cancelNotification();
  // Y el aviso que ya sonó y sigue en la bandeja: cortar el descanso es meter
  // la última serie del día o saltarlo, y "Es hora de tu siguiente serie" se
  // quedaba ahí con el día ya cerrado.
  void dismissPresentedRestNotification();
}

/**
 * Descarta un descanso ya vencido. Hace falta porque los timers de JS se
 * congelan con la app en segundo plano: al volver, el `setTimeout` del final
 * puede seguir sin dispararse aunque la hora ya haya pasado (el usuario se
 * habrá enterado por la notificación, que sí corre en el sistema).
 */
export function syncRestTimer(): void {
  if (!current || restSecondsLeft(current) > 0) return;
  disarmExpiry();
  closeExpired();
}

// Reconciliación al volver a primer plano, por lo mismo de arriba. Suscripción
// de módulo (mismo patrón que `glassTokens`): el store es un singleton y vive
// tanto como la app.
AppState.addEventListener('change', (next) => {
  if (next !== 'active') return;
  syncRestTimer();
  // Aparte de `syncRestTimer`: al volver, el `setTimeout` atrasado puede haber
  // cerrado el descanso antes de llegar aquí.
  if (!endedFrozen) return;
  endedFrozen = false;
  for (const listener of Array.from(frozenEndListeners)) listener();
});
