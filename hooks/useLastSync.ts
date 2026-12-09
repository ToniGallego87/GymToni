import { useEffect, useState } from 'react';
import { getLastSync, subscribeLastSync } from '@lib/cloud/sync';

/**
 * Hora de la última sincronización de la cuenta, al día aunque sincronice el
 * fondo (useCloudSync) con la pantalla abierta. Sin cuenta, null.
 */
export function useLastSync(userId: string | null | undefined): number | null {
  const [lastSync, setLastSync] = useState<number | null>(null);

  useEffect(() => {
    if (!userId) {
      setLastSync(null);
      return;
    }
    let active = true;
    const read = () => {
      getLastSync(userId).then((ts) => {
        if (active) setLastSync(ts);
      });
    };
    read();
    const unsubscribe = subscribeLastSync((changed) => {
      if (changed === userId) read();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [userId]);

  return lastSync;
}
