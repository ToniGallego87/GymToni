import { useSyncExternalStore } from 'react';

/**
 * Qué enseña el Calendario. Fuera de la pantalla porque la barra de pestañas
 * también lo mira: con Cardio elegido, su píldora va en lavanda. Store de módulo
 * con suscriptores, como `lib/openWorkout.ts`: en el estado de la raíz, cada
 * cambio repintaría la app entera.
 */
export type CalendarMode = 'fuerza' | 'cardio';

const listeners = new Set<() => void>();
let mode: CalendarMode = 'fuerza';

const getCalendarMode = (): CalendarMode => mode;

export function setCalendarMode(next: CalendarMode): void {
  if (next === mode) return;
  mode = next;
  for (const listener of Array.from(listeners)) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCalendarMode(): CalendarMode {
  return useSyncExternalStore(subscribe, getCalendarMode, getCalendarMode);
}
