import { useSyncExternalStore } from 'react';

/**
 * Cola de "premios" por avisar: un reto superado, un logro desbloqueado o una
 * subida de nivel. La alimenta `useRecordAccountLevel` (la raíz)
 * al detectar lo nuevo, y la consume `App.tsx`, que enseña un popup por
 * premio, en orden, o un resumen si son muchos. Store de módulo con suscriptores, como `level.ts`.
 *
 * Nada se guarda aquí: lo que ya se ha avisado se recuerda en ajustes
 * (`challengeWins` para los retos, `seenBadges` para los logros), así que un
 * premio no se repite aunque se reinicie la app.
 */
export type Award =
  | {
      kind: 'challenge';
      name: string;
      icon: string;
      description: string;
      xp: number;
    }
  | {
      kind: 'badge';
      name: string;
      icon: string;
      description: string;
      xp: number;
    }
  | { kind: 'level'; level: number };

type Listener = () => void;
const listeners = new Set<Listener>();
let queue: Award[] = [];

function emit() {
  for (const listener of Array.from(listeners)) listener();
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getQueue(): Award[] {
  return queue;
}

export function pushAwards(awards: Award[]): void {
  if (awards.length === 0) return;
  queue = [...queue, ...awards];
  emit();
}

/** Quita el primero de la cola (el popup que se acaba de cerrar). */
export function shiftAward(): void {
  if (queue.length === 0) return;
  queue = queue.slice(1);
  emit();
}

/** Vacía la cola: el resumen los enseña todos de una vez. */
export function clearAwards(): void {
  if (queue.length === 0) return;
  queue = [];
  emit();
}

/**
 * A partir de cuántos premios en cola se enseña UN resumen en vez de un popup
 * por cada uno. Importar o restaurar un historial soltaba una veintena
 * seguidos, todos con su "¡Genial!".
 */
export const AWARDS_SUMMARY_FROM = 4;

export interface AwardsSummary {
  /** Nivel al que se llega (el más alto de la cola), o null si no se sube. */
  level: number | null;
  /** Retos y logros, en el orden en que cayeron. */
  items: Exclude<Award, { kind: 'level' }>[];
  /** Puntos que suman todos. */
  xp: number;
}

export function summarizeAwards(awards: Award[]): AwardsSummary {
  const items: AwardsSummary['items'] = [];
  let level: number | null = null;
  let xp = 0;
  for (const award of awards) {
    if (award.kind === 'level') {
      level = Math.max(level ?? 0, award.level);
    } else {
      items.push(award);
      xp += award.xp;
    }
  }
  return { level, items, xp };
}

/** Cola de premios pendientes de avisar, reactiva. */
export function useAwards(): Award[] {
  return useSyncExternalStore(subscribe, getQueue, getQueue);
}
