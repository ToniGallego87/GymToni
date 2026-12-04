import { t } from '../i18n';

/**
 * ¿El fallo es de red (sin cobertura, nube que no responde)? No es culpa de lo
 * pedido: el sync no lo cuenta como intento y lo reintenta luego.
 */
export function isNetworkError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e);
  return /network request failed|fetch failed|timeout|failed to fetch/i.test(
    msg
  );
}

/**
 * ¿Se le puede decir a la persona "sin conexión"? Como `isNetworkError`, menos
 * el "statement timeout" de Postgres: ahí la nube sí responde (va lenta), y
 * pedir que revise su internet sería mentirle.
 */
export function isOfflineError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e);
  return isNetworkError(e) && !/statement timeout/i.test(msg);
}

/**
 * Texto para enseñar un fallo de la nube: los de red, "Sin conexión" en vez de
 * "popular_routines: TypeError: Network request failed".
 */
export function cloudErrorMessage(e: unknown): string {
  if (isOfflineError(e)) {
    return t('Sin conexión. Compruébala e inténtalo de nuevo.');
  }
  return e instanceof Error ? e.message : String(e);
}
