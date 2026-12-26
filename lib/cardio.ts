import { CardioEntryData, CardioLog, WorkoutDay, WorkoutLog } from '../types';
import { englishOf, fmtNum, t } from './i18n';
import { dateKey, getLogTimestamp, getToday } from './utils';

/**
 * Lógica pura del cardio "de primera clase".
 *
 * El cardio NO tiene modelo propio: se sigue registrando dentro del día de fuerza
 * (WorkoutLog.cardio). Aquí solo LEEMOS esos logs y los reinterpretamos como una
 * experiencia independiente: sesiones → semanas (calendario ISO) → progreso de
 * kcalorías quemadas semana a semana.
 *
 * Fuente de datos: `log.cardio.entries`, una entrada por esfuerzo (disciplina
 * con id fijo, minutos, velocidad y pendiente). El texto de antes
 * (`rawInput`, "Cinta: 22min, 11kmh | Bici: 30min") es legado: se sigue
 * escribiendo en la BD, sacado de las entradas (`formatCardioRaw`), para los
 * móviles sin actualizar, y al leer manda si no cuadra con ellas
 * (`reconcileCardioEntries`): un móvil viejo edita solo el texto.
 */

/** Peso asumido para estimar kcal (la app no guarda el peso del usuario). */
export const ASSUMED_WEIGHT_KG = 70;

export const TREADMILL_WALK_LABEL = 'Andar en cinta';

// Reclasificación retroactiva: las entradas de cardio ANTERIORES a esta fecha
// que tengan pendiente insertada se consideran "Andar en cinta" (antes solo
// existía "Correr en cinta"). A partir de aquí el usuario elige la disciplina.
const TREADMILL_WALK_CUTOFF = '2026-07-05';

export interface CardioEntry {
  type: string;
  minutes: number | null;
  speed: number | null; // km/h
  pendiente: number | null; // % de inclinación (cinta)
  raw: string;
  /** Id fijo de la disciplina (`CARDIO_DISCIPLINES`), si se conoce. */
  discipline?: string | null;
}

export interface CardioSession {
  logId: string;
  date: string; // YYYY-MM-DD
  entries: CardioEntry[];
  disciplines: MergedCardioEntry[]; // entradas fusionadas por disciplina (con kcal)
  totalMinutes: number;
  totalKm: number;
  avgSpeed: number | null;
  totalKcal: number;
}

/**
 * Todo el cardio de una FECHA, venga de donde venga (día de fuerza y/o sesiones
 * de solo cardio): un día es una unidad, con sus disciplinas fusionadas.
 */
export interface CardioDay {
  date: string; // YYYY-MM-DD
  sessions: CardioSession[]; // logs que aportan cardio ese día
  disciplines: MergedCardioEntry[]; // fusionadas entre todos ellos
  totalMinutes: number;
  totalKm: number;
  totalKcal: number;
  isToday: boolean;
}

export interface CardioWeek {
  weekNumber: number; // 1..N secuencial sobre semanas CON cardio
  weekKey: string; // clave de semana ISO (ej: "2026-W27")
  weekStart: string; // lunes de la semana (YYYY-MM-DD)
  weekEnd: string; // domingo de la semana (YYYY-MM-DD)
  sessions: CardioSession[];
  days: CardioDay[]; // el cardio de la semana agrupado por fecha (asc.)
  totalMinutes: number;
  avgSpeed: number | null; // media de km/h (referencia)
  totalKcal: number; // kcal quemadas en la semana
  kcalDelta: number | null; // diferencia de kcal vs semana anterior con datos
  sessionCount: number;
  improvement: number | null; // % de cambio de kcal vs semana anterior con datos
  isCurrent: boolean;
}

export interface MergedCardioEntry {
  type: string;
  totalMinutes: number;
  minSpeed: number | null;
  maxSpeed: number | null;
  minPendiente: number | null;
  maxPendiente: number | null;
  kcal: number;
}

export interface CardioMonth {
  monthKey: string; // "YYYY-MM"
  year: number;
  month: number; // 0-11
  avgSpeed: number | null;
  totalKcal: number;
  totalMinutes: number;
  totalKm: number;
  improvement: number | null; // % de cambio de kcal vs mes previo
  isCurrent: boolean;
}

// Un tramo de peso: se aplica a los cardios registrados a partir de `appliesFrom`
// (timestamp). El primer tramo usa appliesFrom = 0 (cubre todo lo anterior).
export interface WeightSegment {
  weight: number;
  appliesFrom: number;
  setAt: number;
}

/** Peso vigente para un instante dado (según los tramos ordenados asc.). */
export function weightForTimestamp(
  segments: WeightSegment[],
  ts: number
): number {
  if (!segments.length) return ASSUMED_WEIGHT_KG;
  let weight = segments[0].weight;
  for (const s of segments) {
    if (s.appliesFrom <= ts) weight = s.weight;
    else break;
  }
  return weight;
}

// Peso corporal creíble (kg): fuera de aquí es un error de tecleo ("825" por
// "82,5"), y uno solo descuadraba las kcal y la gráfica.
export const MIN_BODY_WEIGHT_KG = 20;
export const MAX_BODY_WEIGHT_KG = 300;

export const isValidBodyWeight = (kg: number): boolean =>
  Number.isFinite(kg) && kg >= MIN_BODY_WEIGHT_KG && kg <= MAX_BODY_WEIGHT_KG;

/**
 * Los tramos con un peso anotado ahora. El mismo DÍA corrige el que hubiera (te
 * has pesado dos veces, no has cambiado de peso); otro día abre tramo, que es lo
 * que hace que los cardios ya registrados conserven el peso de entonces. Por
 * día del calendario y no por 24 h: quien se pesa cada mañana, un poco antes
 * que ayer, machacaba el de ayer y nunca tenía histórico.
 */
export function withBodyWeight(
  segments: WeightSegment[],
  weight: number,
  now: number
): WeightSegment[] {
  const last = segments[segments.length - 1];
  // Primer peso: cubre también todo lo anterior (appliesFrom 0).
  if (!last) return [{ weight, appliesFrom: 0, setAt: now }];
  return dateKey(new Date(last.setAt)) === dateKey(new Date(now))
    ? [...segments.slice(0, -1), { ...last, weight, setAt: now }]
    : [...segments, { weight, appliesFrom: now, setAt: now }];
}

/**
 * Los tramos sin el anotado en `setAt` (un peso mal apuntado): sus días pasan
 * al anterior o, si era el primero, al que quede el primero.
 */
export function withoutBodyWeight(
  segments: WeightSegment[],
  setAt: number
): WeightSegment[] {
  return segments
    .filter((segment) => segment.setAt !== setAt)
    .map((segment, index) =>
      index === 0 ? { ...segment, appliesFrom: 0 } : segment
    );
}

/** "12" o "12-12.6" según coincidan mín y máx. */
export const rangeStr = (min: number, max: number): string =>
  min === max ? fmtNum(min) : `${fmtNum(min)}-${fmtNum(max)}`;

/** Factor kcal/kg/km aproximado por disciplina. */
function disciplineKcalFactor(type: string): number {
  const t = type.toLowerCase();
  // Palabras clave en español e inglés (las etiquetas de disciplina se guardan
  // en el idioma activo de la app).
  if (t.includes('andar') || t.includes('walk')) return 0.5; // andar en cinta
  if (
    t.includes('bici') ||
    t.includes('bike') ||
    t.includes('elíptica') ||
    t.includes('eliptica') ||
    t.includes('elliptical')
  )
    return 0.28;
  if (t.includes('correr') || t.includes('cinta') || t.includes('run'))
    return 1.0;
  return 0.9;
}

/** Modelo de kcal de cada disciplina con id fijo. */
const GAIT_BY_ID: Record<string, 'walk' | 'run' | 'other'> = {
  'treadmill-walk': 'walk',
  treadmill: 'run',
  'outdoor-run': 'run',
  'stationary-bike': 'other',
  elliptical: 'other',
};

/**
 * Andar, correr u otra cosa: por el id de la disciplina si se conoce; si no
 * (cardio de antes de las entradas estructuradas, o "Otro"), por las palabras
 * del rótulo en español o inglés.
 */
function gaitOf(e: CardioEntry): 'walk' | 'run' | 'other' {
  const byId = e.discipline ? GAIT_BY_ID[e.discipline] : undefined;
  if (byId) return byId;
  const t = e.type.toLowerCase();
  if (t.includes('andar') || t.includes('walk')) return 'walk';
  if (t.includes('correr') || t.includes('cinta') || t.includes('run'))
    return 'run';
  return 'other';
}

/**
 * Estima kcal de una entrada. Para andar/correr usa las ecuaciones ACSM (VO2),
 * que incorporan la PENDIENTE; para bici/elíptica/otros, un modelo simple
 * distancia × factor. Sin velocidad → 0.
 *
 * kcal = VO2[ml/kg/min] × peso[kg] × min / 200  (≈ 5 kcal por litro de O2).
 */
export function estimateEntryKcal(
  e: CardioEntry,
  weightKg: number = ASSUMED_WEIGHT_KG
): number {
  if (e.speed == null || e.minutes == null) return 0;

  const kind = gaitOf(e);
  const grade = (e.pendiente ?? 0) / 100; // fracción de pendiente
  const speedMPerMin = (e.speed * 1000) / 60;

  if (kind === 'walk') {
    // ACSM andar: incluye la pendiente con peso 1.8 (mucho más que correr).
    const vo2 = 3.5 + 0.1 * speedMPerMin + 1.8 * speedMPerMin * grade;
    return (vo2 * weightKg * e.minutes) / 200;
  }
  if (kind === 'run') {
    // ACSM correr.
    const vo2 = 3.5 + 0.2 * speedMPerMin + 0.9 * speedMPerMin * grade;
    return (vo2 * weightKg * e.minutes) / 200;
  }

  // Bici, elíptica y otros: modelo simple distancia × factor.
  const distanceKm = e.speed * (e.minutes / 60);
  return weightKg * distanceKm * disciplineKcalFactor(e.type);
}

/** Parsea una entrada de cardio suelta ("Cinta: 22min, 11kmh, 2%"). */
export function parseCardioEntry(raw: string): CardioEntry {
  const trimmed = raw.trim();
  const typeMatch = trimmed.match(/^([^:]+):/);
  const minMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*mins?/i);
  // Solo velocidad real (km/h); ignoramos bpm/rpm que no son ritmo de avance.
  const speedMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*km\/?h/i);
  const pendMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*%/);

  return {
    type: typeMatch ? typeMatch[1].trim() : 'Cardio',
    minutes: minMatch ? parseFloat(minMatch[1]) : null,
    speed: speedMatch ? parseFloat(speedMatch[1]) : null,
    pendiente: pendMatch ? parseFloat(pendMatch[1]) : null,
    raw: trimmed,
  };
}

/** Parsea un texto de cardio de legado en sus entradas. */
export function parseCardioEntries(rawInput: string): CardioEntry[] {
  if (!rawInput || !rawInput.trim()) return [];
  return rawInput
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean)
    .map(parseCardioEntry);
}

/**
 * Disciplinas del selector, con id FIJO. El rótulo es la clave en español (se
 * traduce al pintar): guardar el id y no el texto hace que el cardio se lea en
 * el idioma activo y que nada dependa de buscar palabras en un rótulo. "Otro"
 * no está: es texto libre y se guarda tal cual.
 */
export const CARDIO_DISCIPLINES: { id: string; label: string }[] = [
  { id: 'treadmill', label: 'Correr en cinta' },
  { id: 'treadmill-walk', label: 'Andar en cinta' },
  { id: 'outdoor-run', label: 'Correr en exterior' },
  { id: 'stationary-bike', label: 'Bici estática' },
  { id: 'elliptical', label: 'Elíptica' },
];

/** Id de la disciplina de un rótulo (en español o en inglés), o null. */
export function disciplineIdFromLabel(label: string): string | null {
  const wanted = label.trim().toLowerCase();
  const match = CARDIO_DISCIPLINES.find(
    (d) =>
      d.label.toLowerCase() === wanted ||
      englishOf(d.label)?.toLowerCase() === wanted
  );
  return match?.id ?? null;
}

/**
 * Entradas de un texto de cardio de LEGADO (`rawInput`): datos de antes de las
 * entradas (la migración v9 de SQLite, las filas de la nube sin entradas, las
 * copias JSON antiguas) y el texto que ha editado un móvil sin actualizar (ver
 * `reconcileCardioEntries`).
 */
export function cardioEntriesFromRaw(rawInput: string): CardioEntryData[] {
  return parseCardioEntries(rawInput).map((e) => {
    const discipline = disciplineIdFromLabel(e.type);
    return {
      discipline,
      label:
        CARDIO_DISCIPLINES.find((d) => d.id === discipline)?.label ?? e.type,
      minutes: e.minutes,
      speed: e.speed,
      incline: e.pendiente,
    };
  });
}

/**
 * El texto de legado de unas entradas ("Elíptica: 15min | Correr en cinta:
 * 20min, 10kmh, 2%"). Se sigue escribiendo en `cardio_logs.raw_input` mientras
 * haya móviles sin actualizar (0.9.0 y anteriores), que solo leen el texto: sin
 * él veían el cardio vacío y, al editarlo, borraban las entradas de la nube.
 * El rótulo va sin ':' ni '|', que en el texto separan nombre y valores y unas
 * entradas de otras: con ellos un móvil viejo partiría la entrada.
 */
export function formatCardioRaw(entries: CardioEntryData[]): string {
  return entries
    .map((e) => {
      const values: string[] = [];
      if (e.minutes != null) values.push(`${e.minutes}min`);
      if (e.speed != null) values.push(`${e.speed}kmh`);
      if (e.incline != null) values.push(`${e.incline}%`);
      const label = e.label.replace(/[:|]/g, ' ').replace(/\s+/g, ' ').trim();
      return `${label}: ${values.join(', ')}`.trim();
    })
    .join(' | ');
}

/** ¿Las entradas guardadas cuadran con el texto? */
export function entriesMatchRaw(
  entries: CardioEntryData[],
  rawInput: string
): boolean {
  const derived = cardioEntriesFromRaw(rawInput);
  return (
    derived.length === entries.length &&
    derived.every((entry, i) => sameCardioEntry(entry, entries[i]))
  );
}

/**
 * Entradas de un cardio leído (SQLite, nube o copia JSON) con su texto. Mientras
 * convivan, un móvil sin actualizar edita SOLO el texto y deja las filas viejas:
 * si no cuadran, manda el texto. Sin texto (o sin filas), lo que haya.
 */
export function reconcileCardioEntries(
  entries: CardioEntryData[] | undefined,
  rawInput: string | undefined
): CardioEntryData[] {
  const raw = rawInput?.trim() ? rawInput : '';
  // El texto es justo el que sale de las entradas: se escribieron juntos y
  // nadie lo ha tocado. Mandan ellas, aunque trocearlo no las devuelva iguales
  // (un rótulo propio como "Cinta 10%" se leería como pendiente).
  if (
    entries?.length &&
    (!raw || raw === formatCardioRaw(entries) || entriesMatchRaw(entries, raw))
  ) {
    return entries;
  }
  return raw ? cardioEntriesFromRaw(raw) : entries ?? [];
}

/**
 * Entradas guardadas de un cardio: las suyas, o (dato viejo sin entradas) las de
 * su texto de legado.
 */
export function cardioEntryDataOf(
  cardio: Pick<CardioLog, 'entries' | 'rawInput'> | undefined
): CardioEntryData[] {
  if (!cardio) return [];
  if (cardio.entries?.length) return cardio.entries;
  return cardio.rawInput ? cardioEntriesFromRaw(cardio.rawInput) : [];
}

/**
 * Un cardio a partir de sus entradas. `type` y `duration` son columnas
 * descriptivas de `cardio_logs` (la primera disciplina y los minutos totales);
 * nada las lee para calcular.
 */
export function cardioLogFromEntries(
  id: string,
  entries: CardioEntryData[],
  notes?: string
): CardioLog {
  const minutes = entries.reduce((sum, e) => sum + (e.minutes ?? 0), 0);
  return {
    id,
    type: entries[0]?.label ?? 'Cardio',
    entries,
    duration: minutes || undefined,
    notes,
  };
}

/** Una entrada guardada lista para calcular y pintar (rótulo traducido). */
export function toCardioEntry(entry: CardioEntryData): CardioEntry {
  const known = CARDIO_DISCIPLINES.find((d) => d.id === entry.discipline);
  return {
    type: known ? t(known.label) : entry.label,
    minutes: entry.minutes,
    speed: entry.speed,
    pendiente: entry.incline,
    raw: '',
    discipline: entry.discipline,
  };
}

/** ¿Dos entradas guardadas son el mismo esfuerzo? */
export const sameCardioEntry = (
  a: CardioEntryData,
  b: CardioEntryData
): boolean =>
  a.discipline === b.discipline &&
  (a.discipline != null || a.label === b.label) &&
  a.minutes === b.minutes &&
  a.speed === b.speed &&
  a.incline === b.incline;

/** Entradas de un cardio para calcular y pintar. */
export function cardioEntriesOf(cardio: CardioLog | undefined): CardioEntry[] {
  return cardioEntryDataOf(cardio).map(toCardioEntry);
}

/**
 * Clave con la que se recuerda una disciplina: su id fijo si lo tiene, y si es
 * de las propias ("Otro"), su nombre en minúsculas.
 */
export function cardioDisciplineKey(entry: {
  type: string;
  discipline?: string | null;
}): string {
  const id = entry.discipline ?? disciplineIdFromLabel(entry.type);
  return id ?? `label:${entry.type.trim().toLowerCase()}`;
}

/**
 * La última entrada registrada de cada disciplina (por `cardioDisciplineKey`):
 * lo que el registro de cardio sugiere al volver a elegirla. "Última" es la del
 * log más reciente y, dentro de él, la de más abajo.
 */
export function lastCardioEntryByDiscipline(
  logs: WorkoutLog[]
): Record<string, CardioEntry> {
  const byKey: Record<string, CardioEntry> = {};
  [...logs]
    .filter((log) => log.cardio)
    .sort((a, b) => getLogTimestamp(a) - getLogTimestamp(b))
    .forEach((log) => {
      cardioEntriesOf(log.cardio).forEach((entry) => {
        if (entry.minutes == null) return;
        byKey[cardioDisciplineKey(entry)] = entry;
      });
    });
  return byKey;
}

/**
 * Nombres de las disciplinas PROPIAS (las de "Otro": remo, escaladora…) usadas
 * más recientemente, sin repetir (por `cardioDisciplineKey`) y con el nombre tal
 * como se tecleó la última vez. El registro las ofrece como casillas tras las
 * fijas para no tener que volver a teclearlas.
 */
export function recentCustomDisciplines(
  logs: WorkoutLog[],
  limit = 3
): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  const sorted = [...logs]
    .filter((log) => log.cardio)
    .sort((a, b) => getLogTimestamp(b) - getLogTimestamp(a));
  for (const log of sorted) {
    // Dentro de un log, la de más abajo es la más reciente.
    const entries = [...cardioEntriesOf(log.cardio)].reverse();
    for (const entry of entries) {
      const key = cardioDisciplineKey(entry);
      const name = entry.type.trim();
      if (!key.startsWith('label:') || !name || seen.has(key)) continue;
      seen.add(key);
      names.push(name);
      if (names.length >= limit) return names;
    }
  }
  return names;
}

/** ¿La entrada se hizo en cuesta? (pendiente 0 o sin pendiente es llano). */
export const hasIncline = (pendiente: number | null): boolean =>
  pendiente != null && pendiente > 0;

/**
 * Clave con la que se fusionan las entradas de cardio. La pendiente forma parte
 * de la disciplina: andar en cinta en cuesta es otro esfuerzo (otras kcal y otro
 * icono) que andar en llano, así que van en filas distintas y no se promedian.
 */
const disciplineKey = (type: string, incline: boolean): string =>
  `${type.trim().toLowerCase()}|${incline ? 'cuesta' : 'llano'}`;

/** Id del día sintético "Solo cardio" (sin ejercicios de fuerza). */
export const CARDIO_ONLY_DAY_ID = '__cardio_only__';

/**
 * Día sintético para las sesiones de "solo cardio": no pertenece a ninguna
 * rutina y no tiene ejercicios de fuerza. El log resultante se marca cardioOnly.
 * Compartido por App (inserción), Cardio y Calendario (para resolver el día al
 * abrir el detalle, ya que no existe en ninguna rutina).
 */
export const CARDIO_ONLY_DAY: WorkoutDay = {
  id: CARDIO_ONLY_DAY_ID,
  dayNumber: 0,
  name: 'Solo cardio',
  emoji: 'run-fast',
  exercises: [],
};

/** ¿Es un log de solo cardio (sin fuerza)? */
export function isCardioOnlyLog(log: WorkoutLog): boolean {
  return !!log.cardioOnly || log.dayId === CARDIO_ONLY_DAY_ID;
}

/**
 * Degrada un log a "solo cardio": le quita la fuerza y lo reasigna al día
 * sintético, conservando el cardio. Es lo que hacen Inicio y Detalle al borrar
 * una sesión con la casilla "conservar cardio" (antes cada uno montaba el mismo
 * payload a mano). `updatedAt` se inyecta para poder testearlo con un sello fijo.
 */
export function toCardioOnlyLog(
  log: WorkoutLog,
  updatedAt: number = Date.now()
): WorkoutLog {
  return {
    ...log,
    dayId: CARDIO_ONLY_DAY_ID,
    exercises: [],
    cardioOnly: true,
    startsNewWeek: undefined,
    updatedAt,
  };
}

/**
 * Sufijo del id del log de cardio que sale de partir uno mixto. El id es
 * DETERMINISTA a propósito: si la separación corre en dos dispositivos, los dos
 * generan el mismo id y el sync los fusiona en vez de duplicar el cardio.
 */
const SPLIT_CARDIO_SUFFIX = '-cardio';

/**
 * Separa los logs MIXTOS (fuerza + cardio en el mismo registro) en dos sesiones
 * independientes, que es como se guardan desde que cardio y fuerza están
 * desligados: el log original se queda con la fuerza y sin cardio, y nace un log
 * de solo cardio con el mismo día y fecha.
 *
 * Es idempotente: un log ya separado no vuelve a tocarse (su cardio ya no está),
 * y el id del log nuevo se deriva del original, así que repetirlo no duplica.
 * La nota se queda con la FUERZA: se escribió desde el registro del entreno.
 *
 * Devuelve lo que hay que escribir; no toca el estado (lo aplica quien llama,
 * con los dispatch normales, para que el sync lo suba como cualquier cambio).
 */
export function splitMixedCardioLogs(
  logs: WorkoutLog[],
  updatedAt: number = Date.now()
): { updated: WorkoutLog[]; created: WorkoutLog[] } {
  const updated: WorkoutLog[] = [];
  const created: WorkoutLog[] = [];
  const existingIds = new Set(logs.map((log) => log.id));

  logs.forEach((log) => {
    // Mixto = tiene cardio Y tiene fuerza. Un log de solo cardio ya está bien.
    if (
      !cardioEntryDataOf(log.cardio).length ||
      isCardioOnlyLog(log) ||
      log.exercises.length === 0
    )
      return;

    const cardioId = `${log.id}${SPLIT_CARDIO_SUFFIX}`;
    // La fuerza se queda sin el cardio.
    updated.push({ ...log, cardio: undefined, updatedAt });
    // Y el cardio pasa a ser su propia sesión del mismo día. Si ya existe (otra
    // pasada, u otro dispositivo que ya lo separó y sincronizó), no se recrea.
    if (!existingIds.has(cardioId)) {
      created.push({
        ...toCardioOnlyLog(log, updatedAt),
        id: cardioId,
        cardio: log.cardio,
        // La nota es del entreno de fuerza, que es donde se escribió.
        notes: undefined,
        isDeload: undefined,
      });
    }
  });

  return { updated, created };
}

/**
 * Nombre del icono (MaterialCommunityIcons) de una disciplina de cardio.
 * `hasIncline` fuerza el icono de cuesta arriba. Se devuelve como string para
 * mantener esta librería libre de dependencias de UI; se castea en el consumidor.
 */
export function disciplineIconName(type: string, hasIncline = false): string {
  const tt = type.toLowerCase();
  if (hasIncline) return 'slope-uphill';
  if (tt.includes('andar') || tt.includes('walk')) return 'walk';
  if (tt.includes('bici') || tt.includes('bike')) return 'bike';
  if (
    tt.includes('elíptica') ||
    tt.includes('eliptica') ||
    tt.includes('elliptical')
  )
    return 'human-handsup';
  if (tt.includes('correr') || tt.includes('cinta') || tt.includes('run'))
    return 'run-fast';
  return 'run';
}

/**
 * Disciplina protagonista de una sesión o de un día: la que más kcal quema
 * (minutos como desempate). Es la que representa el día (icono del calendario).
 * Devuelve null si no hay disciplinas. Las kcal escalan linealmente con el peso
 * en todas las disciplinas, así que el orden no depende del peso usado.
 */
export function topKcalDiscipline(
  session: CardioSession | CardioDay
): MergedCardioEntry | null {
  if (!session.disciplines.length) return null;
  return session.disciplines.reduce((best, d) =>
    d.kcal > best.kcal ||
    (d.kcal === best.kcal && d.totalMinutes > best.totalMinutes)
      ? d
      : best
  );
}

/**
 * Icono que representa un día o una sesión de cardio: el de la disciplina que
 * más kcal quemó (cuesta arriba si la hizo con pendiente), o el genérico si no
 * hay disciplinas. Lo comparten la celda del Calendario y la cabecera del
 * detalle, para que el mismo día se vea con el mismo icono en los dos sitios.
 */
export function topDisciplineIconName(
  session: CardioSession | CardioDay
): string {
  const top = topKcalDiscipline(session);
  if (!top) return 'run-fast';
  return disciplineIconName(top.type, hasIncline(top.maxPendiente));
}

/** Una disciplina de la semana y en cuántos días se hizo. */
export interface WeekDisciplineCount {
  type: string;
  incline: boolean;
  days: number;
}

/**
 * Disciplinas de una semana con los DÍAS en que se hicieron (dos cintas el
 * mismo día cuentan uno: el día ya las trae fusionadas), de más a menos días y,
 * a igualdad, en el orden en que aparecieron. Alimenta los iconos de la
 * cabecera de semana de Cardio ("cinta ×2, bici").
 */
export function weekDisciplineCounts(
  week: Pick<CardioWeek, 'days'>
): WeekDisciplineCount[] {
  const byKey = new Map<string, WeekDisciplineCount>();
  for (const day of week.days) {
    for (const d of day.disciplines) {
      const incline = hasIncline(d.maxPendiente);
      const key = disciplineKey(d.type, incline);
      const entry = byKey.get(key);
      if (entry) entry.days += 1;
      else byKey.set(key, { type: d.type, incline, days: 1 });
    }
  }
  // sort es estable: a igualdad de días se queda el orden de aparición.
  return Array.from(byKey.values()).sort((a, b) => b.days - a.days);
}

/** Convierte un log en una sesión de cardio, o null si no tiene cardio. */
export function cardioSessionFromLog(
  log: WorkoutLog,
  weight: number | WeightSegment[] = ASSUMED_WEIGHT_KG
): CardioSession | null {
  const parsed = cardioEntriesOf(log.cardio);
  if (parsed.length === 0) return null;

  // Peso del log: constante, o el vigente cuando se registró (por createdAt).
  const weightKg =
    typeof weight === 'number'
      ? weight
      : weightForTimestamp(weight, log.createdAt);

  const date = log.date || dateKey(new Date(log.createdAt));

  // Reclasificación retroactiva: entradas antiguas con pendiente = andar en cinta.
  // Con su id también: las kcal miran antes el id que el rótulo.
  const entries = parsed.map((e) =>
    e.pendiente != null &&
    date <= TREADMILL_WALK_CUTOFF &&
    !e.type.toLowerCase().includes('andar')
      ? { ...e, type: TREADMILL_WALK_LABEL, discipline: 'treadmill-walk' }
      : e
  );

  const totalMinutes = entries.reduce((sum, e) => sum + (e.minutes ?? 0), 0);
  const totalKm = entries.reduce(
    (sum, e) =>
      sum +
      (e.speed != null && e.minutes != null ? e.speed * (e.minutes / 60) : 0),
    0
  );
  const speeds = entries
    .map((e) => e.speed)
    .filter((n): n is number => n != null);
  const avgSpeed = speeds.length
    ? speeds.reduce((a, b) => a + b, 0) / speeds.length
    : null;
  const disciplines = mergeSessionEntries(entries, weightKg);
  const totalKcal = disciplines.reduce((sum, d) => sum + d.kcal, 0);

  return {
    logId: log.id,
    date,
    entries,
    disciplines,
    totalMinutes,
    totalKm,
    avgSpeed,
    totalKcal,
  };
}

/**
 * Fusiona listas de disciplinas ya calculadas (de varias sesiones del mismo
 * día): suma minutos y kcal y extiende los rangos de velocidad y pendiente.
 * Las kcal ya vienen con el peso vigente de cada log, así que aquí solo se suman.
 */
export function mergeDisciplines(
  lists: MergedCardioEntry[][]
): MergedCardioEntry[] {
  const map = new Map<string, MergedCardioEntry>();
  const order: string[] = [];
  const extend = (
    a: number | null,
    b: number | null,
    pick: (x: number, y: number) => number
  ) => (a == null ? b : b == null ? a : pick(a, b));

  for (const list of lists) {
    for (const d of list) {
      // Misma clave que mergeSessionEntries: cada entrada fusionada ya es de un
      // solo tipo (llano o cuesta), así que basta con su pendiente máxima.
      const key = disciplineKey(d.type, hasIncline(d.maxPendiente));
      const merged = map.get(key);
      if (!merged) {
        map.set(key, { ...d });
        order.push(key);
        continue;
      }
      merged.totalMinutes += d.totalMinutes;
      merged.kcal += d.kcal;
      merged.minSpeed = extend(merged.minSpeed, d.minSpeed, Math.min);
      merged.maxSpeed = extend(merged.maxSpeed, d.maxSpeed, Math.max);
      merged.minPendiente = extend(
        merged.minPendiente,
        d.minPendiente,
        Math.min
      );
      merged.maxPendiente = extend(
        merged.maxPendiente,
        d.maxPendiente,
        Math.max
      );
    }
  }
  return order.map((k) => map.get(k)!);
}

/** Agrupa sesiones de cardio por fecha (ascendente). Un día = una unidad. */
export function groupSessionsByDay(
  sessions: CardioSession[],
  today: string = getToday()
): CardioDay[] {
  const byDate = new Map<string, CardioSession[]>();
  for (const session of sessions) {
    const bucket = byDate.get(session.date);
    if (bucket) bucket.push(session);
    else byDate.set(session.date, [session]);
  }

  return Array.from(byDate.keys())
    .sort()
    .map((date) => {
      const daySessions = byDate.get(date)!;
      return {
        date,
        sessions: daySessions,
        disciplines: mergeDisciplines(daySessions.map((s) => s.disciplines)),
        totalMinutes: daySessions.reduce((s, x) => s + x.totalMinutes, 0),
        totalKm: daySessions.reduce((s, x) => s + x.totalKm, 0),
        totalKcal: daySessions.reduce((s, x) => s + x.totalKcal, 0),
        isToday: date === today,
      };
    });
}

/** Todo el cardio registrado agrupado por fecha (ascendente). */
export function buildCardioDays(
  logs: WorkoutLog[],
  weight: number | WeightSegment[] = ASSUMED_WEIGHT_KG,
  today: string = getToday()
): CardioDay[] {
  const sessions = logs
    .map((l) => cardioSessionFromLog(l, weight))
    .filter((s): s is CardioSession => s != null);
  return groupSessionsByDay(sessions, today);
}

/** Clave de semana ISO 8601 (lunes-domingo) para una fecha YYYY-MM-DD. */
export function isoWeekKey(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.valueOf())) return '0000-W00';

  const target = new Date(d.valueOf());
  const dayNr = (d.getDay() + 6) % 7; // lunes = 0
  target.setDate(target.getDate() - dayNr + 3); // jueves de esta semana

  const firstThursday = new Date(target.getFullYear(), 0, 4);
  const firstDayNr = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDayNr + 3);

  const week =
    1 +
    Math.round(
      (target.valueOf() - firstThursday.valueOf()) / (7 * 24 * 3600 * 1000)
    );

  return `${target.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Rango lunes-domingo (YYYY-MM-DD) de la semana ISO que contiene la fecha. */
export function isoWeekRange(dateStr: string): { start: string; end: string } {
  const d = new Date(`${dateStr}T00:00:00`);
  const dayNr = (d.getDay() + 6) % 7; // lunes = 0
  const start = new Date(d);
  start.setDate(d.getDate() - dayNr);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const iso = (x: Date) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(
      x.getDate()
    ).padStart(2, '0')}`;
  return { start: iso(start), end: iso(end) };
}

/**
 * Agrupa todos los logs con cardio en semanas de calendario, calculando las
 * kcal semanales y su mejora respecto a la semana previa con datos.
 */
export function buildCardioWeeks(
  logs: WorkoutLog[],
  weight: number | WeightSegment[] = ASSUMED_WEIGHT_KG,
  today: string = getToday()
): CardioWeek[] {
  const sessions = logs
    .map((l) => cardioSessionFromLog(l, weight))
    .filter((s): s is CardioSession => s != null);
  if (sessions.length === 0) return [];

  const byWeek = new Map<string, CardioSession[]>();
  for (const session of sessions) {
    const key = isoWeekKey(session.date);
    const bucket = byWeek.get(key);
    if (bucket) bucket.push(session);
    else byWeek.set(key, [session]);
  }

  const keys = Array.from(byWeek.keys()).sort();
  const todayKey = isoWeekKey(today);

  let prevKcal: number | null = null;
  return keys.map((key, index) => {
    const weekSessions = byWeek
      .get(key)!
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date));

    const totalMinutes = weekSessions.reduce((s, x) => s + x.totalMinutes, 0);
    const totalKcal = weekSessions.reduce((s, x) => s + x.totalKcal, 0);
    const allSpeeds = weekSessions
      .flatMap((s) => s.entries.map((e) => e.speed))
      .filter((n): n is number => n != null);
    const avgSpeed = allSpeeds.length
      ? allSpeeds.reduce((a, b) => a + b, 0) / allSpeeds.length
      : null;

    let improvement: number | null = null;
    let kcalDelta: number | null = null;
    if (prevKcal != null && totalKcal > 0) {
      kcalDelta = totalKcal - prevKcal;
      if (prevKcal > 0) improvement = (kcalDelta / prevKcal) * 100;
    }
    if (totalKcal > 0) prevKcal = totalKcal;

    const { start, end } = isoWeekRange(weekSessions[0].date);
    // Una sesión = un día de cardio: si un día tiene fuerza y solo cardio, o
    // varias disciplinas, sigue contando como una.
    const days = groupSessionsByDay(weekSessions, today);

    return {
      weekNumber: index + 1,
      weekKey: key,
      weekStart: start,
      weekEnd: end,
      sessions: weekSessions,
      days,
      totalMinutes,
      avgSpeed,
      totalKcal,
      kcalDelta,
      sessionCount: days.length,
      improvement,
      isCurrent: key === todayKey,
    };
  });
}

/**
 * Fusiona las entradas de una sesión por disciplina (la pendiente cuenta como
 * disciplina propia, ver disciplineKey): suma los tiempos y guarda el rango
 * (mín-máx) de velocidad y de pendiente de cada una.
 */
export function mergeSessionEntries(
  entries: CardioEntry[],
  weightKg: number = ASSUMED_WEIGHT_KG
): MergedCardioEntry[] {
  const map = new Map<string, MergedCardioEntry>();
  const order: string[] = [];
  for (const e of entries) {
    const key = disciplineKey(e.type, hasIncline(e.pendiente));
    let merged = map.get(key);
    if (!merged) {
      merged = {
        type: e.type,
        totalMinutes: 0,
        minSpeed: null,
        maxSpeed: null,
        minPendiente: null,
        maxPendiente: null,
        kcal: 0,
      };
      map.set(key, merged);
      order.push(key);
    }
    merged.totalMinutes += e.minutes ?? 0;
    merged.kcal += estimateEntryKcal(e, weightKg);
    if (e.speed != null) {
      merged.minSpeed =
        merged.minSpeed == null ? e.speed : Math.min(merged.minSpeed, e.speed);
      merged.maxSpeed =
        merged.maxSpeed == null ? e.speed : Math.max(merged.maxSpeed, e.speed);
    }
    if (e.pendiente != null) {
      merged.minPendiente =
        merged.minPendiente == null
          ? e.pendiente
          : Math.min(merged.minPendiente, e.pendiente);
      merged.maxPendiente =
        merged.maxPendiente == null
          ? e.pendiente
          : Math.max(merged.maxPendiente, e.pendiente);
    }
  }
  return order.map((k) => map.get(k)!);
}

/**
 * Resultados de una entrada de cardio suelta (la que se registra), en el mismo
 * formato que formatMergedResults pero para un solo esfuerzo: "30 min, 10 km/h,
 * 5%". La pendiente solo se pinta si hay cuesta real (>0), igual que el icono.
 */
export function formatEntryResults(e: CardioEntry): string {
  const parts: string[] = [`${fmtNum(e.minutes ?? 0)} min`];
  if (e.speed != null) parts.push(`${fmtNum(e.speed)} km/h`);
  if (hasIncline(e.pendiente)) parts.push(`${fmtNum(e.pendiente as number)}%`);
  return parts.join(', ');
}

/** Solo los resultados de una disciplina: "44 min, 12-12.6 km/h, 2%". */
export function formatMergedResults(m: MergedCardioEntry): string {
  const parts: string[] = [`${fmtNum(m.totalMinutes)} min`];
  if (m.minSpeed != null && m.maxSpeed != null) {
    parts.push(`${rangeStr(m.minSpeed, m.maxSpeed)} km/h`);
  }
  if (m.minPendiente != null && m.maxPendiente != null) {
    parts.push(`${rangeStr(m.minPendiente, m.maxPendiente)}%`);
  }
  return parts.join(', ');
}

/** Agrupa las sesiones por mes natural con sus kcal (para la gráfica). */
export function buildCardioMonths(
  logs: WorkoutLog[],
  weight: number | WeightSegment[] = ASSUMED_WEIGHT_KG,
  today: string = getToday()
): CardioMonth[] {
  const sessions = logs
    .map((l) => cardioSessionFromLog(l, weight))
    .filter((s): s is CardioSession => s != null);
  if (sessions.length === 0) return [];

  const byMonth = new Map<string, CardioSession[]>();
  for (const session of sessions) {
    const key = session.date.slice(0, 7); // YYYY-MM
    const bucket = byMonth.get(key);
    if (bucket) bucket.push(session);
    else byMonth.set(key, [session]);
  }

  const keys = Array.from(byMonth.keys()).sort();
  // Mes de hoy en el huso del móvil (no UTC: el día 1 de madrugada contaría
  // como el mes anterior).
  const todayKey = today.slice(0, 7);

  let prevKcal: number | null = null;
  return keys.map((key) => {
    const monthSessions = byMonth.get(key)!;
    const totalMinutes = monthSessions.reduce((s, x) => s + x.totalMinutes, 0);
    const totalKm = monthSessions.reduce((s, x) => s + x.totalKm, 0);
    const totalKcal = monthSessions.reduce((s, x) => s + x.totalKcal, 0);
    const allSpeeds = monthSessions
      .flatMap((s) => s.entries.map((e) => e.speed))
      .filter((n): n is number => n != null);
    const avgSpeed = allSpeeds.length
      ? allSpeeds.reduce((a, b) => a + b, 0) / allSpeeds.length
      : null;

    let improvement: number | null = null;
    if (prevKcal != null && prevKcal > 0 && totalKcal > 0) {
      improvement = ((totalKcal - prevKcal) / prevKcal) * 100;
    }
    if (totalKcal > 0) prevKcal = totalKcal;

    const [year, month] = key.split('-').map(Number);
    return {
      monthKey: key,
      year,
      month: month - 1,
      avgSpeed,
      totalKcal,
      totalMinutes,
      totalKm,
      improvement,
      isCurrent: key === todayKey,
    };
  });
}
