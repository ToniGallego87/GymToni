import type { ErrorEvent } from '@sentry/react-native';
import { SENTRY_DSN } from './sentryConfig';

const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]+/g;
const UUID = /[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}/gi;
// Los filtros de Supabase van en la dirección (`?user_id=eq.…`).
const URL_QUERY = /(https?:\/\/[^\s?#"']+)[?#][^\s"']*/g;

/** Quita de un mensaje de error lo que puede señalar a una persona. */
export function scrubText(text: string): string {
  return text
    .replace(URL_QUERY, '$1')
    .replace(JWT, '[token]')
    .replace(EMAIL, '[email]')
    .replace(UUID, '[id]');
}

/**
 * Deja en el aviso solo lo que sirve para arreglar el cuelgue: el error, dónde
 * pasó, el modelo de móvil y la versión. `extra` se va entero porque ahí mete el
 * SDK el objeto lanzado cuando no es un `Error` (una fila de Supabase, p. ej.).
 * De `user` queda el id aleatorio de la instalación, que solo sirve para saber a
 * cuántos móviles les pasa.
 */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  const { extra, request, breadcrumbs, user, ...rest } = event;
  return {
    ...rest,
    ...(rest.message ? { message: scrubText(rest.message) } : null),
    ...(user?.id ? { user: { id: user.id } } : null),
    ...(rest.exception
      ? {
          exception: {
            ...rest.exception,
            values: rest.exception.values?.map((item) => ({
              ...item,
              ...(item.value ? { value: scrubText(item.value) } : null),
            })),
          },
        }
      : null),
  };
}

/**
 * Enciende los avisos de cuelgues. Lo primero que hace la app
 * (`app/_layout.tsx`): un fallo al arrancar es el que más importa. El SDK se
 * carga con `require` para que sin DSN, en web y en desarrollo no cueste nada.
 */
export function initCrashReports(): void {
  if (!SENTRY_DSN || __DEV__) return;
  const { Platform } = require('react-native') as typeof import('react-native');
  if (Platform.OS === 'web') return;

  try {
    const Sentry =
      require('@sentry/react-native') as typeof import('@sentry/react-native');
    Sentry.init({
      dsn: SENTRY_DSN,
      sendDefaultPii: false,
      // Contar sesiones es analítica de uso, y la app no lleva.
      enableAutoSessionTracking: false,
      sendClientReports: false,
      // El rastro previo (consola, peticiones, toques) puede llevar datos.
      maxBreadcrumbs: 0,
      beforeBreadcrumb: () => null,
      beforeSend: scrubEvent,
      // Quedarse sin red no es un fallo de la app.
      ignoreErrors: ['Network request failed'],
    });
  } catch (error) {
    console.error('Error encendiendo los avisos de cuelgues:', error);
  }
}
