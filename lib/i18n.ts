// i18n minimalista: la CLAVE es el texto en español (idioma fuente de la app)
// y solo existe diccionario para inglés. Si falta una traducción se muestra el
// español (nunca rompe).
//
// El idioma se aplica EN CALIENTE (igual que el tema, ver themeStore): el valor
// inicial se lee de forma síncrona al evaluar el módulo, pero `setLanguage`
// reasigna los bindings vivos (`language`/`dateLocale`/`decimalSeparator`) y
// avisa a los suscriptores para re-renderizar el árbol, sin reiniciar el bundle.
// Por eso NO deben capturarse estos valores en constantes de módulo: hay que
// leerlos en cada render/llamada (t(), toLocaleDateString(dateLocale), etc.).
//
// Placeholders: t('Importados {n} días', { n: 3 }).
import { getStoredLanguage, Language, setStoredLanguage } from './appSettings';
import { useSyncExternalStore } from 'react';

export let language: Language = getStoredLanguage();

// Locale para toLocaleDateString y similares.
export let dateLocale = language === 'en' ? 'en-GB' : 'es-ES';

// Separador decimal del idioma: coma en español, punto en inglés.
//
// IMPORTANTE: los datos se GUARDAN y se PARSEAN siempre con punto (`rawInput`
// separa las series por comas: "60x8, 60x8" — una coma decimal ahí partiría la
// serie en dos, y los regex de parsers.ts/cardio.ts esperan punto). Así que la
// coma vive solo en los extremos: al pintar (localizeDecimals) y al teclear
// (canonicalDecimals / parseTypedNumber).
export let decimalSeparator = language === 'en' ? '.' : ',';

// Separador de MILES del idioma: punto en español (12.450), coma en inglés
// (12,450). Es el espejo del decimal y viaja con él: pintar "12.450" en inglés
// se lee como doce coma cuarenta y cinco.
export let thousandsSeparator = language === 'en' ? ',' : '.';

// --- Store de idioma (versión + suscriptores), espejo de themeStore ---
type LangListener = () => void;
const langListeners = new Set<LangListener>();
let langVersion = 0;

function subscribeLanguage(listener: LangListener): () => void {
  langListeners.add(listener);
  return () => {
    langListeners.delete(listener);
  };
}

/** Para las cachés de módulo que guardan textos ya traducidos. */
export function getLanguageVersion(): number {
  return langVersion;
}

// Cambia el idioma en caliente: reasigna los bindings vivos, persiste y avisa a
// los suscriptores (la raíz se re-renderiza y todo el árbol relee los t()).
export function setLanguage(next: Language): void {
  if (next === language) return;
  language = next;
  dateLocale = next === 'en' ? 'en-GB' : 'es-ES';
  decimalSeparator = next === 'en' ? '.' : ',';
  thousandsSeparator = next === 'en' ? ',' : '.';
  setStoredLanguage(next);
  langVersion += 1;
  for (const listener of Array.from(langListeners)) listener();
}

// Suscribe la RAÍZ del árbol a los cambios de idioma (re-render en cada cambio,
// como useThemeVersion). Ningún componente está memoizado, así que la cascada
// llega a todos y los t() inline se recalculan. Lo que NO se recalcula solo es
// lo memoizado: un `useMemo` cuyo resultado lleve textos traducidos (o cifras
// con coma/punto) tiene que llevar esta versión en sus dependencias.
export function useLanguageVersion(): number {
  return useSyncExternalStore(
    subscribeLanguage,
    getLanguageVersion,
    getLanguageVersion
  );
}

/** Tiempo relativo corto y localizado: "hace un momento", "hace 3 min", "hace 2 h". */
export function formatAgo(ts: number): string {
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return t('hace un momento');
  const m = Math.round(s / 60);
  if (m < 60) return t('hace {n} min', { n: m });
  const h = Math.round(m / 60);
  if (h < 24) return t('hace {n} h', { n: h });
  const d = Math.round(h / 24);
  return t('hace {n} d', { n: d });
}

/** Pinta los decimales de un texto ("12.6 km/h" → "12,6 km/h") en el idioma. */
export function localizeDecimals(text: string): string {
  if (decimalSeparator === '.') return text;
  return text.replace(/(\d)\.(\d)/g, `$1${decimalSeparator}$2`);
}

/**
 * Redondea a 1 decimal, quita el ".0" innecesario y pinta el decimal con el
 * separador del idioma (coma en español). Es formato de PINTADO: los datos se
 * guardan siempre con punto (ver `canonicalDecimals`).
 */
export function fmtNum(n: number): string {
  const r = Math.round(n * 10) / 10;
  return localizeDecimals(Number.isInteger(r) ? String(r) : r.toFixed(1));
}

/**
 * Entero con el separador de MILES del idioma: 12450 → "12.450" (es) /
 * "12,450" (en). A mano y no con `toLocaleString`, que en el runtime de
 * Android puede venir sin datos de ICU y devolver el número pelado.
 */
export function fmtInt(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, thousandsSeparator);
}

/** Pasa a punto lo tecleado por el usuario, que puede venir con coma. */
export function canonicalDecimals(text: string): string {
  return text.replace(',', '.');
}

/** Lee un número tecleado por el usuario (admite coma o punto). */
export function parseTypedNumber(text: string): number {
  return parseFloat(canonicalDecimals(text));
}

const EN: Record<string, string> = {};

/**
 * ¿Esta clave tiene traducción registrada? Solo para el test que recorre los
 * `t('…')` del código y falla si alguno se ha quedado sin entrada: `t()` cae al
 * español en silencio, así que sin esta red la app se va quedando a medio
 * traducir sin que nada avise.
 */
export function hasEnglish(text: string): boolean {
  return Object.prototype.hasOwnProperty.call(EN, text);
}

/** Traducción inglesa de una clave, sin mirar el idioma activo (o undefined). */
export function englishOf(text: string): string | undefined {
  return EN[text];
}

export function t(
  text: string,
  params?: Record<string, string | number>
): string {
  let out = language === 'en' ? EN[text] ?? text : text;
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      out = out.split(`{${key}}`).join(String(value));
    }
  }
  return out;
}

// Registra las traducciones al inglés. Se declara aparte (abajo) para que el
// diccionario grande no tape la lógica del módulo.
function register(entries: Record<string, string>) {
  Object.assign(EN, entries);
}

register({
  // Navegación y pantallas
  Fuerza: 'Strength',
  Cardio: 'Cardio',
  Calendario: 'Calendar',
  Perfil: 'Profile',
  Inicio: 'Home',
  Rutinas: 'Routines',
  Rutina: 'Routine',
  Datos: 'Data',
  Configuración: 'Settings',
  Versión: 'Version',

  // Perfil
  'Progreso por ejercicio': 'Progress by exercise',
  'Datos y nube': 'Data & cloud',
  'Temporizador de descanso': 'Rest timer',
  'Entre series, en saltos de 30 s (hasta 5:00)':
    'Between sets, in 30 s steps (up to 5:00)',
  'Con la pantalla apagada, Android puede avisarte más de un minuto tarde. Permite "Alarmas y recordatorios" y sonará a su hora.':
    'With the screen off, Android may alert you over a minute late. Allow "Alarms & reminders" and it will go off on time.',
  'Avisar a su hora': 'Alert me on time',
  '¿El aviso del descanso llegó tarde?': 'Was your rest alert late?',
  Arreglar: 'Fix it',
  'Sin perfil': 'No profile',
  'Editar perfil': 'Edit profile',
  'Completar perfil': 'Complete profile',
  'Sin biografía: cuéntale a la gente qué entrenas.':
    'No bio yet: tell people what you train.',
  'Tu foto y tu nombre son lo que ve la gente en Comunidad.':
    'Your photo and name are what people see in Community.',
  'Sin cuenta': 'No account',
  'Inicia sesión para tener perfil público.':
    'Sign in to have a public profile.',
  'El perfil público vive en tu cuenta: inicia sesión en Datos y nube para poder guardarlo.':
    'Your public profile lives in your account: sign in in Data & cloud to save it.',
  'Copias, exportar/importar y cuenta en la nube':
    'Backups, export/import and cloud account',
  Sincronizado: 'Synced',
  'Sesión iniciada': 'Signed in',
  'Sesiones cardio': 'Cardio sessions',

  // Configuración
  Tema: 'Theme',
  Oscuro: 'Dark',
  Claro: 'Light',
  Idioma: 'Language',
  Novedades: "What's new",
  'de {name}': 'by {name}',
  Añadida: 'Added',
  'Resultados para «{q}»': 'Results for “{q}”',
  'Nada para «{q}»': 'Nothing for “{q}”',
  'Cerrar búsqueda': 'Close search',
  'Qué ha cambiado en la última versión': 'What changed in the latest version',
  'Novedades de la versión': "What's new in version",

  // Aviso de actualización disponible
  'Hay una versión nueva': 'A new version is available',
  'Ya está disponible en Google Play. Actualiza para tenerlo todo al día.':
    "It's already on Google Play. Update to get the latest.",
  'Ahora no': 'Not now',
  Tienes: 'You have',

  // Inicio / hero
  'Añade una rutina': 'Add a routine',
  'Rutina cerrada': 'Closed routine',
  Empezamos: "Let's start",
  'Cambiar de rutina': 'Change routine',
  '{n} de {total} días esta semana': '{n} of {total} days this week',
  'En curso': 'In progress',
  'mejor que la vez anterior': 'better than last time',
  'Ver el entreno': 'View workout',
  'Aún sin cardio': 'No cardio yet',
  'Añadir más': 'Add more',
  'Apuntar cardio': 'Log cardio',
  Preparada: 'Prepared',
  'Solo cardio': 'Cardio only',
  'Registro de cardio': 'Cardio log',
  '¡Semana completada!': 'Week completed!',
  'Compartir resultados': 'Share results',
  'Continúa tu entrenamiento': 'Continue your workout',
  'Entrenamiento completado': 'Workout completed',
  'Empezar entrenamiento': 'Start workout',
  'Sin mejora': 'No improvement',
  'Tu punto de partida': 'Your starting point',
  'de mejora': 'improvement',
  'frente a la vez anterior': 'vs. last time',
  'Borrar nota': 'Delete note',
  'Terminar nota': 'Finish note',
  '{n} % de mejora': '{n}% improvement',
  'semanas seguidas': 'weeks in a row',
  Semana: 'Week',
  Descarga: 'Deload',
  'Marcar semana de descarga': 'Mark as deload week',
  'Quitar semana de descarga': 'Unmark deload week',
  'Marcar como semana de descarga': 'Mark as deload week',
  '¿Marcar semana de descarga?': 'Mark as deload week?',
  'Se borrarán los datos ya insertados de esta sesión para prepararla como descarga (menos series y peso más ligero). ¿Continuar?':
    'The data already entered in this session will be cleared to set it up as a deload (fewer sets and lighter weight). Continue?',
  'Peso sugerido más ligero': 'Lighter suggested weight',
  'Semana completa': 'Full week',
  '1 día': '1 day',
  '{n} días': '{n} days',
  '{n} de {total} días': '{n} of {total} days',
  'el de hoy a medias': "today's in progress",
  '¿Mover el día?': 'Move the day?',
  Mover: 'Move',
  'Este movimiento vacía una semana y recalcula racha, progreso e hitos. ¿Continuar?':
    'This move empties a week and recalculates streak, progress and achievements. Continue?',
  'Este movimiento reorganiza una semana ya completada y recalcula racha, progreso e hitos. ¿Continuar?':
    'This move reorganizes an already completed week and recalculates streak, progress and achievements. Continue?',
  'Ver hitos de la semana': "See the week's milestones",
  'Más opciones': 'More options',
  'Ver detalle': 'View details',
  Volver: 'Back',
  'Consultar detalles de esta rutina': 'View this routine in detail',
  'Aún no tienes rutinas': "You don't have any routines yet",
  'Crea la primera aquí abajo o cógela de la comunidad':
    'Create your first one below or grab one from the community',
  // Situación de una rutina en la lista (y su lectura para el lector de pantalla)
  'La que entrenas': 'The one you train',
  'Sin estrenar': 'Not started yet',
  Cerrada: 'Closed',
  'Cerrada el {date}': 'Closed on {date}',
  'En Inicio': 'On Home',
  'Ver en Inicio': 'Show on Home',
  '{name}. {status}. {days}': '{name}. {status}. {days}',
  '(copia)': '(copy)',
  '(copia {n})': '(copy {n})',
  'Copiada como "{name}"': 'Copied as "{name}"',
  '¿Eliminar rutina?': 'Delete routine?',
  'Eliminar rutina': 'Delete routine',
  '¿Eliminar entrenamiento?': 'Delete workout?',
  'Esta acción no se puede deshacer. ¿Estás seguro?':
    'This cannot be undone. Are you sure?',

  // Selector de día
  'Elige la sesión': 'Pick a session',
  Día: 'Day',
  'Selecciona el día que vas a registrar': "Select the day you'll log",
  '{n} ejercicios': '{n} exercises',
  'Tu evolución por ejercicio': 'Your progress by exercise',
  '1 ejercicio': '1 exercise',

  // Registro de entrenamiento
  'Entreno completado': 'Workout complete',
  'Buscar GIF': 'Search GIF',
  'Cronometrar el ejercicio': 'Time this exercise',
  'Rellena primero los datos': 'Fill in the data first',
  'El peso y las repeticiones no pueden ser negativos':
    'Weight and reps cannot be negative',
  'Valor demasiado alto (máx. {max}kg / {reps} reps)':
    'Value too high (max. {max}kg / {reps} reps)',
  'Valor no válido: usa solo números': 'Invalid value: numbers only',
  'Plegar día': 'Collapse day',
  'Desplegar día': 'Expand day',
  'Nota del ejercicio': 'Exercise note',
  // Nota de la SESIÓN (el contexto del día), distinta de la del ejercicio
  'Nota de la sesión': 'Session note',
  'Añadir nota de la sesión': 'Add a session note',
  'Ej: gym lleno, cambié banca por mancuernas':
    'E.g.: gym was packed, swapped bench for dumbbells',
  'Descanso finalizado': 'Rest over',
  'Cerrar aviso': 'Close notice',
  'Cuenta atrás del descanso': 'Rest countdown',
  'Sigue con {exercise}': 'Next up: {exercise}',
  'Guardar {ord} serie': 'Save {ord} set',
  'Corregir la serie': 'Edit this set',
  'hasta {n} s': 'until {n} s',
  '¡A por la siguiente serie!': 'On to the next set!',
  'Es hora de tu siguiente serie': 'Time for your next set',
  Objetivo: 'Target',
  'Esta sesión': 'This session',
  'Peso · kg': 'Weight · kg',
  Repeticiones: 'Reps',
  Segundos: 'Seconds',
  'Añadir serie': 'Add set',
  'Añadir {ord} serie': 'Add {ord} set',
  'Añadir última serie': 'Add last set',
  'Serie extra': 'Extra set',
  'Serie saltada': 'Skipped set',
  'Sube: llegaste al tope de reps': 'Go up: you hit the top of the rep range',
  'Solo la barra ({kg} kg)': 'Just the bar ({kg} kg)',
  'Por lado: {plates} · barra {kg}': 'Per side: {plates} · bar {kg}',
  'Barra: {kg} kg': 'Bar: {kg} kg',
  'Cambiar el peso de la barra': 'Change the bar weight',
  'Peso de la barra': 'Bar weight',
  'Se guarda para «{name}».': 'Saved for “{name}”.',
  'En kg, hasta {max}': 'In kg, up to {max}',
  'Ver el historial del ejercicio': 'See the exercise history',
  'Sin datos previos: hoy marcas la referencia':
    'No previous data: today sets the mark',
  '{a} de {b} series hechas': '{a} of {b} sets done',
  'Saltar resto': 'Skip remaining',
  'Saltar ejercicio': 'Skip exercise',
  Parar: 'Stop',
  'Saltar descanso': 'Skip rest',
  'Hasta la siguiente serie': 'Until your next set',
  'Hasta el siguiente ejercicio': 'Until your next exercise',
  'Añadir 30 segundos': 'Add 30 seconds',
  'Usar {n}s': 'Use {n}s',
  'Borrar serie {n}': 'Delete set {n}',
  Corregir: 'Edit',
  '¡Ánimo con la rutina!': 'Enjoy the routine!',

  // Cardio
  'Añadir cardio': 'Add cardio',
  Añadir: 'Add',
  'Selecciona la disciplina': 'Pick the discipline',
  'Selecciona el tipo de cardio': 'Choose the cardio type',
  'Correr en cinta': 'Treadmill run',
  'Andar en cinta': 'Treadmill walk',
  'Correr en exterior': 'Outdoor run',
  'Bici estática': 'Stationary bike',
  Elíptica: 'Elliptical',
  Otro: 'Other',
  'Especifica el tipo de ejercicio': 'Specify the exercise type',
  'Ej: Escalador, Remo, etc.': 'E.g.: Stair climber, Rowing, etc.',
  '≈ {n} kcal': '≈ {n} kcal',
  'Sin velocidad no se calculan kcal': 'No speed, no kcal estimate',
  Deshacer: 'Undo',
  'Serie borrada': 'Set deleted',
  'Ejercicio saltado': 'Exercise skipped',
  'Cardio borrado': 'Cardio deleted',
  Minutos: 'Minutes',
  'Pendiente %': 'Incline %',
  'kcal estimadas con {kg} kg · Pon tu peso':
    'kcal estimated at {kg} kg · Set your weight',
  'Poner mi peso': 'Set my weight',
  'semana pasada': 'last week',
  'hace un momento': 'just now',
  'hace {n} min': '{n} min ago',
  'hace {n} h': '{n} h ago',
  'hace {n} d': '{n} d ago',
  'hace 7 días': '7 days ago',
  'media diaria': 'daily average',
  'mejor día': 'best day',
  'desde la semana 1': 'since week 1',
  Historial: 'History',
  'este mes': 'this month',
  'Quién sigue tus entrenos': 'Who follows your workouts',
  'Perfiles que sigues': 'Profiles you follow',
  '1 persona te sigue': '1 person follows you',
  '{n} personas te siguen': '{n} people follow you',
  'Sigues a 1 persona': 'You follow 1 person',
  'Sigues a {n} personas': 'You follow {n} people',
  'Sin entrenar': 'Not trained',
  '{day}: sin entrenar': '{day}: not trained',
  'Día sin entrenar': 'Day not trained',
  'Esa semana se cerró sin «{day}», así que no cuenta como completa ni suma en la racha. Si lo entrenaste y no lo apuntaste, toca su fecha en el Calendario.':
    'That week closed without «{day}», so it does not count as complete and adds nothing to your streak. If you trained it but did not log it, tap its date in the Calendar.',
  'Ir al calendario': 'Go to calendar',
  'En este móvil': 'On this phone',
  'Exportar e importar': 'Export and import',
  Fichero: 'File',
  'Reemplaza lo que hay en la nube por lo de este móvil.':
    'Replaces what is in the cloud with what is on this phone.',
  'Reparar la nube': 'Repair the cloud',
  'Solo si la sincronización no cuadra: sube este móvil entero a la nube o bájala entera a este móvil.':
    "Only if sync doesn't add up: upload this whole phone to the cloud, or download the whole cloud to this phone.",
  'Tu cuenta y lo que guarda en la nube. Tienes {n} días para recuperarla iniciando sesión.':
    'Your account and what it stores in the cloud. You have {n} days to recover it by signing in.',
  'Un fichero con todas las rutinas y entrenamientos, para guardarlo aparte o pasarlo a otro móvil. Importar uno reemplaza lo que hay.':
    'A file with all your routines and workouts, to keep elsewhere or move to another phone. Importing one replaces what you have.',
  'Zona de peligro': 'Danger zone',
  'Días archivados': 'Archived days',
  'Quitar del plan': 'Remove from plan',
  'Salieron del plan con entrenamientos: su historial se sigue viendo.':
    'They left the plan with workouts logged: their history is still shown.',
  'Volver al plan': 'Back to plan',
  'Volver al plan: {name}': 'Back to plan: {name}',
  '«{name}» tiene entrenamientos: sale del plan y los días se renumeran, pero lo ya hecho se sigue viendo en tu historial. Puedes devolverlo desde «Días archivados», al pie de la rutina en edición.':
    '«{name}» has workouts: it leaves the plan and the days are renumbered, but what you did is still shown in your history. You can bring it back from «Archived days», at the bottom of the routine while editing.',
  '¿Quitar el día del plan?': 'Remove the day from the plan?',
  'Semana completa: {n} días': 'Full week: {n} days',
  'Sube {n} %': 'Up {n}%',
  'Sube {n}': 'Up {n}',
  'Baja {n}': 'Down {n}',
  'Baja {n} %': 'Down {n}%',
  'Igual que la anterior': 'Same as last time',
  'Semana incompleta: {n} de {total} días':
    'Incomplete week: {n} of {total} days',
  '% frente a la vez anterior': '% vs the previous time',
  ejercicios: 'exercises',
  'series / semana': 'sets / week',
  'Pulsa para indicar tu peso': 'Tap to set your weight',
  'Pulsa para actualizarlo': 'Tap to update it',
  '{d} kg desde el anterior': '{d} kg since the previous one',
  '{n} registros': '{n} entries',
  Evolución: 'Trend',
  'Tu peso': 'Your weight',
  mes: 'month',
  Velocidad: 'Speed',
  'Cargar más': 'Load more',
  sesión: 'session',
  sesiones: 'sessions',

  // Calendario
  'Sin entrenamientos': 'No workouts',
  'Guarda una sesión para verla reflejada en el calendario.':
    'Save a session to see it on the calendar.',
  Enero: 'January',
  Febrero: 'February',
  Marzo: 'March',
  Abril: 'April',
  Mayo: 'May',
  Junio: 'June',
  Julio: 'July',
  Agosto: 'August',
  Septiembre: 'September',
  Octubre: 'October',
  Noviembre: 'November',
  Diciembre: 'December',
  Lun: 'Mon',
  Mar: 'Tue',
  Mié: 'Wed',
  Jue: 'Thu',
  Vie: 'Fri',
  Sáb: 'Sat',
  Dom: 'Sun',

  // Datos
  'Exportar datos': 'Export data',
  'Exportando…': 'Exporting…',
  'Importar datos': 'Import data',
  'Carga un fichero exportado con rutinas y entrenamientos.':
    'Load an exported file with routines and workouts.',
  'Importando…': 'Importing…',
  'Borrar datos': 'Clear data',
  'Elimina todas las rutinas y entrenamientos guardados.':
    'Deletes all saved routines and workouts.',
  'Esta acción eliminará los datos actuales y los reemplazará con los del fichero. ¿Estás seguro?':
    'This will delete your current data and replace it with the file contents. Are you sure?',
  'Esta acción borrará toda la información guardada en la app.':
    'This will erase all data stored in the app.',
  'Elimina tus rutinas y entrenamientos de este móvil, de la nube y de tus otros dispositivos.':
    'Deletes your routines and workouts from this phone, the cloud and your other devices.',
  'Esta acción eliminará los datos actuales, también en la nube y en tus otros dispositivos, y los reemplazará con los del fichero. ¿Estás seguro?':
    'This will delete your current data, also in the cloud and on your other devices, and replace it with the file contents. Are you sure?',
  'Se borrarán tus rutinas y entrenamientos de este móvil, de la nube y de tus otros dispositivos, y tus rutinas públicas dejarán de verse en Comunidad. Antes se guarda una copia en este móvil: desde Copias de seguridad puedes recuperarlo todo.':
    'Your routines and workouts will be deleted from this phone, the cloud and your other devices, and your public routines will no longer show in Community. A copy is saved on this phone first: you can get everything back from Backups.',
  'Datos importados': 'Data imported',
  'Datos exportados': 'Data exported',
  'Datos eliminados': 'Data wiped',
  'No se pudo completar la acción': 'The action could not be completed',
  'El fichero no tiene el formato esperado':
    'The file does not have the expected format',
  'El fichero contiene datos con un formato no válido':
    'The file contains data in an invalid format',
  'El fichero no tiene rutinas ni entrenamientos':
    'The file has no routines or workouts',
  'Espera a que tus datos terminen de bajar de la nube y vuelve a probar.':
    'Wait for your data to finish downloading from the cloud and try again.',
  'Hace falta conexión: el cambio también se hace en la nube.':
    'You need a connection: the change is also made in the cloud.',
  'Exportación completada': 'Export completed',
  'Backup guardado en:': 'Backup saved to:',
  'Tu cuenta': 'Your account',
  Cuenta: 'Account',
  Sincronización: 'Sync',
  'Copias de seguridad': 'Backups',
  'Reemplazar o borrar': 'Replace or wipe',
  'Copia automática': 'Automatic backup',
  'Guarda una copia en el dispositivo al abrir la app, una vez al día.':
    'Saves a copy on the device when the app opens, once a day.',
  'Última copia: {date}': 'Last backup: {date}',
  Nunca: 'Never',
  'Guardar copia en el móvil': 'Save a copy on this phone',
  'Subir copia a la nube': 'Upload a copy to the cloud',
  'Copia subida a la nube': 'Copy uploaded to the cloud',
  'Subiendo…': 'Uploading…',
  Restaurar: 'Restore',
  'Reemplaza lo que hay en este móvil por lo que haya guardado en la nube.':
    'Replaces what is on this phone with whatever is stored in the cloud.',
  'Restaurar desde la nube': 'Restore from the cloud',
  'Restaurar una copia del móvil': 'Restore a backup from this phone',
  'Vuelve a los datos de una de las copias automáticas de los últimos días.':
    'Go back to the data in one of the automatic backups from the last few days.',
  'Se reemplazarán los datos actuales por los de la copia del {date}. ¿Continuar?':
    'Your current data will be replaced with the backup from {date}. Continue?',
  'Se reemplazarán los datos actuales, también en la nube y en tus otros dispositivos, por los de la copia del {date}. ¿Continuar?':
    'Your current data, also in the cloud and on your other devices, will be replaced with the backup from {date}. Continue?',
  'Copia restaurada': 'Backup restored',
  'Rutina cerrada: el nombre y la descripción ya no se cambian. Los días y ejercicios, sí.':
    'Closed routine: its name and description can no longer change. Its days and exercises can.',
  'Restaurando…': 'Restoring…',
  'Se reemplazarán los datos de este dispositivo por los de la nube. ¿Continuar?':
    "This device's data will be replaced with the cloud's. Continue?",
  'Datos restaurados desde la nube': 'Data restored from the cloud',
  'Escribe email y contraseña': 'Enter your email and password',
  'Te hemos enviado un código a tu correo': 'We sent a code to your inbox',
  'Ese email ya tiene cuenta. Inicia sesión.':
    'That email already has an account. Sign in.',
  'Te hemos enviado un código a': 'We sent a code to',
  'Escribe el código del correo': 'Enter the code from the email',
  'Cuenta confirmada': 'Account confirmed',
  'Código reenviado': 'Code resent',
  Confirmar: 'Confirm',
  'Confirmando…': 'Confirming…',
  'Reenviar código': 'Resend code',
  'Reenviando…': 'Resending…',
  'Cambiar email': 'Change email',
  // Recuperar la contraseña (Datos y nube)
  '¿Has olvidado la contraseña?': 'Forgot your password?',
  'Escribe tu email para recuperar la contraseña':
    'Enter your email to reset your password',
  'Si hay una cuenta con ese email, te llegará un código':
    'If there is an account with that email, you will get a code',
  'Para cambiar la contraseña, escribe el código enviado a':
    'To change your password, enter the code sent to',
  'Nueva contraseña': 'New password',
  'La contraseña necesita al menos {n} caracteres':
    'Your password needs at least {n} characters',
  'Cambiar contraseña': 'Change password',
  'Contraseña cambiada': 'Password changed',
  'Volver a iniciar sesión': 'Back to sign in',
  'Contraseña actual': 'Current password',
  'Contraseña cambiada, pero no se pudo cerrar la sesión en tus otros dispositivos.':
    'Password changed, but your other devices could not be signed out.',
  'Sin conexión. Compruébala e inténtalo de nuevo.':
    'No connection. Check it and try again.',
  'La contraseña actual no es correcta.':
    'The current password is not correct.',
  'La contraseña no es correcta.': 'The password is not correct.',
  'Al cambiarla se cerrará la sesión en tus otros dispositivos.':
    'Changing it will sign you out on your other devices.',
  // Eliminar la cuenta (Datos y nube)
  'Eliminar la cuenta': 'Delete account',
  'Eliminando…': 'Deleting…',
  'Tu cuenta se oculta ahora y se borrará en {n} días; hasta entonces puedes recuperarla iniciando sesión. Se borrarán tu email, perfil, foto, entrenos, rutinas privadas, actividad, likes y seguidores. Tus rutinas públicas y tus comentarios se quedan en Comunidad sin tu nombre, como «Cuenta eliminada»: revisa que no incluyan datos personales. Tus datos de este móvil se quedan con la cuenta: vuelven si la recuperas. Si los quieres guardar, expórtalos antes.':
    'Your account is hidden now and will be deleted in {n} days; until then you can recover it by signing in. Your email, profile, photo, workouts, private routines, activity, likes and followers will be deleted. Your public routines and comments stay in Community without your name, as “Deleted account”: check they contain no personal data. Your data on this phone stays with the account: it comes back if you recover it. If you want to keep it, export it first.',
  'Entiendo que pasado el plazo no se puede deshacer':
    'I understand that after this period it cannot be undone',
  'Se eliminará en {n} días. Si cambias de idea, inicia sesión antes y recuperarás tus datos.':
    'It will be deleted in {n} days. If you change your mind, sign in before then and you will get your data back.',
  'Cuenta eliminada': 'Deleted account',
  'Cuenta pendiente de eliminar': 'Account pending deletion',
  'Pediste eliminar esta cuenta. Se borrará el {date}, salvo que la recuperes ahora.':
    'You asked to delete this account. It will be deleted on {date} unless you recover it now.',
  'Recuperar mi cuenta': 'Recover my account',
  'Recuperando…': 'Recovering…',
  'No se pudo recuperar la cuenta. Comprueba la conexión.':
    'The account could not be recovered. Check your connection.',
  'El plazo para recuperar esta cuenta ha terminado.':
    'The period to recover this account has ended.',
  'Esta cuenta ya no existe': 'This account no longer exists',
  'Algunos datos de este móvil pertenecen a otra cuenta y no se pueden subir a esta.':
    'Some data on this phone belongs to another account and cannot be uploaded to this one.',
  'No se pudo eliminar la cuenta. Comprueba la conexión e inténtalo de nuevo.':
    'The account could not be deleted. Check your connection and try again.',
  'Código correcto. Elige la contraseña nueva para':
    'Code accepted. Choose the new password for',
  'Dejarlo para luego': 'Do it later',
  'Mostrar contraseña': 'Show password',
  'Ocultar contraseña': 'Hide password',
  'Reenviar código en {n} s': 'Resend code in {n} s',
  // Errores de Supabase Auth (lib/cloud/auth.ts → authErrorMessage)
  'Hemos enviado demasiados correos. Espera un poco y vuelve a intentarlo.':
    'We have sent too many emails. Wait a little and try again.',
  'Demasiados intentos seguidos. Espera un minuto y vuelve a intentarlo.':
    'Too many attempts in a row. Wait a minute and try again.',
  'El código ha caducado o no es correcto. Pide otro.':
    'The code has expired or is wrong. Ask for a new one.',
  'La contraseña nueva tiene que ser distinta de la anterior.':
    'The new password must be different from the old one.',
  'Esa contraseña es demasiado débil. Prueba con otra más larga.':
    'That password is too weak. Try a longer one.',
  'Revisa el email: no parece válido.':
    'Check the email: it does not look valid.',
  'Email o contraseña incorrectos.': 'Wrong email or password.',
  'Confirma la cuenta con el código que te enviamos.':
    'Confirm your account with the code we sent you.',
  'Inicia sesión para guardar tus datos en la nube y usarlos en varios dispositivos. La app funciona igual sin cuenta.':
    'Sign in to store your data in the cloud and use it on several devices. The app works the same without an account.',
  'Crea la cuenta con tu email y una contraseña.':
    'Create your account with your email and a password.',
  '¿No tienes cuenta? Crear cuenta': 'No account? Create one',
  '¿Ya tienes cuenta? Iniciar sesión': 'Already have an account? Sign in',
  'Tus cambios se sincronizan solos con la nube y con tus otros dispositivos.':
    'Your changes sync on their own with the cloud and your other devices.',
  'Última sincronización': 'Last sync',
  'Aún sin sincronizar': 'Not synced yet',
  'Sincronizar ahora': 'Sync now',
  'Sincronizando…': 'Syncing…',
  'Entrando…': 'Signing in…',
  'Crear cuenta': 'Create account',
  'Creando…': 'Creating…',
  'Cerrar sesión': 'Sign out',
  '¿Cerrar sesión?': 'Sign out?',
  'No se pudo cerrar la sesión. Inténtalo de nuevo.':
    'Could not sign out. Please try again.',
  'La sesión aún no se ha renovado. Se sincronizará sola en cuanto lo haga.':
    "Your session hasn't been renewed yet. Syncing will resume automatically once it is.",
  'No se ha podido renovar la sesión (sin conexión o la nube no responde). Sigue abierta y se renovará sola; lo que hagas mientras tanto se subirá entonces.':
    'Could not renew the session (no connection or the cloud is not responding). You are still signed in and it will renew by itself; anything you do meanwhile will be uploaded then.',
  'Cerrando sesión…': 'Signing out…',
  'Tus entrenos y rutinas se guardan con tu cuenta, en este móvil y en la nube, y vuelven al iniciar sesión otra vez. Sin sesión, la app empieza vacía.':
    'Your workouts and routines are kept with your account, on this phone and in the cloud, and come back when you sign in again. Signed out, the app starts empty.',
  Contraseña: 'Password',
  'Guardando…': 'Saving…',
  'Backup guardado en el dispositivo': 'Backup saved on the device',
  'No se seleccionó ningún archivo': 'No file selected',
  'No se pudo leer el archivo': 'Could not read the file',
  'No se pudo acceder al archivo seleccionado':
    'Could not access the selected file',
  'No se encontró una carpeta disponible para exportar':
    'No folder available for export',

  // Nueva rutina
  'Nueva rutina': 'New routine',
  'Nombre (ej: Rutina {n})': 'Name (e.g. Routine {n})',
  'Descripción (opcional)': 'Description (optional)',
  'Ej: Push pesado': 'E.g.: Heavy push',
  'Ej: Push, Pierna, Torso…': 'E.g.: Push, Legs, Upper…',
  'Elegir una de la comunidad': 'Pick one from the community',
  'Elegir icono': 'Pick icon',
  Series: 'Sets',
  reps: 'reps',
  seg: 'sec',
  'Añadir ejercicio': 'Add exercise',
  'Ejercicio adicional · no es de este día':
    'Extra exercise · not part of this day',
  'Añadir día': 'Add day',
  'Quitar día': 'Remove day',
  // Quitar un día del formulario de "Nueva rutina" (se confirma antes)
  '¿Quitar el día?': 'Remove the day?',
  'Se quitará del formulario junto con los ejercicios que le hayas puesto. ¿Continuar?':
    'It will be removed from the form along with the exercises you gave it. Continue?',
  'Quitar ejercicio': 'Remove exercise',
  'Editar {name}': 'Edit {name}',
  // Editar un día de la rutina: nombre e icono en el mismo modal
  'Editar día': 'Edit day',
  'Nombre del día': 'Day name',
  Icono: 'Icon',
  // La rutina es de otra persona: sus ajustes no se tocan
  '¿Eliminar el día?': 'Delete the day?',
  'Se elimina «{name}» de la rutina y los días se renumeran.':
    'This removes "{name}" from the routine and the days are renumbered.',
  'Crear rutina': 'Create routine',
  'Primeros pasos': 'First steps',
  'Crea una rutina o trae una de la comunidad':
    'Create a routine or bring one from the community',
  'Registra tu primer día, serie a serie': 'Log your first day, set by set',
  'Mira cómo progresas semana a semana': 'See how you progress week by week',
  'Crear a partir de texto plano': 'Create from plain text',
  'Día 1: Empuje\n- Press banca 4x6-8\n- Press militar 3x8-10\n\nDía 2: Tirón\n- Dominadas 4x8\n- Plancha 3x30 s':
    'Day 1: Push\n- Bench press 4x6-8\n- Overhead press 3x8-10\n\nDay 2: Pull\n- Pull-ups 4x8\n- Plank 3x30 s',
  'Pégala como la tengas: cada día con su nombre ("Día 1: Empuje") y debajo un ejercicio por línea ("Press banca 4x8", "Plancha 3x30 s"). Después lo revisas todo antes de crearla.':
    'Paste it as you have it: each day with its name ("Day 1: Push") and one exercise per line below ("Bench press 4x8", "Plank 3x30 s"). You can review everything before creating it.',
  'No se reconoció ninguna rutina en el texto':
    'No routine recognised in the text',
  'Importados {n} días': '{n} days imported',
  'Importado 1 día': '1 day imported',
  'Máximo 7 días': '7 days maximum',
  'Añade al menos un día': 'Add at least one day',
  'Falta el título del Día {n}': 'Day {n} is missing a title',
  'Faltan ejercicios en el Día {n}': 'Day {n} is missing exercises',
  'Nueva rutina creada': 'New routine created',
  'No se pudo crear la rutina': 'Could not create the routine',
  'Selecciona un icono para este día': 'Pick an icon for this day',

  // Detalle de rutina
  'Editar rutina': 'Edit routine',
  Descripción: 'Description',
  'Nombre de la rutina': 'Routine name',
  'Compartir por QR': 'Share via QR',
  'Enviar a alguien': 'Send to someone',
  'Sin cardio esta semana': 'No cardio this week',
  '1 sesión esta semana': '1 session this week',
  '{n} sesiones esta semana': '{n} sessions this week',
  'Entrenando desde {date}': 'Training since {date}',
  '1 entreno en {month}': '1 workout in {month}',
  '{n} entrenos en {month}': '{n} workouts in {month}',
  '1 día de cardio en {month}': '1 cardio day in {month}',
  '{n} días de cardio en {month}': '{n} cardio days in {month}',
  '{a} de {b} logros': '{a} of {b} badges',
  'Sin cuenta: solo en este móvil': 'No account: only on this phone',
  'Rutina copiada al portapapeles': 'Routine copied to clipboard',
  'No se pudo copiar la rutina': 'Could not copy the routine',

  // Importar por enlace (el que viaja dentro del QR)
  'Pegar el enlace de una rutina': 'Paste a routine link',
  'Si tienes el código QR delante, apunta con la cámara del móvil y GymBro se abrirá solo con la rutina. Si te han pasado el enlace, pégalo aquí.':
    "If you have the QR code in front of you, point your phone's camera at it and GymBro will open with the routine. If someone sent you the link, paste it here.",
  'Pega el enlace del QR aquí.': 'Paste the QR link here.',
  'Enlace no válido. Usa el enlace copiado desde "Compartir por QR".':
    'Invalid link. Use the link copied from "Share via QR".',

  // Logros / póster
  Hitos: 'Milestones',
  'Compartir vídeo': 'Share video',
  'Compartir imagen': 'Share image',
  'Montando vídeo…': 'Putting the video together…',
  'ENTRENA ESTA RUTINA': 'TRAIN THIS ROUTINE',
  'ENTRENA CONMIGO': 'TRAIN WITH ME',
  'Generando…': 'Generating…',
  'Generando vídeo… {p}%': 'Generating video… {p}%',
  'No se pudo generar la imagen.': 'Could not generate the image.',
  'No se pudo compartir la imagen.': 'Could not share the image.',
  'No se pudo generar el vídeo.': 'Could not generate the video.',
  'No se pudo leer la imagen': 'Could not read the image',
  'Póster no disponible': 'Poster not available',
  'Compartir hitos de la semana': "Share this week's milestones",
  'Imagen guardada': 'Image saved',
  'Disponible en:': 'Available at:',
  'No se encontró una carpeta disponible para la imagen':
    'No folder available for the image',
  'El codificador de vídeo no está disponible en esta versión.':
    'The video encoder is not available in this build.',
  SEMANA: 'WEEK',
  'SEMANA {n}': 'WEEK {n}',
  'RETOS SUPERADOS': 'CHALLENGES WON',
  'LOGROS NUEVOS': 'NEW BADGES',
  '¡COMPLETADA!': 'COMPLETED!',
  '{n} día entrenado': '{n} day trained',
  '{n} días entrenados': '{n} days trained',
  'MEJORA DE FUERZA': 'STRENGTH GAIN',
  'respecto a la semana anterior': 'vs the previous week',
  'MAYOR PROGRESO': 'TOP PROGRESS',
  'RÉCORD PERSONAL': 'PERSONAL RECORD',
  'PESO MÁXIMO': 'MAX WEIGHT',
  ASISTENCIA: 'ATTENDANCE',
  'ni un día faltado': 'not a single day missed',
  RACHA: 'STREAK',
  'sin fallar ningún entreno': 'without missing a workout',
  'VOLUMEN MOVIDO': 'VOLUME MOVED',
  'peso total esta semana': 'total weight this week',
  'DESDE EL INICIO': 'ALL TIME',
  'entrenos completados': 'workouts completed',
  'TRABAJO SEMANAL': 'WEEKLY WORK',
  'series completadas': 'sets completed',
  REPETICIONES: 'REPS',
  'esta semana': 'this week',
  'ESTA SEMANA': 'THIS WEEK',
  kg: 'kg',
  día: 'day',
  días: 'days',
  entrenos: 'workouts',
  series: 'sets',

  // Progreso por ejercicio
  Progreso: 'Progress',
  'Progreso / semana': 'Progress / week',
  'Ver en la rutina': 'View in routine',
  'Más reciente': 'Most recent',
  'Por nombre': 'By name',
  'Más sesiones': 'Most sessions',
  'Mejor 1RM': 'Best 1RM',
  'Ordenar: {sort}': 'Sort: {sort}',
  'Quitar filtros': 'Clear filters',
  'desde el {date}': 'since {date}',
  'Igual o mejor': 'Same or better',
  Peor: 'Worse',
  Última: 'Latest',
  'Sin registros': 'No logs yet',
  'Ver en {routine}': 'View in {routine}',
  'Registra un entrenamiento y aquí verás tu evolución.':
    'Log a workout and your progress will show up here.',
  'Aún no hay dos sesiones que comparar con esta medida.':
    'Not enough sessions to compare with this metric yet.',
  '{n} sesiones · última el {date}': '{n} sessions · last one on {date}',
  '{n} sesiones · {date}': '{n} sessions · {date}',
  Volumen: 'Volume',
  Reps: 'Reps',
  Peso: 'Weight',
  Reciente: 'Recent',
  Nombre: 'Name',
  Sesiones: 'Sessions',
  Récords: 'Records',
  '1RM estimado': 'Estimated 1RM',
  'Peso máximo': 'Max weight',
  'Más repeticiones': 'Most reps',
  'Mejor sesión': 'Best session',
  '{w} kg × {r}': '{w} kg × {r}',
  '{r} reps con {w} kg': '{r} reps at {w} kg',
  '{r} reps': '{r} reps',

  // Hero cards (carrusel de estados)
  'Insertar cardio': 'Add cardio',

  // Iconos de día (GYM_ICON_LABELS)
  Pecho: 'Chest',
  Hombro: 'Shoulders',
  Espalda: 'Back',
  Bíceps: 'Biceps',
  Tríceps: 'Triceps',
  Abdominales: 'Abs',
  Piernas: 'Legs',
  Torso: 'Torso',
  'Full body': 'Full body',
});

register({
  // Comunidad (tablón, perfil ajeno y consulta de una rutina pública)
  Comunidad: 'Community',
  Populares: 'Popular',
  Siguiendo: 'Following',
  'Buscar usuarios': 'Search users',
  Personas: 'People',
  'Buscando…': 'Searching…',
  'Sin resultados': 'No results',
  'Filtrar por intensidad': 'Filter by intensity',
  'Cargando…': 'Loading…',
  Reintentar: 'Retry',
  // Los datos no se dejan leer (DataLoadError, lib/storage.ts)
  'No se han podido abrir tus datos': 'Your data could not be opened',
  'No se ha borrado ni cambiado nada. Prueba otra vez; si sigue igual, reinicia el móvil y vuelve a abrir la app.':
    'Nothing has been deleted or changed. Try again; if it still fails, restart your phone and reopen the app.',
  'Abriendo…': 'Opening…',
  'No se han podido leer tus datos. Inténtalo de nuevo.':
    'Your data could not be read. Try again.',
  'por {name}': 'by {name}',
  'Añadir a mis rutinas': 'Add to my routines',
  'Añadiendo…': 'Adding…',
  'Añadida a tus rutinas': 'Added to your routines',
  'Esta rutina ya no está disponible': 'This routine is no longer available',
  'Rutina de la comunidad': 'Community routine',
  'Ir a la rutina': 'Go to routine',
  'A quién sigo': 'Who I follow',
  'En tus rutinas': 'In your routines',
  'Quitar de mis rutinas': 'Remove from my routines',
  'Quitada de tus rutinas': 'Removed from your routines',
  'Ver perfil de {name}': "View {name}'s profile",
  'Iniciar sesión': 'Sign in',
  'Inicia sesión para compartir en la comunidad':
    'Sign in to share with the community',

  // Rutinas traídas de la comunidad: se enlazan (no se copian) y llevan crédito
  'De {name}': 'By {name}',
  'Copiada de {name}': 'Copied from {name}',
  'Hacer copia': 'Make a copy',
  '¿Hacer una copia?': 'Make a copy?',
  'Se crea una copia tuya de «{name}», editable y sin cuenta. No seguirá los cambios del autor: para eso está «Añadir».':
    'Creates your own copy of «{name}», editable and without an account. It will not follow the author’s changes: that is what «Add» is for.',
  'Duplicar rutina': 'Duplicate routine',
  '¿Duplicar la rutina?': 'Duplicate the routine?',
  'Se crea una copia de «{name}» en tus rutinas, sin estrenar. La original no cambia.':
    'A copy of «{name}» is created in your routines, unused. The original does not change.',
  'Puedes entrenarla tal cual. Para cambiarla, haz una copia tuya.':
    'You can train it as is. To change it, make your own copy.',

  // Intensidad de una rutina (nº total de series por semana)
  Intensidad: 'Intensity',
  intensidad: 'intensity',
  Enviar: 'Send',
  Pública: 'Public',
  Privada: 'Private',
  Todas: 'All',
  Suave: 'Easy',
  Media: 'Moderate',
  Intensa: 'Hard',
  '1 serie': '1 set',
  '{n} series': '{n} sets',
  'Sin rutinas de esa intensidad': 'No routines at that intensity',
  'Sin conexión': 'No connection',
  'Sin conexión: es lo último que viste':
    'No connection: this is the last you saw',
  'Cuando vuelvas a tener internet verás aquí las rutinas de la comunidad.':
    "When you're back online you'll see the community's routines here.",
  'Intensidad de la rutina': 'Routine intensity',
  'Según las series planificadas en toda la semana.':
    'Based on the sets planned across the whole week.',
  'Hasta {n} series': 'Up to {n} sets',
  'De {a} a {b} series': '{a} to {b} sets',
  'Más de {n} series': 'More than {n} sets',
  'Qué significa la intensidad': 'What intensity means',

  // Comentarios de una rutina pública
  'Añadida por 1 persona': 'Added by 1 person',
  'Añadida por {n} personas': 'Added by {n} people',
  '1 comentario': '1 comment',
  '{n} comentarios': '{n} comments',
  'Todavía no hay comentarios. Rompe el hielo.':
    'No comments yet. Break the ice.',
  'Escribe un comentario': 'Write a comment',
  'Enviar comentario': 'Send comment',
  'Eliminar comentario': 'Delete comment',
  '¿Eliminar el comentario?': 'Delete this comment?',
  'Inicia sesión para comentar': 'Sign in to comment',

  // Publicar una rutina con el perfil en privado
  'Saldrás como «Anónimo»': 'You will show up as “Anonymous”',
  'Tu perfil está en privado: la rutina aparecerá en el tablón sin tu nombre ni tu foto, y nadie podrá abrir tu perfil ni seguirte desde ella.':
    'Your profile is private: the routine will show on the board without your name or photo, and nobody will be able to open your profile or follow you from it.',
  'Todavía no tienes nombre visible, así que la rutina aparecerá en el tablón firmada como «Anónimo» y nadie podrá seguirte desde ella.':
    'You have no display name yet, so the routine will show on the board signed as “Anonymous” and nobody will be able to follow you from it.',
  'Hacerme visible y publicar': 'Go public and share',
  'Publicar como «Anónimo»': 'Share as “Anonymous”',
  'Nombre visible': 'Display name',

  // Tu tarjeta y tus novedades en Comunidad
  'Ver mi perfil público': 'View my public profile',
  'Así te ve la comunidad': 'This is how the community sees you',
  'Tu perfil no aparece para otros': 'Your profile is hidden from others',
  'Sin nombre visible': 'No display name',
  Seguidores: 'Followers',
  Seguidor: 'Follower',
  '1 nuevo seguidor': '1 new follower',
  '{n} nuevos seguidores': '{n} new followers',
  '1 me gusta nuevo': '1 new like',
  '{n} me gusta nuevos': '{n} new likes',
  '1 comentario nuevo': '1 new comment',
  '{n} comentarios nuevos': '{n} new comments',

  // Reportar contenido (moderación)
  Reportar: 'Report',
  'Enviando…': 'Sending…',
  '¿Reportar {what}?': 'Report {what}?',
  'Lo revisaremos. Además dejará de aparecerte en este dispositivo.':
    'We will review it. It will also stop showing up on this device.',
  'Motivo (opcional)': 'Reason (optional)',
  'Qué problema tiene': "What's wrong with it",
  'esta rutina': 'this routine',
  'este perfil': 'this profile',
  'este comentario': 'this comment',
  'Reportar esta rutina': 'Report this routine',
  'Reportar este perfil': 'Report this profile',
  'Reportar comentario': 'Report comment',
  'Inicia sesión para reportar': 'Sign in to report',
  'Gracias, lo revisaremos': 'Thanks, we will review it',

  // Buscador de la lista de ejercicios (progreso y catálogo)
  'Buscar ejercicio…': 'Search exercise…',
  'Añade tu primera rutina': 'Add your first routine',
});

// ─────────────────────────────────────────────────────────────────────────────
// Rezagados: textos que fueron entrando con Comunidad, el perfil público y la
// semana de descarga y se quedaron sin traducir, más un puñado de verbos de uso
// diario. `t()` cae al español cuando falta la entrada, así que no rompían nada
// — solo dejaban la app a medio traducir, con diálogos enteros en español.
// Lo vigila `lib/__tests__/i18n.test.ts`, que falla si algún `t('…')` del código
// no tiene su entrada aquí.
//
// Los que se repiten idénticos en inglés (1RM, Email, Cardio…) llevan su entrada
// igualmente: dice "comprobado, se escribe igual" en vez de "se nos olvidó".
register({
  // Verbos y rótulos de uso diario
  Editar: 'Edit',
  Eliminar: 'Delete',
  Borrar: 'Delete',
  Cancelar: 'Cancel',
  Continuar: 'Continue',
  Guardar: 'Save',
  Cerrar: 'Close',
  Atrás: 'Back',
  Actualizar: 'Update',
  Entendido: 'Got it',
  Opciones: 'Options',
  'Más acciones': 'More actions',
  Asignar: 'Assign',
  Duplicar: 'Duplicate',
  'Duplicar día': 'Duplicate day',
  'Copiado como Día {n}': 'Copied as Day {n}',
  Exportar: 'Export',
  Importar: 'Import',
  Todos: 'All',
  Hoy: 'Today',
  Ejercicio: 'Exercise',
  Ejercicios: 'Exercises',
  Entrenamientos: 'Workouts',
  Anterior: 'Previous',
  Distancia: 'Distance',
  Disponible: 'Available',
  Activado: 'On',
  Desactivado: 'Off',
  Descanso: 'Rest',
  'Añadir nota del ejercicio': 'Add exercise note',
  '{name}: hecho': '{name}: done',
  '{name}: a medias': '{name}: in progress',
  '{name}: pendiente': '{name}: to do',
  'Editar nota del ejercicio': 'Edit exercise note',
  'Modo claro': 'Light mode',
  'Modo oscuro': 'Dark mode',
  'Ver ejercicio': 'View exercise',
  'Ver evolución': 'View progress',
  'Ver evolución de {name}': 'View progress of {name}',
  'Ver hitos': 'View milestones',
  'Ver GIF': 'View GIF',
  'Todos los ejercicios': 'All exercises',
  'Cargar más ({n})': 'Load more ({n})',
  'Cargar más (+{n})': 'Load more (+{n})',
  'Fecha del entreno': 'Workout date',
  '1RM': '1RM',
  'Mejor serie': 'Best set',
  'Más tiempo': 'Longest hold',
  '{r} s con {w} kg': '{r} s with {w} kg',
  Email: 'Email',

  // Catálogo y GIF de un ejercicio
  'Catálogo de ejercicios': 'Exercise catalogue',
  'Buscar en el catálogo': 'Search the catalogue',
  'GIF asignado al ejercicio': 'GIF assigned to the exercise',
  'Este ejercicio no tiene GIF de referencia.':
    'This exercise has no reference GIF.',
  'No se pudo cargar el GIF (¿sin conexión?)':
    'The GIF could not be loaded (are you offline?)',

  // Semana de descarga
  'Semana de descarga': 'Deload week',
  'Marcar descarga': 'Mark as deload',
  'Quitar descarga': 'Remove deload',
  '¿Quitar semana de descarga?': 'Remove deload week?',
  'La semana se preparará como descarga: menos series y peso más ligero. ¿Continuar?':
    'The week will be set up as a deload: fewer sets and lighter weight. Continue?',
  'La semana quedará al margen de las estadísticas: no compara ni cuenta para récords. ¿Continuar?':
    'The week will sit outside your stats: it will not be compared and will not count towards records. Continue?',
  'La semana volverá a contar como carga normal (objetivos de series y peso completos). ¿Continuar?':
    'The week will count as a normal load again (full set targets and weight). Continue?',
  'La semana volverá a contar como carga normal en racha, progreso y récords. ¿Continuar?':
    'The week will count as a normal load again for your streak, progress and records. Continue?',

  // Mover un entreno de semana y cambiar su fecha
  'Mover a la semana anterior': 'Move to the previous week',
  'Mover a la semana siguiente': 'Move to the next week',
  'Mover a una semana nueva': 'Move to a new week',
  '¿Dividir la semana?': 'Split the week?',
  'Esa fecha cae en una semana que ya tiene este día. Se partirá en dos y puede afectar a la racha y al progreso. ¿Continuar?':
    'That date falls in a week that already has this day. It will be split in two, which may affect your streak and progress. Continue?',
  '¿Semana aparte?': 'Separate week?',
  'Entreno · {date}': 'Workout · {date}',
  'Apuntar entreno olvidado': 'Log a missed workout',
  'Toca un día vacío para apuntar un entreno olvidado':
    'Tap an empty day to log a missed workout',
  'Apuntar cardio olvidado': 'Log missed cardio',
  'Toca un día vacío para apuntar un cardio olvidado':
    'Tap an empty day to log missed cardio',
  Récord: 'Record',
  'Subir peso': 'Increase weight',
  'Bajar peso': 'Decrease weight',
  'Subir repeticiones': 'Increase reps',
  'Bajar repeticiones': 'Decrease reps',
  'Subir segundos': 'Increase seconds',
  'Bajar segundos': 'Decrease seconds',
  'Icono del día': 'Day icon',
  'Buscar personas o rutinas': 'Search people or routines',
  'Borrar búsqueda': 'Clear search',
  'Ver los retos de la semana': 'See weekly challenges',
  'Retos que has avanzado': 'Challenges you advanced',
  'Ya tiene un entreno': 'Already has a workout',
  'Mes anterior': 'Previous month',
  'Mes siguiente': 'Next month',
  'Esa fecha no encaja en ninguna semana ya registrada: este entreno quedará como una semana aparte, solo con este día, y puede afectar a la racha y al progreso. ¿Continuar?':
    "That date doesn't fit any logged week: this workout will be a separate week with only this day, which may affect your streak and progress. Continue?",

  // Calendario
  'Sem {n}': 'Wk {n}',
  // Rótulo de barra de la gráfica por semanas: una letra, no cabe más.
  'S{n}': 'W{n}',
  'La disciplina que más calorías quemó ese día':
    'The discipline that burned the most calories that day',

  // Compartir una rutina (QR y texto plano)
  'Copiar en texto plano': 'Copy as plain text',
  '¿Ya tienes la rutina en otro sitio?': 'Already have the routine elsewhere?',
  'o créala a mano': 'or create it by hand',
  'Escanea el QR con la cámara de otro móvil o copia la rutina como texto para pegarla en «Crear a partir de texto plano».':
    'Scan the QR with another phone’s camera, or copy the routine as text and paste it into “Create from plain text”.',
  'Esta rutina es demasiado grande para un código QR. Cópiala como texto para pegarla en «Crear a partir de texto plano».':
    'This routine is too big for a QR code. Copy it as text and paste it into “Create from plain text”.',

  // Perfil público
  'Cambiar foto': 'Change photo',
  'Bio (opcional)': 'Bio (optional)',
  Público: 'Public',
  Privado: 'Private',
  'Otros pueden ver tu perfil y seguirte.':
    'Others can see your profile and follow you.',
  'Tu perfil no aparece para otros.': 'Your profile is hidden from others.',

  // Comunidad: tablón, seguir y rutinas públicas
  Seguir: 'Follow',
  'Me gusta': 'Like',
  Anónimo: 'Anonymous',
  'Rutinas públicas': 'Public routines',
  'Rutina visible para la comunidad': 'Routine visible to the community',
  'Rutina oculta para la comunidad': 'Routine hidden from the community',
  'Ocultar de la comunidad': 'Hide from the community',
  'Hacer visible para la comunidad': 'Make visible to the community',
  'Inicia sesión para seguir': 'Sign in to follow',
  'Inicia sesión para dar like': 'Sign in to like',
  'Inicia sesión para añadir rutinas': 'Sign in to add routines',
  'Inicia sesión para añadir rutinas, dar like y seguir a gente':
    'Sign in to add routines, like and follow people',
  'Inicia sesión para seguir a gente y ver aquí sus rutinas.':
    'Sign in to follow people and see their routines here.',
  '1 seguidor': '1 follower',
  '{n} seguidores': '{n} followers',
  'Aún no hay rutinas': 'No routines yet',
  'Nada por aquí todavía': 'Nothing here yet',
  'Publica una de tus rutinas desde su detalle para que aparezca aquí.':
    'Share one of your routines from its detail view so it shows up here.',
  'Sigue a alguien para ver aquí sus rutinas públicas.':
    'Follow someone to see their public routines here.',
  'Este usuario no tiene rutinas públicas.':
    'This user has no public routines.',
  'Aún no sigues a nadie. Busca usuarios en Comunidad.':
    'You are not following anyone yet. Search for people in Community.',
  'Aún no te sigue nadie.': 'Nobody follows you yet.',
});

// Peso corporal: su pantalla en Perfil y el aviso de que se ha quedado viejo.
register({
  'Peso corporal': 'Body weight',
  Histórico: 'History',
  'Actualizado hoy': 'Updated today',
  'Actualizado ayer': 'Updated yesterday',
  'Actualizado hace {n} días': 'Updated {n} days ago',
  'Aún no has anotado tu peso': 'You have not logged your weight yet',
  'Con tu peso se estiman las kcal del cardio y se mide tu progreso en dominadas, fondos y flexiones. Lo ya registrado conserva el peso que tenías entonces.':
    'Your weight is used to estimate cardio calories and to measure your progress in pull-ups, dips and push-ups. Sessions already logged keep the weight you had back then.',
  '¿Sigues pesando lo mismo?': 'Still the same weight?',
  'Hace {n} días que no actualizas tu peso, y con él se calculan las kcal de tu cardio.':
    'It has been {n} days since you updated your weight, and your cardio calories are worked out with it.',
});

// El día que toca y el descanso que sobrevive a salir del registro.
register({
  'Te toca': 'Up next',
  'Te toca este': 'This one is up next',
  'Ya entrenado esta semana': 'Already trained this week',
  Hecho: 'Done',
  'Hecho hoy': 'Done today',
  'Toca para seguir': 'Tap to continue',
  'Recordatorios de entreno': 'Workout reminders',
  Activados: 'On',
  Desactivados: 'Off',
  'Una hora antes de la hora a la que entrenaste la semana pasada, y un aviso si llevas dos semanas sin entrenar':
    'One hour before the time you trained last week, plus a nudge if you go two weeks without training',
  '¿Listo para tu siguiente entrenamiento?': 'Ready for your next workout?',
  '¿Volvemos al gym?': 'Back to the gym?',
  'Pulsa cuando quieras comenzar.': 'Tap whenever you want to start.',
  'Llevas dos semanas sin entrenar. Toca para retomarlo donde lo dejaste.':
    'Two weeks without training. Tap to pick up where you left off.',
  // Actividad propia
  Días: 'Days',
  Retos: 'Challenges',
  'Aún no hay actividad': 'No activity yet',
  'Cada día que entrenes, cada récord que batas, cada reto que superes y cada logro que consigas aparecerá aquí.':
    'Every day you train, every record you set, every challenge you beat and every achievement you earn will show up here.',
  '{n} hitos desde {date}': '{n} milestones since {date}',
  'Mes anterior': 'Previous month',
  'Meses anteriores ({n})': 'Previous months ({n})',
  '1 entreno': '1 workout',
  '{n} entrenos': '{n} workouts',
  '1 récord': '1 record',
  '{n} récords': '{n} records',
  'récord personal': 'personal record',
  'Reto semanal': 'Weekly challenge',
  'Semana del {d}': 'Week of {d}',
  'Visible en tu perfil de Comunidad': 'Visible on your Community profile',
  'Solo la ves tú': 'Only you can see it',
  'Cambiar quién ve tu actividad': 'Change who sees your activity',
  'Sin hitos': 'No milestones',
  'Crea la primera': 'Create your first',
  'Sin anotar': 'Not logged',
  'Traer una rutina de la comunidad': 'Get a routine from the community',
  '{n} de {total}': '{n} of {total}',
  'Nueva semana': 'New week',
  'Ver lo que hiciste o repetirlo': 'See what you did or repeat it',
  'Ver lo que hiciste': 'See what you did',
  'Series, pesos y notas de ese día': 'Sets, weights and notes from that day',
  'Empezar una nueva semana con este día': 'Start a new week with this day',
  'La semana {week} se cierra con {n} de {total} días.':
    'Week {week} closes with {n} of {total} days.',
  'Luego eliges con qué día empieza la semana {week}.':
    'Then pick which day starts week {week}.',
  '¿Empezar semana nueva?': 'Start a new week?',
  'Empezar semana nueva': 'Start new week',
  'Hoy ya entrenaste {day}. Un entreno por día':
    'You already trained {day} today. One workout per day',
  'Hoy ya tienes un entreno. Un entreno por día':
    'You already have a workout today. One workout per day',
  'Elegir otro día': 'Pick another day',
  Cambiar: 'Change',
  'Volver al entreno': 'Back to the workout',
});

// Cuadrícula de Perfil, Logros, burbujas explicadas, seguidores privados y el
// popup de edición de ejercicio.
register({
  Temporizador: 'Timer',
  Logros: 'Achievements',
  'Primer entreno': 'First workout',
  'Registra tu primera sesión de fuerza.': 'Log your first strength session.',
  'Primer cardio': 'First cardio',
  'Registra tu primera sesión de cardio.': 'Log your first cardio session.',
  'En marcha': 'Getting going',
  'Completa 10 sesiones de fuerza.': 'Complete 10 strength sessions.',
  'Semana redonda': 'Full week',
  'Entrena todos los días de tu rutina en una misma semana.':
    'Train every day of your routine within one week.',
  'Récord personal': 'Personal record',
  'Semana mejorada': 'Better week',
  'Mejora una semana respecto a la anterior.':
    'Improve one week over the previous one.',
  'En racha': 'On a roll',
  'Mejora 5 semanas respecto a su anterior.':
    'Improve 5 weeks over the one before each.',
  Imparable: 'Unstoppable',
  'Mejora 20 semanas respecto a su anterior.':
    'Improve 20 weeks over the one before each.',
  'Un mes seguido': 'A month straight',
  'Encadena 4 semanas completas sin faltar a un día.':
    'Chain 4 full weeks without missing a day.',
  'Dos meses': 'Two months',
  'Encadena 8 semanas completas sin faltar a un día.':
    'Chain 8 full weeks without missing a day.',
  'Medio centenar': 'Half a hundred',
  'Completa 50 sesiones de fuerza.': 'Complete 50 strength sessions.',
  Centurión: 'Centurion',
  'Completa 100 sesiones de fuerza.': 'Complete 100 strength sessions.',
  Veterano: 'Veteran',
  'Completa 200 sesiones de fuerza.': 'Complete 200 strength sessions.',
  Leyenda: 'Legend',
  'Completa 365 sesiones de fuerza.': 'Complete 365 strength sessions.',
  'Corazón en marcha': 'Heart pumping',
  'Completa 10 sesiones de cardio.': 'Complete 10 cardio sessions.',
  Fondista: 'Long-distance',
  'Completa 50 sesiones de cardio.': 'Complete 50 cardio sessions.',
  Maratoniano: 'Marathoner',
  'Completa 100 sesiones de cardio.': 'Complete 100 cardio sessions.',
  'Pulmones de acero': 'Lungs of steel',
  'Completa 200 sesiones de cardio.': 'Complete 200 cardio sessions.',
  Incansable: 'Tireless',
  'Completa 365 sesiones de cardio.': 'Complete 365 cardio sessions.',
  Semanas: 'Weeks',
  'Completado el {date}': 'Completed on {date}',
  'Aún sin conseguir': 'Not unlocked yet',
  Conseguido: 'Unlocked',
  'Arrastra para reordenar': 'Drag to reorder',
  'Arrastra para mover': 'Drag to move',
  'Nombre del ejercicio': 'Exercise name',
  'Menos series': 'Fewer sets',
  'Más series': 'More sets',
  'Plegar para ordenar': 'Collapse to reorder',
  'Series de la rutina': 'Routine sets',
  'Series planificadas en toda la semana, sumando todos los días y ejercicios. Es lo que decide la intensidad de la rutina.':
    'Sets planned across the whole week, adding up every day and exercise. It is what decides the routine intensity.',
  'Días de la rutina': 'Routine days',
  'Días de entrenamiento que tiene la rutina cada semana. Cada uno lleva sus propios ejercicios.':
    'Training days the routine has each week. Each one has its own exercises.',
  'Perfil privado': 'Private profile',
  'Esta persona tiene el perfil en privado: solo lo ven ella y las personas a las que sigue.':
    'This person keeps their profile private: only they and the people they follow can see it.',
  'Has llegado al máximo de {n} rutinas públicas':
    'You have reached the limit of {n} public routines',
  Listo: 'Done',
  'Sin nombre': 'Unnamed',
  '¿Quitar el ejercicio?': 'Remove the exercise?',
  '"{name}" desaparecerá de este día de la rutina.':
    '"{name}" will disappear from this routine day.',
  'El ejercicio desaparecerá de este día de la rutina.':
    'The exercise will disappear from this routine day.',
  Quitar: 'Remove',
  // Retos semanales y nivel de la cuenta (lib/challenges.ts, lib/level.ts).
  'Entrena todos los días de tu rutina.': 'Train every day of your routine.',
  '+3 %': '+3 %',
  'Mejora un 3 % en la mitad o más de los días.':
    'Improve 3 % on half or more of your days.',
  'Supera tu mejor sesión en la mitad o más de los ejercicios.':
    'Beat your best session in half or more of your exercises.',
  'Días completos': 'Full days',
  'Anota todos los ejercicios en la mitad o más de los días.':
    'Log every exercise on half or more of your days.',
  'Primeras marcas': 'First marks',
  'Registra una serie en cada ejercicio de tu rutina.':
    'Log a set in every exercise of your routine.',
  '200 kcal, 3 días': '200 kcal, 3 days',
  'Quema 200 kcal de cardio o más en 3 días esta semana.':
    'Burn 200 kcal of cardio or more on 3 days this week.',
  '1000 kcal esta semana': '1000 kcal this week',
  'Quema 1000 kcal de cardio de lunes a domingo.':
    'Burn 1000 kcal of cardio from Monday to Sunday.',
  'Dos cardios': 'Two cardios',
  'Haz cardio dos días distintos esta semana.':
    'Do cardio on two different days this week.',
  'Último día': 'Last day',
  'Nivel {n}': 'Level {n}',
  Actividad: 'Activity',
  '1 rutina': '1 routine',
  '{n} rutinas': '{n} routines',
  '1 logro': '1 achievement',
  '{n} logros': '{n} achievements',
  '1 reto': '1 challenge',
  '{n} retos': '{n} challenges',
  logro: 'achievement',
  'Así te ve la gente': 'This is how people see you',
  'Reto superado': 'Challenge completed',
  Entreno: 'Workout',
  'Ver la rutina {name}': 'View the routine {name}',
  Compartir: 'Share',
  'No compartir': 'Do not share',
  'Tu perfil enseña tus logros, retos superados, récords y días entrenados.':
    'Your profile shows your achievements, completed challenges, records and training days.',
  'Nadie verá tu actividad, y se retira la ya publicada.':
    'Nobody will see your activity, and what you already published is removed.',
  '{xp} / {next} puntos': '{xp} / {next} points',
  'reto superado': 'challenge completed',
  'retos superados': 'challenges completed',
  logros: 'achievements',
  'Reto +{c} · Logro +{b}': 'Challenge +{c} · Achievement +{b}',
  'Retos de la semana': 'Weekly challenges',
  completados: 'completed',
  '{n} de {total} completados': '{n} of {total} completed',
  // Popup de premio (lib/awards)
  '¡Reto superado!': 'Challenge completed!',
  '¡Nuevo logro!': 'New achievement!',
  '¡Has subido de nivel!': 'Level up!',
  '¡Genial!': 'Awesome!',
  '+{n} puntos': '+{n} points',
  'Cada reto y logro te acerca al siguiente':
    'Every challenge and achievement brings you closer to the next one',
});

// Identidad de ejercicios: un ejercicio con varios nombres (editor y ficha de
// Progreso), propuestas del catálogo al escribir y "Es el mismo que…".
register({
  'También lo llamas: {names}': 'You also call it: {names}',
  'No es este ejercicio': 'Not this exercise',
  '¿Es alguno de estos?': 'Is it one of these?',
  'Es el mismo que…': 'Same as…',
  'Elige el ejercicio que es «{name}» con otro nombre.':
    'Pick the exercise that is "{name}" under another name.',
  '¿Son el mismo ejercicio?': 'Are they the same exercise?',
  '«{a}» y «{b}» serán el mismo ejercicio con dos nombres: su historial y sus récords se juntan. Tus series no cambian.':
    '"{a}" and "{b}" will be the same exercise with two names: their history and records come together. Your sets stay the same.',
  '«{a}» pasará a llamarse «{b}» y su historial y sus récords se juntan. Tus series no cambian.':
    '"{a}" will be renamed "{b}" and their history and records come together. Your sets stay the same.',
  'Sí, es el mismo': 'Yes, same exercise',
});

// Filtro por etiquetas del catálogo (buscador de ejercicios y Progreso).
register({
  'Cualquier zona': 'Any area',
  'Cualquier músculo': 'Any muscle',
  'Cualquier equipo': 'Any equipment',
  'Sin clasificar': 'Unclassified',
});

// Historial: el día que toca, sin empezar, se arranca desde su semana.
register({
  Empezar: 'Start',
  'Empezar {day}': 'Start {day}',
});

// Primera semana de una rutina: lo que se recuerda de otra y la tarjeta de Inicio.
register({
  'De {source}': 'From {source}',
  'Ver en la comunidad': 'View in community',
  '+{n} pts': '+{n} pts',
  'otra rutina': 'another routine',
  'La próxima semana verás tu progreso': 'Your progress shows next week',
  'Tu rutina': 'Your routine',
  'Tienes avisos': 'You have notifications',
});

// Comentario automático al cambiar una rutina publicada (lib/routineChanges).
register({
  'Cambios en la rutina:': 'Routine changes:',
  'Cambios de la rutina ({n})': 'Routine changes ({n})',
  'De la Comunidad': 'From the Community',
  'Desplegar todo': 'Expand all',
  'Plegar todo': 'Collapse all',
  'Para comentar hace falta una cuenta.': 'You need an account to comment.',
  'Nombre: {a} → {b}': 'Name: {a} → {b}',
  'Descripción: {text}': 'Description: {text}',
  'Descripción quitada': 'Description removed',
  'Día quitado: {day}': 'Day removed: {day}',
  'Día añadido: {day}': 'Day added: {day}',
  'Día renombrado: {a} → {b}': 'Day renamed: {a} → {b}',
  'Días reordenados': 'Days reordered',
  '{day}: quitado {name}': '{day}: removed {name}',
  '{day}: añadido {name} {scheme}': '{day}: added {name} {scheme}',
  '{day}: ejercicios reordenados': '{day}: exercises reordered',
  '…y 1 cambio más': '…and 1 more change',
  '…y {n} cambios más': '…and {n} more changes',
  'No se pudo publicar el comentario con los cambios':
    'Could not post the comment with the changes',
});

// Póster de la semana: lo que no cabe en la columna de retos o logros.
register({
  'y {n} más': 'and {n} more',
});

// Bloquear usuarios (perfil ajeno).
register({
  'Inicia sesión para bloquear': 'Sign in to block',
  'Has bloqueado a {name}': 'You blocked {name}',
  'Has desbloqueado a {name}': 'You unblocked {name}',
  'Has bloqueado esta cuenta: no ves sus rutinas, comentarios ni actividad, y no puede seguirte ni comentar tus rutinas.':
    "You blocked this account: you don't see their routines, comments or activity, and they can't follow you or comment on your routines.",
  Desbloquear: 'Unblock',
  'Bloquear a {name}': 'Block {name}',
  '¿Bloquear a {name}?': 'Block {name}?',
  'No verás sus rutinas, comentarios ni actividad, y se borran sus comentarios en tus rutinas. Dejaréis de seguiros, y no podrá seguirte ni comentar tus rutinas. No se le avisa, y puedes desbloquearlo desde aquí.':
    "You won't see their routines, comments or activity, and their comments on your routines are deleted. You'll stop following each other, and they won't be able to follow you or comment on your routines. They aren't notified, and you can unblock them from here.",
  Bloquear: 'Block',
  'Cuentas bloqueadas': 'Blocked accounts',
  'Nadie bloqueado': 'Nobody blocked',
  '1 cuenta': '1 account',
  '{n} cuentas': '{n} accounts',
  'No ves sus rutinas, comentarios ni actividad, y no pueden seguirte ni comentar tus rutinas. No se les avisa al bloquearlas ni al desbloquearlas.':
    "You don't see their routines, comments or activity, and they can't follow you or comment on your routines. They aren't notified when you block or unblock them.",
  'No has bloqueado a nadie. Se bloquea desde el perfil de cada persona.':
    "You haven't blocked anyone. You can block someone from their profile.",
  'No se ha podido seguir a esta cuenta': "Couldn't follow this account",
  'No se ha podido publicar el comentario': "Couldn't post the comment",
});

// Política de privacidad y Términos de uso (Configuración y crear cuenta).
register({
  'Política de privacidad': 'Privacy policy',
  'Qué se guarda, dónde y cómo borrarlo':
    'What is stored, where, and how to delete it',
  'Términos de uso': 'Terms of use',
  'Normas de la Comunidad': 'Community rules',
  'Acepta los términos para crear la cuenta':
    'Accept the terms to create the account',
  'Tengo {age} años o más y acepto los': 'I am {age} or older and accept the',
  Aceptar: 'Accept',
  'Términos y privacidad': 'Terms and privacy',
  'Marca las dos casillas para seguir con tu cuenta.':
    'Tick both boxes to keep using your account.',
  'No se ha podido guardar. Comprueba la conexión.':
    "Couldn't save. Check your connection.",
  'Hemos actualizado los Términos de uso y la Política de privacidad. Léelos y acéptalos para seguir usando tu cuenta en la nube.':
    'We have updated the Terms of use and the Privacy policy. Read and accept them to keep using your cloud account.',
  'Tu cuenta es anterior a los Términos de uso y la Política de privacidad. Léelos y acéptalos para seguir usando tu cuenta en la nube.':
    'Your account predates the Terms of use and the Privacy policy. Read and accept them to keep using your cloud account.',
  'y la': 'and the',
  'Consiento que mis entrenos y mi peso corporal, que pueden ser datos de salud, se guarden en la nube con mi cuenta.':
    'I consent to my workouts and body weight, which may be health data, being stored in the cloud with my account.',
  'Hace falta tu consentimiento para guardar tus entrenos en la nube':
    'Your consent is needed to store your workouts in the cloud',
  '¿Añadir lo de este móvil a tu cuenta?':
    'Add what is on this phone to your account?',
  'En este móvil hay {routines} y {logs} sin cuenta. Si los añades, se guardan con tu cuenta y en la nube. Si no, se quedan aquí para cuando uses la app sin sesión.':
    'This phone has {routines} and {logs} without an account. If you add them, they are kept with your account and in the cloud. If not, they stay here for when you use the app signed out.',
  'Añadir a mi cuenta': 'Add to my account',
  'Dejarlos sin cuenta': 'Keep them without an account',
  'Espera a que se sincronice tu cuenta antes de subir una copia.':
    'Wait for your account to sync before uploading a backup.',
  'Exportar mis datos': 'Export my data',
  'Espera a que se carguen los datos de tu cuenta.':
    'Wait for your account data to load.',
  'No se ha podido sincronizar todo. Se reintentará sola.':
    'Could not sync everything. It will retry on its own.',
});

// Revisión completa del 2026-12-25.
register({
  'Sin descanso': 'No rest',
  'en {month}': 'in {month}',
  'Lastre · kg': 'Added weight · kg',
  'Ej: banco a 30°, agarre ancho…': 'E.g.: bench at 30°, wide grip…',
  'Demasiado tiempo (máx. {n} s)': 'Too long (max. {n} s)',
  'Plan {plan}': 'Plan {plan}',
  'Sin series': 'No sets',
  Mejor: 'Better',
  Igual: 'Same',
  'Serie {n}': 'Set {n}',
  'Movido a la semana {n}': 'Moved to week {n}',
  '1 sesión · {date}': '1 session · {date}',
  'Abre ese entreno': 'Opens that workout',
  'Cerrar menú': 'Close menu',
  'Título del Día {n}': 'Day {n} title',
  Automático: 'Automatic',
  'Tipo de cardio': 'Cardio type',
  'Se aplica desde hoy: lo ya registrado conserva el peso que tenías entonces.':
    'It applies from today: what you already logged keeps the weight you had back then.',
  'Escribe un peso entre {min} y {max} kg':
    'Enter a weight between {min} and {max} kg',
  '1 registro': '1 entry',
  'Borrar el peso del {date}': 'Delete the weight from {date}',
  'Cómo va tu peso': 'How your weight is going',
  '¿Borrar este peso?': 'Delete this weight?',
  '{kg} kg, del {date}. Los días que lo usaban pasan al peso más cercano.':
    '{kg} kg, from {date}. The days that used it switch to the closest weight.',
  Comentarios: 'Comments',
  'No se han podido cargar los comentarios.': 'Comments could not be loaded.',
  'No se ha podido buscar. Comprueba la conexión.':
    'The search failed. Check your connection.',
  'No se ha podido actualizar. Ves lo último guardado.':
    'Could not refresh. You are seeing the last saved version.',
  'No se ha podido cargar este perfil.': 'This profile could not be loaded.',
  'No se ha podido cargar la lista.': 'The list could not be loaded.',
  'Texto de la rutina': 'Routine text',
  'Enlace de la rutina': 'Routine link',
  '¿Sustituir lo que has escrito?': 'Replace what you have written?',
  'Los días de este formulario se cambian por los importados.':
    'The days in this form are replaced by the imported ones.',
  Sustituir: 'Replace',
  '¿Salir sin crear la rutina?': 'Leave without creating the routine?',
  'Se perderá lo que has escrito.': 'What you have written will be lost.',
  Salir: 'Leave',
  'Seguir aquí': 'Stay here',
  '¡{n} premios nuevos!': '{n} new awards!',
});
