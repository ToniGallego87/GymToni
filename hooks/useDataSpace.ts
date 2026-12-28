import { useCallback, useEffect, useRef, useState } from 'react';
import type { WorkoutAppData } from '../types';
import { useSession } from '@lib/cloud/auth';
import { getOpenSpace, getSpaceOwner, markSpaceReady } from '@lib/dataSpace';
import { switchDataSpace, type AdoptQuestion } from '@lib/spaces';

/**
 * Sigue a la sesión con el espacio de datos (lib/spaces.ts): al cerrar sesión
 * abre el de sin cuenta y al iniciarla el de esa cuenta. Una sola vez, en la
 * raíz, y solo con la app ya hidratada (`enabled`).
 *
 * `onSwitched` recibe los datos del espacio nuevo para volcarlos en la app;
 * después el espacio se da por listo y el sync de la cuenta arranca.
 * `onFailed` avisa de que el espacio ya es otro pero no se han podido leer sus
 * datos: en pantalla siguen los del anterior y no se puede seguir usando la app
 * con ellos (lo que se tocase se guardaría en el fichero del otro).
 * `question` es la pregunta pendiente de si lo de sin cuenta pasa a la cuenta;
 * se contesta con `answer`.
 */
export function useDataSpace(
  enabled: boolean,
  onSwitched: (data: WorkoutAppData) => void,
  onFailed: (error: unknown) => void
): {
  question: AdoptQuestion | null;
  answer: (adopt: boolean) => void;
} {
  const { user, loading } = useSession();
  const target = user?.id ?? null;
  const [question, setQuestion] = useState<AdoptQuestion | null>(null);
  // Un cambio a la vez; al acabar se vuelve a mirar (la sesión puede haber
  // cambiado otra vez mientras tanto, p. ej. con la pregunta abierta).
  const busy = useRef(false);
  // Cuenta con la que falló el último cambio: no se reintenta en bucle (el
  // sync sigue parado, porque el espacio abierto no es de esa cuenta).
  const failedFor = useRef<string | null | undefined>(undefined);
  const [round, setRound] = useState(0);
  const resolver = useRef<((adopt: boolean) => void) | null>(null);
  const onSwitchedRef = useRef(onSwitched);
  onSwitchedRef.current = onSwitched;
  const onFailedRef = useRef(onFailed);
  onFailedRef.current = onFailed;

  useEffect(() => {
    if (!enabled || loading || busy.current) return;
    if (failedFor.current === target) return;
    const open = getOpenSpace();
    if (open.owner === target && getSpaceOwner() !== undefined) return;
    busy.current = true;
    void (async () => {
      let usable = true;
      try {
        const data = await switchDataSpace(
          target,
          (q) =>
            new Promise<boolean>((resolve) => {
              resolver.current = resolve;
              setQuestion(q);
            })
        );
        if (data) onSwitchedRef.current(data);
        failedFor.current = undefined;
      } catch (error) {
        failedFor.current = target;
        console.error('Error cambiando de espacio de datos:', error);
        const now = getOpenSpace();
        usable = now.file === open.file && now.owner === open.owner;
        if (!usable) onFailedRef.current(error);
      } finally {
        busy.current = false;
        if (usable) {
          markSpaceReady();
          setRound((n) => n + 1);
        }
      }
    })();
  }, [enabled, loading, target, round]);

  const answer = useCallback((adopt: boolean) => {
    const resolve = resolver.current;
    resolver.current = null;
    setQuestion(null);
    resolve?.(adopt);
  }, []);

  return { question, answer };
}
