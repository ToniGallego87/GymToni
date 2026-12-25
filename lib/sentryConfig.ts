// DSN del proyecto de Sentry (Settings → Client Keys). Es PÚBLICO: solo deja
// enviar errores, no leerlos. Vacío = avisos de cuelgues apagados: el SDK ni se
// carga ni se envía nada.
//
// Lo que se envía está contado en la política de privacidad (`data/legal.json`) y
// en Data Safety: si cambia, cambiarlos también. Pasos en .github/docs/SETUP.md.
export const SENTRY_DSN =
  'https://eb635b383f78249ba98bf477f15ba2fb@o4512662003712000.ingest.de.sentry.io/4512662006726736';
