import { WorkoutDay, WorkoutLog, WorkoutRoutine } from '../types';
import {
  BodyWeight,
  buildImprovementFromStrengthScores,
  getComparableWorkoutScores,
  ImprovementResult,
} from './progress';
import { dateKey, getLogTimestamp, getToday, logDateKey } from './utils';
import { isCardioOnlyLog } from './cardio';

/** Identifica el día de un log para agrupar/mover (undefined si no se conoce). */
export type DayKeyFn = (log: WorkoutLog) => string | number | undefined;

/**
 * El día de un log para agrupar semanas: su `dayId`. Fuente única: Inicio,
 * Calendario y Detalle usaban el `dayNumber` del día en la rutina, y retos,
 * logros y progreso el `dayId`; con un día que ya no está en la rutina no
 * cerraban la semana a la vez y la misma semana salía con dos números.
 */
export const logDayKey: DayKeyFn = (log) => log.dayId || undefined;

/** Mapa { numeroDeBloque (empezando en 1) -> logs ordenados por fecha ascendente }. */
export type WeekBlocks = Record<number, WorkoutLog[]>;

/** Lo que dura una semana desde su primer entreno, sin contar el margen. */
export const WEEK_LENGTH_DAYS = 7;

/**
 * Días de margen tras los 7 para terminar los días pendientes. Sin él, hacer el
 * último día de la rutina al octavo día abría semana nueva, y desde entonces
 * todas empezaban por ese día. Quien quiera semana nueva no tiene que esperar:
 * repetir un día ya hecho la abre igual.
 */
export const WEEK_GRACE_DAYS = 3;

/**
 * Fecha desde la que rige la caducidad de las semanas. Solo afecta a entrenos
 * de esta fecha en adelante: el histórico anterior se agrupa como siempre (sin
 * reloj), para no partir semanas viejas que se estiraron más de 7 días y mover
 * a posteriori sus %, rachas, retos e insignias.
 */
export const WEEK_EXPIRY_FROM = '2026-10-05';

/**
 * Fecha desde la que rige el margen, por lo mismo: los entrenos de antes siguen
 * con los 7 días justos con los que se agruparon.
 */
export const WEEK_GRACE_FROM = '2026-12-14';

/** Días de calendario entre dos claves `YYYY-MM-DD` (b - a). */
function daysBetweenKeys(a: string, b: string): number {
  const toUtc = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(b) - toUtc(a)) / (24 * 3600 * 1000));
}

/**
 * ¿Un entreno en la fecha `dateKeyStr` cae fuera de la semana que abrió
 * `firstLog`? Pasa cuando han pasado 10 días o más (7 + margen) desde el primer
 * entreno de la semana: volver tras una pausa empieza semana nueva sin que el
 * usuario tenga que forzarla. Se cuenta por fecha de calendario, no por hora.
 */
export function isPastWeekWindow(
  firstLog: WorkoutLog,
  dateKeyStr: string
): boolean {
  if (dateKeyStr < WEEK_EXPIRY_FROM) return false;
  const maxDays =
    dateKeyStr < WEEK_GRACE_FROM
      ? WEEK_LENGTH_DAYS
      : WEEK_LENGTH_DAYS + WEEK_GRACE_DAYS;
  return daysBetweenKeys(logDateKey(firstLog), dateKeyStr) >= maxDays;
}

/**
 * Agrupa los logs en "bloques" (semanas de entrenamiento).
 * Un bloque se cierra cuando vuelve a aparecer un día ya entrenado dentro de él,
 * de modo que cada bloque contiene como mucho una vez cada día de la rutina.
 *
 * @param logs Logs a agrupar (de una sola rutina, normalmente).
 * @param getDayKey Identifica el día de un log (undefined si no se conoce). La
 *   app agrupa SIEMPRE por `logDayKey`, el valor por defecto.
 */
export function groupLogsIntoWeekBlocks(
  logs: WorkoutLog[],
  getDayKey: DayKeyFn = logDayKey
): WeekBlocks {
  const sortedByDateAsc = [...logs].sort(
    (a, b) => getLogTimestamp(a) - getLogTimestamp(b)
  );
  const groupedByBlock: WeekBlocks = {};

  let block = 1;
  let currentBlockLogs: WorkoutLog[] = [];
  let seenDays = new Set<string | number>();

  sortedByDateAsc.forEach((log) => {
    const dayKey = getDayKey(log);

    // Se cierra el bloque y empieza otro cuando: (a) el usuario forzó una nueva
    // semana con este entreno (startsNewWeek), (b) reaparece un día ya
    // entrenado dentro del bloque, o (c) el bloque ha caducado, margen incluido
    // (ver `isPastWeekWindow`).
    const forcesNewWeek = !!log.startsNewWeek;
    const repeatsDay = !!dayKey && seenDays.has(dayKey);
    const expired =
      currentBlockLogs.length > 0 &&
      isPastWeekWindow(currentBlockLogs[0], logDateKey(log));
    if (
      (forcesNewWeek || repeatsDay || expired) &&
      currentBlockLogs.length > 0
    ) {
      groupedByBlock[block] = currentBlockLogs;
      block += 1;
      currentBlockLogs = [];
      seenDays = new Set();
    }

    currentBlockLogs.push(log);
    if (dayKey) {
      seenDays.add(dayKey);
    }
  });

  if (currentBlockLogs.length > 0) {
    groupedByBlock[block] = currentBlockLogs;
  }

  return groupedByBlock;
}

/** Números de bloque presentes, de la semana más antigua a la más reciente. */
export function orderedBlockNumbers(blocks: WeekBlocks): number[] {
  return Object.keys(blocks)
    .map(Number)
    .sort((a, b) => a - b);
}

/**
 * ¿Es una semana de descarga (deload)? La marca vive en los logs del bloque
 * (ver `WorkoutLog.isDeload`): basta con que uno la lleve para tratar la semana
 * entera como descarga.
 */
export function isDeloadBlock(weekLogs: WorkoutLog[]): boolean {
  return weekLogs.some((log) => log.isDeload);
}

/** Dirección de un movimiento de día entre semanas. */
export type WeekMoveDirection = 'prev' | 'next';

export interface WeekMovePlan {
  /**
   * Logs cuyo `startsNewWeek` cambia, ya con el nuevo valor aplicado
   * (`true` para forzar frontera, `undefined` para quitarla). Se persisten con
   * `UPDATE_WORKOUT_LOG`. Nunca cambia la fecha del log.
   */
  changedLogs: WorkoutLog[];
  /** El destino no existía: el movimiento crea una semana nueva. */
  createsNewWeek: boolean;
  /** El origen se queda sin días: esa semana desaparece al recomputar. */
  removesSourceWeek: boolean;
}

/**
 * Asigna a cada log (ordenado por fecha ascendente) el número de bloque al que
 * pertenece, con las MISMAS reglas que `groupLogsIntoWeekBlocks`. Devuelve el
 * array ordenado y el bloque de cada posición, base para calcular movimientos.
 */
function assignBlocks(
  logs: WorkoutLog[],
  getDayKey: DayKeyFn
): { sorted: WorkoutLog[]; blockOf: number[] } {
  const sorted = [...logs].sort(
    (a, b) => getLogTimestamp(a) - getLogTimestamp(b)
  );
  const blockOf: number[] = new Array(sorted.length);

  let block = 1;
  let blockFirst: WorkoutLog | undefined;
  let seenDays = new Set<string | number>();

  sorted.forEach((log, i) => {
    const dayKey = getDayKey(log);
    const forcesNewWeek = !!log.startsNewWeek;
    const repeatsDay = dayKey != null && seenDays.has(dayKey);
    const expired =
      !!blockFirst && isPastWeekWindow(blockFirst, logDateKey(log));
    if ((forcesNewWeek || repeatsDay || expired) && blockFirst) {
      block += 1;
      seenDays = new Set();
      blockFirst = undefined;
    }
    blockOf[i] = block;
    if (!blockFirst) blockFirst = log;
    if (dayKey != null) seenDays.add(dayKey);
  });

  return { sorted, blockOf };
}

/**
 * Calcula el plan para mover un día a la semana contigua, o `null` si el
 * movimiento no es legal. Las semanas no se guardan: son bloques derivados por
 * `groupLogsIntoWeekBlocks`, así que mover un día es desplazar la frontera del
 * bloque poniendo/quitando el flag `startsNewWeek` (por eso solo el primer y el
 * último día de una semana pueden moverse). Reglas:
 *
 *  - `'next'`: solo el ÚLTIMO día (fecha más reciente) de su semana puede ir a
 *    la siguiente, y solo si esa no tiene ya ese mismo día. Si no hay siguiente,
 *    se crea una semana nueva.
 *  - `'prev'`: solo el PRIMER día (fecha más antigua) de su semana puede ir a la
 *    anterior, y solo si esa no tiene ya ese mismo día. La primera semana no
 *    tiene anterior.
 *  - Si el origen se queda sin días, esa semana desaparece (implícito al
 *    recomputar los bloques).
 *
 * `getDayKey` debe ser la MISMA función con la que se agrupan las semanas en la
 * pantalla que llama (`logDayKey`), para que el chequeo de "día igual" coincida
 * con lo que ve el usuario.
 */
export function planWeekMove(
  logs: WorkoutLog[],
  logId: string,
  direction: WeekMoveDirection,
  getDayKey: DayKeyFn
): WeekMovePlan | null {
  const { sorted, blockOf } = assignBlocks(logs, getDayKey);
  const idx = sorted.findIndex((log) => log.id === logId);
  if (idx === -1) return null;

  const moved = sorted[idx];
  const movedKey = getDayKey(moved);
  const currentBlock = blockOf[idx];

  const keysOfBlock = (block: number): Set<string | number> => {
    const keys = new Set<string | number>();
    sorted.forEach((log, i) => {
      if (blockOf[i] !== block) return;
      const key = getDayKey(log);
      if (key != null) keys.add(key);
    });
    return keys;
  };
  const setFlag = (log: WorkoutLog): WorkoutLog => ({
    ...log,
    startsNewWeek: true,
  });
  const clearFlag = (log: WorkoutLog): WorkoutLog => ({
    ...log,
    startsNewWeek: undefined,
  });
  const blockSize = blockOf.filter((b) => b === currentBlock).length;

  if (direction === 'next') {
    // Debe ser el último día de su semana (fecha más reciente del bloque).
    const isLastOfBlock = blockOf.lastIndexOf(currentBlock) === idx;
    if (!isLastOfBlock) return null;

    const changedLogs: WorkoutLog[] = [];
    const hasNext = idx + 1 < sorted.length;

    if (!hasNext) {
      // No hay semana siguiente: mover el único día de la última semana no crea
      // nada (ya es su propia semana), así que solo tiene sentido si hay más
      // días detrás que se quedan formando la semana anterior.
      if (blockSize <= 1) return null;
      changedLogs.push(setFlag(moved));
      return { changedLogs, createsNewWeek: true, removesSourceWeek: false };
    }

    const nextFirst = sorted[idx + 1];
    // La semana siguiente no puede tener ya ese mismo día.
    if (movedKey != null && keysOfBlock(blockOf[idx + 1]).has(movedKey)) {
      return null;
    }
    // Al encabezarla, la semana siguiente pasa a contar su plazo desde el
    // movido: si alguno de sus días queda fuera, la semana se partiría.
    const nextBlock = blockOf[idx + 1];
    const nextOverflows = sorted.some(
      (log, i) =>
        blockOf[i] === nextBlock && isPastWeekWindow(moved, logDateKey(log))
    );
    if (nextOverflows) return null;
    // El día movido pasa a encabezar la semana siguiente; se limpia la frontera
    // manual del que era su primer día para no dejar el movido solo en un bloque.
    if (!moved.startsNewWeek) changedLogs.push(setFlag(moved));
    if (nextFirst.startsNewWeek) changedLogs.push(clearFlag(nextFirst));
    if (changedLogs.length === 0) return null;
    return {
      changedLogs,
      createsNewWeek: false,
      removesSourceWeek: blockSize <= 1,
    };
  }

  // direction === 'prev'
  // Debe ser el primer día de su semana (fecha más antigua del bloque)...
  const isFirstOfBlock = blockOf.indexOf(currentBlock) === idx;
  if (!isFirstOfBlock) return null;
  // ...y tiene que existir una semana anterior.
  if (idx === 0) return null;

  const prevBlock = blockOf[idx - 1];
  // La semana anterior no puede tener ya ese mismo día.
  if (movedKey != null && keysOfBlock(prevBlock).has(movedKey)) return null;
  // Ni puede quedar fuera del plazo de su primer entreno: la semana anterior ya
  // habría caducado y el día volvería a abrir semana (el movimiento no haría nada).
  const prevFirst = sorted[blockOf.indexOf(prevBlock)];
  if (isPastWeekWindow(prevFirst, logDateKey(moved))) return null;

  const changedLogs: WorkoutLog[] = [];
  // El día movido se une a la semana anterior: se quita su frontera.
  if (moved.startsNewWeek) changedLogs.push(clearFlag(moved));
  // El siguiente día (si lo hay en esta semana) pasa a encabezarla.
  const hasSecond =
    idx + 1 < sorted.length && blockOf[idx + 1] === currentBlock;
  if (hasSecond && !sorted[idx + 1].startsNewWeek) {
    changedLogs.push(setFlag(sorted[idx + 1]));
  }
  if (changedLogs.length === 0) return null;
  return {
    changedLogs,
    createsNewWeek: false,
    removesSourceWeek: !hasSecond,
  };
}

/**
 * Decide si un movimiento de día entre semanas necesita confirmación: la pide si
 * vacía la semana de origen o si toca (origen o destino) una semana ya completada.
 * Inicio y Detalle compartían esta decisión; cada uno aporta su `sourceBlock` y su
 * `isBlockCompleted` (con la agrupación que use), así que la semántica no cambia.
 */
export function weekMoveNeedsConfirm(params: {
  plan: WeekMovePlan;
  sourceBlock: number | undefined;
  direction: WeekMoveDirection;
  isBlockCompleted: (block: number | undefined) => boolean;
}): boolean {
  const { plan, sourceBlock, direction, isBlockCompleted } = params;
  const destBlock =
    sourceBlock == null
      ? undefined
      : direction === 'prev'
      ? sourceBlock - 1
      : sourceBlock + 1;
  return (
    plan.removesSourceWeek ||
    isBlockCompleted(sourceBlock) ||
    isBlockCompleted(destBlock)
  );
}

/**
 * ¿Reasignar un log a `newTimestamp` lo mete en una semana que YA tiene ese
 * mismo día? En ese caso el bloque se parte en dos por el punto de inserción
 * (el día repetido abre semana nueva; ver `groupLogsIntoWeekBlocks`), así que la
 * pantalla avisa antes con `ConfirmModal`. Se agrupa el resto de logs por su
 * semana natural y se busca aquel cuyo tramo temporal contiene la nueva fecha:
 * si ese tramo ya entrenó el mismo día (misma clave), habrá choque.
 */
export function assignmentDuplicatesDayInWeek(
  logs: WorkoutLog[],
  movedLog: WorkoutLog,
  newTimestamp: number,
  getDayKey: DayKeyFn
): boolean {
  const movedKey = getDayKey(movedLog);
  if (movedKey == null) return false;

  const others = logs.filter((log) => log.id !== movedLog.id);
  const blocks = groupLogsIntoWeekBlocks(others, getDayKey);

  for (const blockNumber of orderedBlockNumbers(blocks)) {
    const weekLogs = blocks[blockNumber];
    const times = weekLogs.map(getLogTimestamp);
    const min = Math.min(...times);
    const max = Math.max(...times);
    if (newTimestamp >= min && newTimestamp <= max) {
      return weekLogs.some((log) => getDayKey(log) === movedKey);
    }
  }
  return false;
}

/**
 * ¿Reasignar un log a `newTimestamp` lo deja solo en una semana, con otras
 * semanas después? Es el día olvidado metido entre dos semanas ya cerradas:
 * repite un día de la anterior, abre bloque propio y la siguiente abre el suyo,
 * así que el histórico gana una semana de un solo día que baja el % y la racha.
 * `assignmentDuplicatesDayInWeek` no lo ve porque la fecha cae en el hueco
 * entre semanas. Abrir la semana en curso (nada después) no cuenta, y con una
 * rutina de un solo día todas las semanas son de un día.
 */
export function assignmentOpensLoneWeek(
  logs: WorkoutLog[],
  movedLog: WorkoutLog,
  newTimestamp: number,
  getDayKey: DayKeyFn,
  routineDayCount: number
): boolean {
  if (routineDayCount <= 1) return false;
  const others = logs.filter(
    (log) => log.id !== movedLog.id && !isCardioOnlyLog(log)
  );
  if (!others.some((log) => getLogTimestamp(log) > newTimestamp)) return false;
  const placed: WorkoutLog = {
    ...movedLog,
    createdAt: newTimestamp,
    date: dateKey(new Date(newTimestamp)),
  };
  const blocks = groupLogsIntoWeekBlocks([...others, placed], getDayKey);
  return Object.values(blocks).some(
    (block) => block.length === 1 && block[0].id === movedLog.id
  );
}

/**
 * ¿Poner un entreno en `newTimestamp` descoloca las semanas? 'split' si cae en
 * una semana que ya tiene ese mismo día (se parte en dos); 'lone' si queda solo
 * en una semana entre otras (día olvidado entre dos semanas cerradas). Fuente
 * única del aviso que dan el registro y el Detalle al cambiar la fecha: los
 * dos tienen que avisar de lo mismo. El cardio suelto no forma semanas: ni
 * avisa al moverlo ni cuenta entre los entrenos de la rutina.
 */
export function dateAssignmentConflict(
  routineLogs: WorkoutLog[],
  movedLog: WorkoutLog,
  newTimestamp: number,
  getDayKey: DayKeyFn,
  routineDayCount: number
): 'split' | 'lone' | null {
  if (isCardioOnlyLog(movedLog)) return null;
  const strengthLogs = routineLogs.filter((log) => !isCardioOnlyLog(log));
  if (
    assignmentDuplicatesDayInWeek(
      strengthLogs,
      movedLog,
      newTimestamp,
      getDayKey
    )
  ) {
    return 'split';
  }
  if (
    assignmentOpensLoneWeek(
      strengthLogs,
      movedLog,
      newTimestamp,
      getDayKey,
      routineDayCount
    )
  ) {
    return 'lone';
  }
  return null;
}

/** Una semana está completa cuando tiene entrenados todos los días de la rutina. */
export function isWeekCompleted(
  weekLogs: WorkoutLog[],
  activeDays: WorkoutDay[]
): boolean {
  if (weekLogs.length === 0 || activeDays.length === 0) return false;

  const daysWithLogs = new Set(weekLogs.map((log) => log.dayId));
  return activeDays.every((day) => daysWithLogs.has(day.id));
}

/**
 * ¿La semana da para hitos? Al menos la mitad de los días de la rutina
 * entrenados (3 de 5, 2 de 4). Con menos, el póster celebraría una semana a
 * medias.
 */
export function hasEnoughDaysForAchievements(
  weekLogs: WorkoutLog[],
  activeDays: WorkoutDay[]
): boolean {
  if (activeDays.length === 0) return false;
  const daysWithLogs = new Set(weekLogs.map((log) => log.dayId));
  const done = activeDays.filter((day) => daysWithLogs.has(day.id)).length;
  return done * 2 >= activeDays.length;
}

/** Último log de cada día de una semana, indexado por `dayId`. */
export function latestLogsByDayId(
  weekLogs: WorkoutLog[]
): Record<string, WorkoutLog> {
  const latestByDayId: Record<string, WorkoutLog> = {};
  [...weekLogs]
    .sort((a, b) => getLogTimestamp(b) - getLogTimestamp(a))
    .forEach((log) => {
      if (!log.dayId) return;
      if (!latestByDayId[log.dayId]) {
        latestByDayId[log.dayId] = log;
      }
    });
  return latestByDayId;
}

/** Días distintos entrenados en una semana. */
function trainedDayIds(weekLogs: WorkoutLog[]): Set<string> {
  return new Set(weekLogs.map((log) => log.dayId).filter(Boolean));
}

/**
 * Cómo va la semana EN CURSO de una rutina: qué días lleva entrenados y cuál
 * toca ahora. Fuente única de "el día que toca", que Inicio nombra en su hero y
 * "Elige la sesión" marca en la lista; derivarlo por separado en cada pantalla
 * es la forma segura de que acaben discrepando.
 *
 * `nextDay` es una SUGERENCIA, nunca una regla: saltarse un día es normal y
 * elegir otro sigue estando a un toque. Es el primero de la rutina que aún no
 * se ha entrenado esta semana.
 *
 * Con la semana ya completa —o caducada, ver `isPastWeekWindow`— el próximo
 * entreno abre semana NUEVA, así que `trained` vuelve a salir vacío (nada
 * entrenado en la que empieza) y el día que toca es el primero de la rutina.
 *
 * @param today Fecha de referencia (`YYYY-MM-DD`); por defecto, hoy.
 */
export interface CurrentWeekState {
  /** Días ya entrenados en la semana en curso (vacío si toca semana nueva). */
  trained: Set<string>;
  /** El día que toca: el primero sin entrenar, o el Día 1 si toca semana nueva. */
  nextDay: WorkoutDay | undefined;
  /** Número de la semana en curso, el mismo que pinta Inicio ("Semana N"). */
  weekNumber: number;
  /** Registro de cada día ya entrenado esta semana (para abrir su detalle). */
  logByDayId: Record<string, WorkoutLog>;
}

export function currentWeekDayState(
  routine: WorkoutRoutine | undefined,
  logs: WorkoutLog[],
  today: string = getToday()
): CurrentWeekState {
  const days = routine?.days ?? [];
  if (!routine || days.length === 0) {
    return {
      trained: new Set<string>(),
      nextDay: undefined,
      weekNumber: 1,
      logByDayId: {},
    };
  }

  // Solo la fuerza de ESTA rutina: el cardio suelto no ocupa un día del plan.
  const routineLogs = logs.filter(
    (log) => log.routineId === routine.id && !log.cardioOnly
  );
  const blocks = groupLogsIntoWeekBlocks(routineLogs);
  const ordered = orderedBlockNumbers(blocks);
  const lastWeekLogs = ordered.length
    ? blocks[ordered[ordered.length - 1]]
    : [];
  // Semana caducada: el próximo entreno ya no cabe en ella.
  const currentWeekLogs =
    lastWeekLogs.length && isPastWeekWindow(lastWeekLogs[0], today)
      ? []
      : lastWeekLogs;

  const trained = trainedDayIds(currentWeekLogs);
  const pending = days.find((day) => !trained.has(day.id));
  // Semana completa o caducada: la que toca es la SIGUIENTE (aún sin entrenos).
  const opensNewWeek = !pending || currentWeekLogs.length === 0;
  const lastBlock = ordered.length ? ordered[ordered.length - 1] : 0;

  return {
    trained: pending ? trained : new Set<string>(),
    nextDay: pending ?? days[0],
    weekNumber: opensNewWeek ? lastBlock + 1 : lastBlock,
    logByDayId: pending ? latestLogsByDayId(currentWeekLogs) : {},
  };
}

/**
 * Log de referencia de cada día: la ÚLTIMA sesión de ese día (que no sea de
 * descarga) anterior a la semana que se mide. Si la semana anterior no tiene
 * ese día entrenado se retrocede hasta la última en la que sí se hizo, en vez
 * de contarlo como un cero —eso disparaba el % de la semana: una semana
 * completa contra otra a la que le faltaban dos días salía en +70% aunque cada
 * día hubiera subido un 3%—. Es el mismo criterio que el % de cada día en
 * Inicio, así que el porcentaje de la semana es coherente con sus tarjetas.
 *
 * @param priorLogs Logs anteriores a la semana medida (histórico de la rutina).
 */
export function referenceLogsByDay(
  priorLogs: WorkoutLog[],
  dayIds: string[]
): Record<string, WorkoutLog> {
  const wanted = new Set(dayIds);
  const latestByDayId: Record<string, WorkoutLog> = {};

  [...priorLogs]
    .filter((log) => !!log.dayId && !log.isDeload && wanted.has(log.dayId))
    .sort((a, b) => getLogTimestamp(b) - getLogTimestamp(a))
    .forEach((log) => {
      if (!latestByDayId[log.dayId]) {
        latestByDayId[log.dayId] = log;
      }
    });

  return latestByDayId;
}

/**
 * Mejora de una semana respecto al histórico. Cada día entrenado esta semana se
 * mide contra su propia sesión anterior (ver `referenceLogsByDay`), y los días
 * sin ninguna sesión previa quedan FUERA de los dos lados de la comparación:
 * pera con pera. Si ningún día tiene referencia, no hay nada que comparar.
 *
 * @param priorLogs Logs anteriores a esta semana. Basta con los de la semana
 *   previa, pero pasando el histórico completo los días que faltaron en ella se
 *   comparan contra la última vez que se hicieron.
 */
export function getWeekImprovement(
  currentWeekLogs: WorkoutLog[],
  priorLogs: WorkoutLog[],
  activeDays: WorkoutDay[],
  bodyWeight?: BodyWeight
): ImprovementResult | null {
  if (activeDays.length === 0) return null;
  return improvementAgainstHistory(currentWeekLogs, priorLogs, bodyWeight);
}

/**
 * Igual que `getWeekImprovement` pero sin depender de la rutina activa: lo usa
 * el póster de logros, que trabaja solo con logs. Es la ÚNICA implementación del
 * porcentaje de una semana, para que tarjeta y póster no puedan divergir.
 */
export function improvementAgainstHistory(
  currentWeekLogs: WorkoutLog[],
  priorLogs: WorkoutLog[],
  bodyWeight?: BodyWeight
): ImprovementResult | null {
  const days = comparableDayScores(currentWeekLogs, priorLogs, bodyWeight);
  if (days.length === 0) return null;

  let currentScore = 0;
  let previousScore = 0;
  days.forEach((day) => {
    currentScore += day.current;
    previousScore += day.previous;
  });

  if (currentScore <= 0 && previousScore <= 0) return null;
  return buildImprovementFromStrengthScores(currentScore, previousScore);
}

/**
 * Puntuación de cada día de la semana frente a su sesión anterior. Solo salen
 * los días CON referencia; dentro de cada uno solo cuentan los ejercicios que
 * están en las DOS sesiones: uno que hoy no se hizo no vale cero (ver
 * `getComparableWorkoutScores`). Base común de la mejora de la semana y del
 * recuento de días mejorados.
 */
function comparableDayScores(
  currentWeekLogs: WorkoutLog[],
  priorLogs: WorkoutLog[],
  bodyWeight?: BodyWeight
): { dayId: string; current: number; previous: number }[] {
  const currentByDayId = latestLogsByDayId(currentWeekLogs);
  const currentDayIds = Object.keys(currentByDayId);
  if (currentDayIds.length === 0) return [];

  const references = referenceLogsByDay(priorLogs, currentDayIds);
  const days: { dayId: string; current: number; previous: number }[] = [];
  currentDayIds.forEach((dayId) => {
    const reference = references[dayId];
    if (!reference) return;
    const scores = getComparableWorkoutScores(
      currentByDayId[dayId],
      reference,
      bodyWeight
    );
    days.push({ dayId, current: scores.current, previous: scores.previous });
  });
  return days;
}

/**
 * Cuántos días de la semana mejoran al menos `minPercent` respecto a su propia
 * sesión anterior (solo pueden contar los que tienen con qué compararse). Es
 * la base del reto "+3 %": no vale un único día muy bueno que suba la suma de
 * la semana; se pide que lo hagan la mitad o más de los días de la rutina.
 */
export function countImprovedDays(
  currentWeekLogs: WorkoutLog[],
  priorLogs: WorkoutLog[],
  minPercent: number,
  bodyWeight?: BodyWeight
): number {
  let improved = 0;
  comparableDayScores(currentWeekLogs, priorLogs, bodyWeight).forEach((day) => {
    if (day.current <= 0 && day.previous <= 0) return;
    const result = buildImprovementFromStrengthScores(
      day.current,
      day.previous
    );
    if (result && result.isImproved && result.percent >= minPercent) {
      improved += 1;
    }
  });
  return improved;
}

export interface StreakSummary {
  /** Semanas completas consecutivas hasta la última. */
  weeks: number;
  /** Días entrenados en esas semanas (la métrica que muestra el póster). */
  days: number;
  /** Todas las semanas registradas están completas: nunca se faltó un día. */
  isPerfect: boolean;
}

/**
 * Racha de semanas completas hasta `upToBlock` (por defecto, la última).
 * Una semana en curso (la más reciente, aún incompleta) no rompe la racha: aún
 * está a tiempo de completarse.
 */
export function computeStreak(
  blocks: WeekBlocks,
  activeDays: WorkoutDay[],
  upToBlock?: number
): StreakSummary {
  const ordered = orderedBlockNumbers(blocks);
  const lastIndex =
    upToBlock == null ? ordered.length - 1 : ordered.indexOf(upToBlock);

  let weeks = 0;
  let days = 0;
  for (let i = lastIndex; i >= 0; i--) {
    const weekLogs = blocks[ordered[i]] || [];
    if (isWeekCompleted(weekLogs, activeDays)) {
      weeks++;
      days += trainedDayIds(weekLogs).size;
      continue;
    }
    // La última semana del tramo puede estar en curso: no cuenta, pero tampoco
    // corta la racha de las anteriores.
    if (i === lastIndex) continue;
    break;
  }

  const consideredBlocks = ordered.slice(0, lastIndex + 1);
  const isPerfect =
    consideredBlocks.length > 0 &&
    consideredBlocks.every((block) =>
      isWeekCompleted(blocks[block] || [], activeDays)
    );

  return { weeks, days, isPerfect };
}

/** Logs de todas las semanas anteriores a un bloque (histórico para récords). */
export function logsBeforeBlock(
  blocks: WeekBlocks,
  block: number
): WorkoutLog[] {
  return orderedBlockNumbers(blocks)
    .filter((candidate) => candidate < block)
    .flatMap((candidate) => blocks[candidate] || []);
}

/** Entrenos totales (días distintos) hasta un bloque inclusive. */
export function workoutsUpToBlock(blocks: WeekBlocks, block: number): number {
  return orderedBlockNumbers(blocks)
    .filter((candidate) => candidate <= block)
    .reduce(
      (total, candidate) => total + trainedDayIds(blocks[candidate] || []).size,
      0
    );
}

export interface WeekProgressPoint {
  week: number;
  improvement: number;
  /** La semana más reciente, si aún le faltan días por entrenar. */
  isCurrent?: boolean;
  /** La semana no tiene todos los días de la rutina entrenados. */
  isIncomplete?: boolean;
  /** Semana de descarga: al margen de las estadísticas (barra en blanco, sin %). */
  isDeload?: boolean;
  /**
   * No hay NADA que medir esta semana para lo que pide la serie: sin filtro,
   * una semana sin sesiones; con filtro por día, una semana en la que ese día
   * no se entrenó. Su `improvement` es 0 por falta de dato, no por haberse
   * quedado igual, así que quien dibuja debe omitirla en vez de pintar un cero
   * que se lee como estancamiento.
   *
   * OJO: no es lo mismo que `isIncomplete`. Una semana incompleta (le faltan
   * días, pero entrenó los que mide la serie) SÍ compara: cada día se enfrenta
   * a su propia base.
   */
  isMissing?: boolean;
}

/**
 * Serie de progreso semanal de una rutina. Cada semana se compara contra la
 * PRIMERA (progreso acumulado), a diferencia del listado de Inicio, que compara
 * contra la semana anterior.
 *
 * @param dayFilter Si se indica, la serie mide solo ese día de la rutina.
 * @param bodyWeight Peso corporal, para los ejercicios que lo levantan.
 */
export function buildWeekProgress(
  logs: WorkoutLog[],
  routineId?: string,
  activeDays: WorkoutDay[] = [],
  dayFilter?: string,
  bodyWeight?: BodyWeight
): WeekProgressPoint[] {
  if (!routineId) return [];

  // Las sesiones de solo cardio no cuentan como entrenamiento de fuerza.
  const routineLogs = logs.filter(
    (log) => log.routineId === routineId && !log.cardioOnly
  );
  if (routineLogs.length === 0) return [];

  const blocks = groupLogsIntoWeekBlocks(routineLogs);
  const ordered = orderedBlockNumbers(blocks);

  const blockHasDay = (weekLogs: WorkoutLog[], dayId: string) =>
    weekLogs.some((log) => log.dayId === dayId);

  // La base es la primera semana de CARGA: una descarga no sirve de referencia.
  const firstLoadBlock = ordered.find(
    (blockNumber) => !isDeloadBlock(blocks[blockNumber] || [])
  );

  // Base POR DÍA: la primera vez que se entrenó ese día (sin contar descargas).
  // No basta con los días de la primera semana: si un día debutó más tarde (o
  // faltó esa semana), contarlo como cero en la base disparaba el porcentaje.
  const baseLogByDayId: Record<string, WorkoutLog> = {};
  [...routineLogs]
    .filter((log) => !!log.dayId && !log.isDeload)
    .sort((a, b) => getLogTimestamp(a) - getLogTimestamp(b))
    .forEach((log) => {
      if (!baseLogByDayId[log.dayId]) {
        baseLogByDayId[log.dayId] = log;
      }
    });

  const points: WeekProgressPoint[] = ordered.map((blockNumber, index) => {
    const weekLogs = blocks[blockNumber] || [];
    const week = index + 1;

    // Con filtro por día, una semana está "incompleta" si NO entrenó ese día;
    // sin filtro, si le faltan días de la rutina.
    const isIncomplete = dayFilter
      ? !blockHasDay(weekLogs, dayFilter)
      : !isWeekCompleted(weekLogs, activeDays);

    // Semana de descarga: al margen de las estadísticas (barra en blanco, sin %,
    // no compara ni sirve de base).
    if (isDeloadBlock(weekLogs)) {
      return { week, improvement: 0, isIncomplete, isDeload: true };
    }

    // Sin dato que medir. Va ANTES de la base: con filtro por día, una semana
    // que no entrenó ese día tampoco puede ser su referencia, ni siquiera
    // siendo la primera de carga.
    if (!weekLogs.length) {
      return { week, improvement: 0, isIncomplete, isMissing: true };
    }
    // Con filtro activo, las semanas que no entrenaron ese día no puntúan: no
    // hay dato, así que la serie las omite (ver `isMissing`).
    if (dayFilter && !blockHasDay(weekLogs, dayFilter)) {
      return { week, improvement: 0, isIncomplete, isMissing: true };
    }

    // La primera semana de carga es la base: 0% por definición.
    if (blockNumber === firstLoadBlock) {
      return { week, improvement: 0, isIncomplete };
    }

    // Una semana incompleta NO se penaliza por los días que faltan: cada día
    // entrenado (o el filtrado) se compara contra su PROPIA base, y los que aún
    // no tienen base quedan fuera de los dos lados. Pera con pera, igual que el
    // porcentaje del listado.
    const currentByDayId = latestLogsByDayId(weekLogs);
    const currentDayIds = dayFilter ? [dayFilter] : Object.keys(currentByDayId);

    let currentScore = 0;
    let baseScore = 0;
    currentDayIds.forEach((dayId) => {
      const base = baseLogByDayId[dayId];
      if (!base || !currentByDayId[dayId]) return;
      const scores = getComparableWorkoutScores(
        currentByDayId[dayId],
        base,
        bodyWeight
      );
      currentScore += scores.current;
      baseScore += scores.previous;
    });

    const improvement =
      currentScore <= 0 && baseScore <= 0
        ? null
        : buildImprovementFromStrengthScores(currentScore, baseScore);

    const signedDelta = improvement
      ? improvement.isImproved
        ? improvement.percent
        : -improvement.percent
      : 0;

    return {
      week,
      improvement: Math.round(signedDelta * 10) / 10,
      isIncomplete,
    };
  });

  // La última semana entrenada es la "semana en curso" SOLO si aún le faltan
  // días. Si está completa no hay semana abierta, y marcarla como en curso
  // pintaría una semana fantasma en rutinas cerradas o recién completadas.
  const lastWeekLogs = blocks[ordered[ordered.length - 1]] || [];
  if (!isWeekCompleted(lastWeekLogs, activeDays) && points.length > 0) {
    points[points.length - 1] = {
      ...points[points.length - 1],
      isCurrent: true,
    };
  }

  return points;
}

/**
 * Semanas de `buildWeekProgress` que la gráfica dibuja como barra: las
 * posteriores a la base (la primera semana con dato) que no sean de descarga
 * ni estén sin dato. Con filtro por día la base es la primera semana que
 * entrenó ESE día: un día que debutó en la semana 2 se compararía consigo
 * mismo y pintaba un 0% falso.
 */
export function progressChartWeeks(
  points: WeekProgressPoint[]
): WeekProgressPoint[] {
  const baseIndex = points.findIndex(
    (point) => !point.isDeload && !point.isMissing
  );
  if (baseIndex < 0) return [];
  return points
    .slice(baseIndex + 1)
    .filter((point) => !point.isDeload && !point.isMissing);
}

/**
 * Fechas (YYYY-MM-DD) que YA tienen un entreno de fuerza, ignorando el log que
 * se esté editando. Es la regla "un entrenamiento por día": el Calendario pinta
 * UNA celda por fecha, así que un segundo entreno ese día quedaría escondido, y
 * además un día repetido abre bloque de semana nueva (ver `groupLogsIntoWeekBlocks`).
 * En vez de tolerarlo y disimularlo, no se deja crear: el selector de día no
 * arranca otro y "Fecha del entreno" pinta esos días bloqueados.
 *
 * El cardio no cuenta: cardio y fuerza el mismo día conviven (cada modo del
 * Calendario tiene su propia celda).
 */
export function takenStrengthDates(
  logs: WorkoutLog[],
  exceptLogId?: string
): string[] {
  const dates = new Set<string>();
  logs.forEach((log) => {
    if (isCardioOnlyLog(log)) return;
    if (exceptLogId && log.id === exceptLogId) return;
    const date = logDateKey(log);
    if (date) dates.add(date);
  });
  return [...dates];
}
