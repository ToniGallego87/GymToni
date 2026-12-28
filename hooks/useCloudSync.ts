import { Dispatch, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import type { WorkoutAction, WorkoutRoutine } from '../types';
import { useSession } from '@lib/cloud/auth';
import {
  recordOwnedRoutineSaves,
  refreshLinkedRoutines,
} from '@lib/cloud/social';
import { registerSyncUser, syncNow } from '@lib/cloud/sync';
import { loadAppData } from '@lib/storage';
import { markSpaceSynced, useSpaceOwner } from '@lib/dataSpace';

// Sincronización de fondo (Fase 3). Mientras haya sesión, sincroniza al iniciar
// sesión, al volver la app a primer plano y deja el usuario registrado para el
// push automático tras cada escritura (lib/cloud/sync + lib/persistence). Si un
// sync falla o queda a medias, lo reintenta con espera creciente mientras la app
// esté en primer plano.
//
// Si el pull trae cambios, recarga el estado desde el SQLite ya actualizado y lo
// vuelca en el reducer (SET_APP_DATA) para reflejar en la UI lo bajado de la nube.
//
// Después refresca las rutinas ENLAZADAS de la comunidad: son de otra persona,
// así que el pull (que solo baja lo tuyo) no las toca, y sin este paso eran una
// foto del día en que se añadieron. Cada una que haya cambiado entra por
// UPDATE_ROUTINE: la persistencia no encola al outbox las enlazadas, así que el
// refresco se queda en local y no choca con la RLS del autor.
// `enabled` retrasa el arranque del sync: la app lo pone a true cuando ya ha
// pintado y está quieta. Sin eso, el primer `syncNow` salía a la vez que la
// hidratación —compitiendo por la misma BD— y su `SET_APP_DATA` podía caer en
// mitad de la apertura, repintando de golpe todas las pantallas montadas.
// Espera del primer reintento tras un sync fallido; se dobla en cada fallo
// seguido hasta el tope (15 s, 30 s, 1 min… 5 min).
const RETRY_FIRST_MS = 15_000;
const RETRY_MAX_MS = 5 * 60_000;

export function useCloudSync(
  dispatch: Dispatch<WorkoutAction>,
  routines: WorkoutRoutine[],
  enabled = true
): void {
  const { user, restoring } = useSession();
  // Con la sesión guardada esperando a renovarse no se sincroniza: sin token
  // válido supabase-js pide como anónimo, la RLS lo rechaza y el outbox acaba
  // descartando cambios tras sus reintentos. Lo hecho mientras tanto espera en
  // el outbox y sube al renovarse (el efecto vuelve a correr con la cuenta).
  // Y solo con el espacio de datos de esa cuenta abierto y cargado (ver
  // lib/spaces.ts): mientras se cambia de espacio, el sync espera.
  const spaceOwner = useSpaceOwner();
  const sessionUserId = restoring ? null : user?.id ?? null;
  const userId =
    sessionUserId && spaceOwner === sessionUserId ? sessionUserId : null;
  // Evita relanzar mientras uno está en vuelo (el motor ya tiene su mutex, pero
  // así no encolamos recargas de estado innecesarias).
  const inFlight = useRef(false);
  // Las rutinas en un ref: el sync las lee al arrancar, pero cambiarlas no
  // debe relanzarlo (se dispara por sesión y por primer plano, no por edición).
  const routinesRef = useRef(routines);
  routinesRef.current = routines;
  // Lo bajado está en la BD pero aún no en pantalla (no se pudo leer): el
  // siguiente sync ya no trae nada y sin esto no se volvería a intentar.
  const reloadPending = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    registerSyncUser(userId);
    if (!userId) return;

    let cancelled = false;
    // Reintento tras un sync fallido o a medias (sin red, sobre todo). Sin él,
    // la app esperaba al siguiente primer plano o a una escritura: quien entra
    // en su cuenta con mala cobertura veía la app vacía con la red ya de vuelta.
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let retryDelay = RETRY_FIRST_MS;
    const clearRetry = () => {
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = null;
    };
    const scheduleRetry = () => {
      clearRetry();
      // En segundo plano no: al volver a primer plano ya se sincroniza.
      if (cancelled || AppState.currentState !== 'active') return;
      retryTimer = setTimeout(() => {
        retryTimer = null;
        run();
      }, retryDelay);
      retryDelay = Math.min(retryDelay * 2, RETRY_MAX_MS);
    };

    const run = async () => {
      if (inFlight.current) return;
      inFlight.current = true;
      clearRetry();
      let ok = false;
      try {
        const { pulled, complete } = await syncNow(userId);
        if (pulled > 0) reloadPending.current = true;
        if (cancelled) return;
        let current = routinesRef.current;
        if (reloadPending.current) {
          const data = await loadAppData();
          if (cancelled) return;
          reloadPending.current = false;
          if (data) {
            dispatch({ type: 'SET_APP_DATA', payload: data });
            current = data.routines;
          }
        }
        ok = complete;
        const changed = await refreshLinkedRoutines(current);
        if (cancelled) return;
        for (const routine of changed) {
          dispatch({ type: 'UPDATE_ROUTINE', payload: routine });
        }
        // Con lo bajado ya en pantalla: un espacio recién estrenado deja de
        // esperar a su nube (ver `awaitingCloud` en lib/dataSpace.ts).
        if (complete) markSpaceSynced();
        // Recuento de "la han añadido N personas": apunta las de la comunidad
        // que tienes (también las añadidas antes de existir el recuento).
        await recordOwnedRoutineSaves(current, userId);
      } catch {
        // Sin red o error puntual. Se reintenta (abajo) solo si falló el
        // propio sync o leer lo bajado: lo de después (enlazadas, recuento)
        // espera al próximo disparo, o un fallo fijo suyo reintentaría sin fin.
      } finally {
        inFlight.current = false;
      }
      if (cancelled) return;
      if (ok) retryDelay = RETRY_FIRST_MS;
      else scheduleRetry();
    };

    run();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        retryDelay = RETRY_FIRST_MS;
        run();
      } else {
        clearRetry();
      }
    });

    return () => {
      cancelled = true;
      clearRetry();
      sub.remove();
    };
  }, [userId, dispatch, enabled]);
}
