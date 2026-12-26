import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { getToday } from '@lib/utils';

// El día de hoy como store único. La app vive en memoria de un día para otro:
// sin esto, lo que se calcula en un `useMemo` con `getToday()` seguía en ayer
// hasta que cambiaba otro dato (la hero en "completado", el Calendario con el
// borde de hoy en la casilla de ayer, los retos de la semana pasada).
//
// Dos disparos: volver a primer plano (los timers de JS se congelan en segundo
// plano) y la medianoche con la app abierta.

/** Margen tras la medianoche, para no leer aún el día que acaba. */
const AFTER_MIDNIGHT_MS = 1000;

const listeners = new Set<() => void>();
let today = getToday();
let midnight: ReturnType<typeof setTimeout> | null = null;

function refresh(): void {
  const next = getToday();
  if (next === today) return;
  today = next;
  for (const listener of Array.from(listeners)) listener();
}

function armMidnight(): void {
  if (midnight) clearTimeout(midnight);
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  midnight = setTimeout(
    () => {
      refresh();
      armMidnight();
    },
    next.getTime() - now.getTime() + AFTER_MIDNIGHT_MS
  );
}

AppState.addEventListener('change', (state) => {
  if (state !== 'active') return;
  refresh();
  armMidnight();
});
armMidnight();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Clave `YYYY-MM-DD` de hoy, viva: re-renderiza al cambiar el día. */
export function useToday(): string {
  return useSyncExternalStore(
    subscribe,
    () => today,
    () => today
  );
}
