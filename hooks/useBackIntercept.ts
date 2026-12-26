import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

/**
 * Se queda con el "atrás" del móvil mientras `active` sea cierto (cerrar un
 * menú abierto, preguntar antes de perder lo escrito) en vez de dejar que la
 * navegación salga de la pantalla.
 *
 * Android avisa primero al ÚLTIMO que se apunta, y el de la navegación
 * (app/App.tsx) se apunta en el efecto del padre, después de los de la pantalla
 * recién montada: por eso este espera un turno.
 */
export function useBackIntercept(active: boolean, onBack: () => void) {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  useEffect(() => {
    if (!active) return;
    let subscription: ReturnType<typeof BackHandler.addEventListener> | null =
      null;
    const id = setTimeout(() => {
      subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        onBackRef.current();
        return true;
      });
    }, 0);
    return () => {
      clearTimeout(id);
      subscription?.remove();
    };
  }, [active]);
}
