import { subscribeTheme } from '@lib/themeStore';
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  useWindowDimensions,
  Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWorkout } from '@hooks/useWorkout';
import { useDeferredReady } from '@hooks/useDeferredReady';
import { useAccountLevel } from '@hooks/useAccountLevel';
import { useOnTabLeave } from '@hooks/useTabFocus';
import { useCurrentWorkout } from '@hooks/useCurrentWorkout';
import { useToday } from '@hooks/useToday';
import { WorkoutDay, WorkoutRoutine, WorkoutLog } from '../../types';
import { getDisplayDayName, theme, useThemeVersion } from '@lib/theme';
import { dayNameText, weekTitleText } from '@lib/textStyles';
import { fmtNum, localizeDecimals, t, useLanguageVersion } from '@lib/i18n';
import { useBodyWeight } from '@lib/bodyWeight';
import { buildWorkoutImprovement, ImprovementResult } from '@lib/progress';
import {
  findDayInRoutines,
  getLogTimestamp,
  logDateKey,
  weekdayDayMonth,
} from '@lib/utils';
import { animateLayout } from '@lib/layoutAnimation';
import {
  buildWeekProgress,
  progressChartWeeks,
  computeStreak,
  currentWeekDayState,
  getWeekImprovement,
  groupLogsIntoWeekBlocks,
  hasEnoughDaysForAchievements,
  isDeloadBlock,
  isWeekCompleted,
  logsBeforeBlock,
  orderedBlockNumbers,
  workoutsUpToBlock,
  WeekProgressPoint,
} from '@lib/weeks';
import { computeWeekAchievements, WeekAchievements } from '@lib/achievements';
import { computeWeekExtras } from '@lib/weekExtras';
import { useChallengeWins } from '@lib/level';
import {
  AnchorMenu,
  Button,
  ChallengesModal,
  Collapsible,
  ConfirmModal,
  DayAccentIcon,
  getFloatingPrimaryNavMetrics,
  GlassTopBar,
  GLASS_TOP_BAR_CONTENT_GAP,
  useGlassTopBarHeight,
  HeroCard,
  ChallengesStrip,
  StatsStrip,
  HeroVariant,
  GradientFill,
  HistoryCard,
  HistoryCardRow,
  TrendDelta,
  BarChart,
  ChartCard,
  ChartCardStat,
  BarChartPoint,
  getChartWidth,
  resolveDayIcon,
  SEGMENTED_FILTER_CHART_GAP,
  SectionLegend,
  SegmentedFilter,
  SegmentedOption,
  StretchScrollView,
  LoadMoreButton,
  WeekDaysRow,
} from '../../components';
import { dayLogProgress } from '@lib/openWorkout';
import { routineHasWorkouts } from '@lib/routines';

interface HomeScreenProps {
  onSelectDay: (day: WorkoutDay) => void;
  onSelectLog?: (log: WorkoutLog, day: WorkoutDay) => void;
  onEditLog?: (log: WorkoutLog, day: WorkoutDay) => void;
  onOpenDaySelector?: () => void;
  onOpenRoutineSelector?: () => void;
  // Ficha de la rutina que se ENSEÑA (la del subtítulo). Sin rutina no se pasa.
  onOpenDisplayedRoutine?: () => void;
  onCreateRoutine?: () => void;
  // "Traer una rutina de la comunidad" de Primeros pasos: salta a la pestaña Comunidad.
  onOpenCommunity?: () => void;
  onShowWeekAchievement?: (
    achievements: WeekAchievements,
    routine?: WorkoutRoutine
  ) => void;
  // "Día sin entrenar" → el Calendario abierto en el mes de esa semana, donde
  // el entreno olvidado se apunta en su propia fecha.
  onOpenCalendarAt?: (date: string) => void;
}

// Una tarjeta del cuerpo de una semana: un entreno (`log`), un día que no se
// hizo (sin `log`) o el que toca, aún sin empezar (`upNext`).
interface WeekEntry {
  key: string;
  day: WorkoutDay;
  log?: WorkoutLog;
  upNext?: boolean;
}

// Lo que dice el lector de pantalla del % de una semana, con la misma lógica
// que `TrendDelta` (0 = igual; si no, la dirección que diga `isImproved`).
function weekTrendA11yLabel(percent: number, isImproved: boolean): string {
  const shown = Math.abs(percent).toFixed(1);
  if (Number(shown) === 0) return t('Igual que la anterior');
  const n = localizeDecimals(shown);
  return isImproved ? t('Sube {n} %', { n }) : t('Baja {n} %', { n });
}

// Traduce las semanas a barras: color y etiquetas del progreso semanal. El
// dibujo lo hace <BarChart/> (compartido con la gráfica de Cardio).
function buildProgressChart(points: WeekProgressPoint[]): {
  bars: BarChartPoint[];
  domain: { min: number; max: number };
} {
  // La base (semana 1, o la primera que entrenó el día filtrado) no se
  // muestra: mejora 0 por definición (`progressChartWeeks`).
  //
  // Fuera también lo que no mide progreso: las semanas de DESCARGA (bajan la
  // intensidad a propósito; antes heredaban el % de la carga anterior y
  // dibujaban una meseta azul que no era ningún dato) y las semanas SIN DATO
  // (`isMissing`: con la gráfica filtrada por día, las semanas que no
  // entrenaron ese día pintaban un 0% que se leía como estancamiento).
  //
  // Una semana INCOMPLETA sí se queda: entrenó lo que la serie mide y cada día
  // compara contra su propia base, así que es comparable con el resto.
  const weeks = progressChartWeeks(points);

  const values = weeks.map((point) => point.improvement);
  const minValue = Math.min(...values, 0);
  const maxValue = Math.max(...values, 0);
  const domainPadding =
    minValue === maxValue ? 10 : Math.max((maxValue - minValue) * 0.15, 5);

  const bars = weeks.map((point) => {
    const isCurrentWeek = !!point.isCurrent;
    // Amarillo solo para la semana en curso; azul para una semana anterior
    // (no en curso) que quedó incompleta en días.
    const isPrevIncomplete = !isCurrentWeek && !!point.isIncomplete;
    const color = isCurrentWeek
      ? theme.colors.primaryFill
      : isPrevIncomplete
      ? theme.colors.emoji_blue
      : point.improvement >= 0
      ? theme.colors.success
      : theme.colors.error;

    return {
      key: `week-${point.week}`,
      value: point.improvement,
      label: t('S{n}', { n: point.week }),
      valueLabel: `${point.improvement > 0 ? '+' : ''}${Math.round(
        point.improvement
      )}%`,
      color,
      // La barra en curso es oro de RELLENO vivo; su etiqueta es texto y necesita
      // la tinta legible (ver theme.ts).
      valueColor: isCurrentWeek ? theme.colors.primary : color,
      highlighted: isCurrentWeek,
    };
  });

  return {
    bars,
    // El eje ARRANCA en 0 mientras no haya ninguna semana por debajo de la base:
    // el margen inferior se aplicaba siempre y pintaba marcas negativas ("−10 %")
    // bajo unas barras que solo subían. Si alguna semana empeora sí hay que bajar
    // del cero, y entonces esa parte del eje se dibuja con su margen.
    domain: {
      min: minValue < 0 ? minValue - domainPadding : 0,
      max: Math.max(maxValue + domainPadding, 0),
    },
  };
}

// Contenido desplegable de cada semana. El layout refluye de forma síncrona
// (correcto, sin solapes) y cada día anima su aparición/desaparición con
// `entering`/`exiting` de Reanimated en el propio item (opacidad + transform
// sobre el hueco ya reservado). Animar la altura medía 0 en release y
// LayoutAnimation no refluía bien dentro del ScrollView anidado (las cabeceras
// tapaban los días); por eso solo animamos opacidad/transform, que es fiable.
// El contenedor se mantiene montado siempre (solo se alternan los hijos) para
// que la animación de salida `exiting` se reproduzca con un padre estable.

// Semanas que se muestran de inicio y cuántas añade "Cargar más" (misma
// paginación que Cardio, para no montar todo el histórico en rutinas largas).
const WEEKS_PAGE = 5;
export function HomeScreen({
  onSelectDay,
  onSelectLog,
  onEditLog,
  onOpenDaySelector,
  onOpenRoutineSelector,
  onOpenDisplayedRoutine,
  onCreateRoutine,
  onOpenCommunity,
  onShowWeekAchievement,
  onOpenCalendarAt,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useWorkout();
  // Retos de fuerza de la semana, en la tira bajo la hero: el reto solo
  // funciona si se ve donde se decide entrenar.
  const { challenges, badges } = useAccountLevel();
  // Retos superados (claves permanentes): los del póster de cada semana.
  const wins = useChallengeWins();
  const heroChallenges = challenges.filter((c) => c.category === 'strength');
  const [showChallenges, setShowChallenges] = useState(false);
  // La cabecera (hero + barra) se pinta al instante; el historial de semanas y
  // demás secciones pesadas se difieren un frame para que abrir Inicio sea ágil.
  const ready = useDeferredReady();
  const [showWeeklyProgressChart, setShowWeeklyProgressChart] = useState(false);
  const [chartDayFilter, setChartDayFilter] = useState<string | undefined>(
    undefined
  );
  const [expandedWeekBlocks, setExpandedWeekBlocks] = useState<
    Record<number, boolean>
  >({});
  // Paginación del historial de semanas: se muestran las 5 más recientes y
  // "Cargar más" añade 5 (como Cardio). Se reinicia al cambiar de rutina.
  const [visibleWeekCount, setVisibleWeekCount] = useState(WEEKS_PAGE);
  // Al cambiar a otra pestaña de la barra, Inicio vuelve arriba y se pliega
  // entero: al volver se encuentra como recién abierto (no al abrir un detalle
  // encima, ver useTabFocus).
  const scrollRef = useRef<React.ElementRef<typeof StretchScrollView>>(null);
  useOnTabLeave(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    setShowWeeklyProgressChart(false);
    setExpandedWeekBlocks({});
    setVisibleWeekCount(WEEKS_PAGE);
  });
  const [logToDeleteId, setLogToDeleteId] = useState<string | undefined>(
    undefined
  );
  // Entreno de hoy cuyo ⋯ está abierto (menú anclado: Ver detalle / Eliminar).
  const [logWithOptionsId, setLogWithOptionsId] = useState<string | undefined>(
    undefined
  );
  const [selectedLogDayForOptions, setSelectedLogDayForOptions] = useState<
    WorkoutDay | undefined
  >(undefined);
  // Día de una semana pasada que no se entrenó, cuando se toca su tarjeta, con
  // una fecha de esa semana (su primer entreno): el aviso lleva al Calendario
  // de ese mes para apuntarlo en su fecha.
  const [missingDayInfo, setMissingDayInfo] = useState<
    { day: WorkoutDay; weekDate?: string } | undefined
  >(undefined);
  // Marcar/quitar descarga en una semana pide confirmación (cambia estadísticas).
  const [pendingWeekDeload, setPendingWeekDeload] = useState<{
    block: number;
    isDeload: boolean;
  } | null>(null);
  const { width: windowWidth } = useWindowDimensions();

  // La rutina que se muestra en Inicio es la SELECCIONADA (persistida en el
  // estado; se marca en la vista de Rutinas). Si la seleccionada ya no existe,
  // se cae a la activa. Seleccionar una rutina no la activa (ver item Rutinas).
  const displayedRoutineId = state.routines.some(
    (routine) => routine.id === state.selectedRoutineId
  )
    ? state.selectedRoutineId
    : state.activeRoutineId;
  const displayedRoutine = state.routines.find(
    (routine: WorkoutRoutine) => routine.id === displayedRoutineId
  );

  // Al cambiar de rutina visualizada, resetear el filtro de la gráfica a "Todos"
  // (los IDs de día pertenecen a otra rutina y dejarían de existir).
  useEffect(() => {
    setChartDayFilter(undefined);
    setVisibleWeekCount(WEEKS_PAGE);
  }, [displayedRoutineId]);

  // Detectar si la rutina visualizada es la activa
  const isDisplayedRoutineActive = displayedRoutineId === state.activeRoutineId;

  // Detectar si la rutina visualizada es una vieja (tiene logs)
  const isRoutineOld =
    displayedRoutineId && routineHasWorkouts(displayedRoutineId, state.logs);

  // Usar la rutina visualizada para mostrar datos
  const activeDays = displayedRoutine?.days || [];
  const displayedRoutineLogs = useMemo(
    () =>
      state.logs
        .filter(
          (log: WorkoutLog) =>
            (!displayedRoutineId || log.routineId === displayedRoutineId) &&
            // Solo cardio no aparece en Inicio (Fuerza), solo en Cardio.
            !log.cardioOnly
        )
        .sort((a: WorkoutLog, b: WorkoutLog) => b.createdAt - a.createdAt),
    [displayedRoutineId, state.logs]
  );
  // Log de hoy (si existe) para esta rutina, y si ya está completo. Se calcula
  // aquí (antes de la gráfica y el agrupado por semanas) porque ambos deben
  // ignorar ese log MIENTRAS esté a medias: un día empezado y sin terminar no
  // debe sumar en el % de semana ni en la gráfica hasta que se complete o
  // deje de ser "hoy" (ver `completionLogs`/`completionGroupedByBlock` más abajo).
  // "Hoy" incluye el de anoche a medias si se entrenó pasada la medianoche.
  const todayKey = useToday();
  const todayLog = useCurrentWorkout(displayedRoutineLogs, state.routines);

  // Fracción (0..1) de ejercicios completados del log de hoy; null sin log.
  // Alimenta el estado del día y el anillo que se va llenando en la semana.
  const todayExerciseProgress = useMemo((): number | null => {
    if (!todayLog) return null;
    return dayLogProgress(
      todayLog,
      findDayInRoutines(state.routines, todayLog.dayId)
    );
  }, [todayLog, state.routines]);

  const todayWorkoutStatus: 'none' | 'in-progress' | 'completed' =
    todayExerciseProgress == null
      ? 'none'
      : todayExerciseProgress >= 1
      ? 'completed'
      : 'in-progress';

  // Logs "de completitud": iguales a los reales salvo que excluyen el de hoy
  // mientras esté a medias, para que streak/semana/gráfica no lo cuenten como
  // un día ya entrenado. El log sigue existiendo y se ve en el historial (no
  // se toca `state.logs` ni `displayedRoutineLogs`), solo se ignora en los
  // cálculos de "¿está la semana completa?".
  const completionLogs = useMemo(
    () =>
      todayWorkoutStatus === 'in-progress' && todayLog
        ? displayedRoutineLogs.filter((log) => log.id !== todayLog.id)
        : displayedRoutineLogs,
    [displayedRoutineLogs, todayWorkoutStatus, todayLog]
  );
  const completionStateLogs = useMemo(
    () =>
      todayWorkoutStatus === 'in-progress' && todayLog
        ? state.logs.filter((log) => log.id !== todayLog.id)
        : state.logs,
    [state.logs, todayWorkoutStatus, todayLog]
  );

  // Peso corporal: con él se puntúan las dominadas, los fondos… (lib/progress).
  const bodyWeight = useBodyWeight();

  // Cómputo caro (puntuación de fuerza por entreno): diferido hasta `ready` para
  // no bloquear la primera pintura. Solo alimenta secciones diferidas (tarjeta de
  // progreso, gráfica, logros), no el hero.
  const weeklyProgress = useMemo(
    () =>
      ready
        ? buildWeekProgress(
            completionStateLogs,
            displayedRoutineId,
            activeDays,
            undefined,
            bodyWeight
          )
        : [],
    [ready, activeDays, completionStateLogs, displayedRoutineId, bodyWeight]
  );
  const chartWidth = getChartWidth(windowWidth);
  const hasNoRoutines = activeDays.length === 0;
  // El día que toca en la semana en curso (el primero que aún no se ha
  // entrenado). La hero lo NOMBRA y lleva directa a él, en vez de mandar
  // siempre a "Elige la sesión" para responder algo que la app ya sabe. Misma
  // fuente que esa pantalla, que lo marca en su lista.
  const { nextDay: suggestedDay } = useMemo(
    () => currentWeekDayState(displayedRoutine, state.logs, todayKey),
    [displayedRoutine, state.logs, todayKey]
  );
  const { topBarHeight, onTopBarLayout } = useGlassTopBarHeight(insets.top);
  const { scrollBottomPadding: homeScrollBottomPadding } =
    getFloatingPrimaryNavMetrics(insets.bottom);

  const handleStartPress = () => {
    if (hasNoRoutines) {
      onCreateRoutine?.();
      return;
    }

    // Semana completada hoy: abrir la imagen de logros en lugar de iniciar entreno.
    if (isCurrentWeekCompletedToday) {
      handleShowWeekAchievement();
      return;
    }

    // Entrenamiento del día completado: abrir el registro de hoy para revisarlo
    // o editarlo (antes el toque no hacía nada y la tarjeta parecía rota).
    if (todayWorkoutStatus === 'completed') {
      if (todayLog) {
        const todayDay = getDay(todayLog.dayId);
        if (todayDay) onEditLog?.(todayLog, todayDay);
      }
      return;
    }

    // Rutina cerrada (vieja y no activa): pulsar la hero lleva a Rutinas para
    // cambiar de rutina, en vez de iniciar un entrenamiento.
    if (isRoutineOld && !isDisplayedRoutineActive) {
      onOpenRoutineSelector?.();
      return;
    }

    // Entrenamiento iniciado pero con ejercicios pendientes: abrir directamente
    if (todayWorkoutStatus === 'in-progress' && todayLog) {
      const todayDay = getDay(todayLog.dayId);
      if (todayDay) {
        onSelectDay(todayDay);
        return;
      }
    }

    // Directo al día que toca (el primero que falta esta semana): es lo que la
    // hero anuncia en su subtítulo, así que pulsarla hace exactamente eso. El
    // caso común baja de tres pantallas a dos; entrenar OTRO día sigue a un
    // toque, en "Elegir otro día" justo debajo.
    const dayToStart = suggestedDay ?? activeDays[0];
    if (dayToStart) {
      onSelectDay(dayToStart);
      return;
    }

    onOpenDaySelector?.();
  };

  const getDay = (dayId: string): WorkoutDay | undefined =>
    findDayInRoutines(state.routines, dayId);

  /**
   * Las tarjetas del cuerpo de una semana: sus entrenos y, si la semana ya está
   * cerrada sin completarse (`skipMissing` false), también los días de la
   * rutina que no se hicieron. La lista va del más reciente al más antiguo
   * (`weekLogs` llega así), así que cada hueco se cuela antes del primer día
   * con un número MENOR que el suyo (y al final si no hay ninguno): queda
   * donde le tocaba sin reordenar lo que sí se hizo. Antes se buscaba uno
   * mayor, como si la lista fuera ascendente, y los huecos de los últimos
   * días de la rutina caían siempre al fondo, debajo del primero.
   */
  const buildWeekEntries = (
    weekLogs: WorkoutLog[],
    skipMissing: boolean,
    upNextDay?: WorkoutDay
  ): WeekEntry[] => {
    const entries: WeekEntry[] = weekLogs.flatMap((log) => {
      const day = getDay(log.dayId);
      return day ? [{ key: log.id, day, log }] : [];
    });
    // Mismo hueco que le tocaría por número de día (orden descendente).
    const insertByDayNumber = (entry: WeekEntry) => {
      const at = entries.findIndex(
        (e) => (e.day.dayNumber ?? 0) < (entry.day.dayNumber ?? 0)
      );
      if (at < 0) entries.push(entry);
      else entries.splice(at, 0, entry);
    };
    if (!skipMissing) {
      activeDays
        .filter((day) => !weekLogs.some((log) => log.dayId === day.id))
        .forEach((day) => insertByDayNumber({ key: `missing-${day.id}`, day }));
    }
    // Semana en curso: el día que toca, aún sin empezar, para arrancarlo desde
    // aquí sin volver a la hero. Va el PRIMERO, encima de los días hechos: es
    // la acción de la semana, no un día más en su hueco.
    if (upNextDay && !weekLogs.some((log) => log.dayId === upNextDay.id)) {
      entries.unshift({
        key: `next-${upNextDay.id}`,
        day: upNextDay,
        upNext: true,
      });
    }
    return entries;
  };

  const getPreviousFilledLogForSameDay = (currentLog: WorkoutLog) => {
    const currentTs = getLogTimestamp(currentLog);
    return (
      displayedRoutineLogs
        .filter(
          (log: WorkoutLog) =>
            log.dayId === currentLog.dayId && log.id !== currentLog.id
        )
        // La comparación salta las descargas: si la sesión anterior del mismo día
        // cae en una semana de deload no sirve de referencia (pesos rebajados a
        // propósito), así que se busca la anterior de carga.
        .filter((log: WorkoutLog) => !log.isDeload)
        .filter((log: WorkoutLog) => getLogTimestamp(log) < currentTs)
        .sort(
          (a: WorkoutLog, b: WorkoutLog) =>
            getLogTimestamp(b) - getLogTimestamp(a)
        )[0] || null
    );
  };

  // Mejora de una sesión respecto a la anterior del mismo día (independiente de
  // la semana). Se agregan los ejercicios que tienen las DOS y se saca UN solo
  // porcentaje (mismo criterio que Detail y la gráfica). Los ejercicios que hoy
  // no se hicieron quedan fuera, no cuentan como cero.
  const getLogImprovement = (currentLog: WorkoutLog) =>
    buildWorkoutImprovement(
      currentLog,
      getPreviousFilledLogForSameDay(currentLog),
      bodyWeight
    );

  const { groupedByBlock, blocks, currentWeekBlock } = useMemo(() => {
    const groupedByBlock = groupLogsIntoWeekBlocks(displayedRoutineLogs);
    // De la semana más reciente a la más antigua: así se listan en Inicio.
    const blocks = orderedBlockNumbers(groupedByBlock).reverse();
    return { groupedByBlock, blocks, currentWeekBlock: blocks[0] };
  }, [displayedRoutineLogs]);

  // Mismo agrupado, pero sobre `completionLogs` (sin el día de hoy si está a
  // medias): se usa para todo lo que decide si un día/semana cuenta como
  // "entrenado" (racha, semana completada, gráfica), NUNCA para lo que se
  // pinta en el historial (eso sigue usando `groupedByBlock`, que sí incluye
  // el log de hoy para poder seguir editándolo). El log de hoy solo puede
  // afectar al ÚLTIMO bloque (es el más reciente por fecha), así que los
  // números de bloque coinciden con `groupedByBlock` para todo lo anterior.
  const completionGroupedByBlock = useMemo(
    () => groupLogsIntoWeekBlocks(completionLogs),
    [completionLogs]
  );

  // Mejora de cada semana frente a su histórico, calculada UNA vez por cambio
  // de logs. Antes iba inline en el render de cada tarjeta de semana, así que
  // cualquier repintado de Inicio (abrir un modal, cambiar de tarjeta la hero)
  // recorría el historial entero por bloque.
  const weekImprovementByBlock = useMemo(() => {
    const result: Record<number, ImprovementResult | null> = {};
    Object.keys(groupedByBlock).forEach((key) => {
      const block = Number(key);
      // Semana de descarga: al margen de las estadísticas. Cada día se compara
      // contra su sesión anterior (saltando descargas), no contra el mismo
      // hueco de la semana previa: si esa semana no tuvo ese día, se retrocede
      // hasta la última en que se hizo. Por eso se pasa TODO el histórico.
      result[block] = isDeloadBlock(groupedByBlock[block] || [])
        ? null
        : getWeekImprovement(
            completionGroupedByBlock[block] || [],
            logsBeforeBlock(completionGroupedByBlock, block),
            activeDays,
            bodyWeight
          );
    });
    return result;
  }, [groupedByBlock, completionGroupedByBlock, activeDays, bodyWeight]);

  // Semana en curso completada: todos los días de la rutina activa entrenados en
  // el bloque más reciente. Es la condición que convierte la tarjeta principal en
  // "¡Semana completada!" y habilita la imagen de logros. Usa el bloque de
  // completitud: un día de hoy a medias no puede "cerrar" la semana.
  const currentWeekLogsBlock = groupedByBlock[currentWeekBlock] || [];
  const isCurrentWeekCompleted =
    isDisplayedRoutineActive &&
    isWeekCompleted(
      completionGroupedByBlock[currentWeekBlock] || [],
      activeDays
    );

  // El botón/tarjeta "¡Semana completada!" solo está disponible el mismo día en que
  // se completó la semana (hay algún log del bloque con fecha de hoy). Al día
  // siguiente la tarjeta vuelve a "Empezar entrenamiento" para iniciar la siguiente.
  const isCurrentWeekCompletedToday = useMemo(() => {
    if (!isCurrentWeekCompleted) return false;
    return currentWeekLogsBlock.some((log) => logDateKey(log) === todayKey);
  }, [isCurrentWeekCompleted, currentWeekLogsBlock, todayKey]);

  // Logros de una semana concreta. Reconstruye racha y serie de progreso tal
  // como estaban al cerrar esa semana, así que sirve igual para la semana en
  // curso recién completada que para una pasada.
  const buildAchievementsForBlock = (
    block: number
  ): WeekAchievements | null => {
    const weekLogs = groupedByBlock[block];
    if (!weekLogs || weekLogs.length === 0) return null;

    const streakForBlock = computeStreak(groupedByBlock, activeDays, block);

    const achievements = computeWeekAchievements({
      weekLogs,
      previousWeekLogs: groupedByBlock[block - 1] || [],
      weekNumber: block,
      streakDays: streakForBlock.days,
      streakIsPerfect: streakForBlock.isPerfect,
      historyLogs: logsBeforeBlock(groupedByBlock, block),
      totalWorkouts: workoutsUpToBlock(groupedByBlock, block),
      progressSeries: weeklyProgress
        .filter((point) => point.week <= block)
        .map((point) => ({ week: point.week, improvement: point.improvement })),
      bodyWeight,
    });
    // Retos, logros y nivel de esa semana (lib/weekExtras).
    return displayedRoutine
      ? {
          ...achievements,
          extras: computeWeekExtras({
            routineId: displayedRoutine.id,
            block,
            weekLogs,
            logs: state.logs,
            wins,
            badges,
          }),
        }
      : achievements;
  };

  const handleShowWeekAchievementForBlock = (block: number) => {
    const achievements = buildAchievementsForBlock(block);
    if (achievements) {
      onShowWeekAchievement?.(achievements, displayedRoutine ?? undefined);
    }
  };

  const handleShowWeekAchievement = () => {
    if (isCurrentWeekCompleted) {
      handleShowWeekAchievementForBlock(currentWeekBlock);
    }
  };

  // El gráfico muestra todas las semanas entrenadas tal cual: la última semana en
  // curso (incompleta) se muestra resaltada como "actual" desde buildWeekProgress,
  // y no se añaden semanas fantasma. No hay nada que recortar aquí.
  // Progreso del día filtrado (una pasada, solo con filtro).
  const selectedDayProgress = useMemo(
    () =>
      chartDayFilter
        ? buildWeekProgress(
            completionStateLogs,
            displayedRoutineId,
            activeDays,
            chartDayFilter,
            bodyWeight
          )
        : null,
    [
      chartDayFilter,
      completionStateLogs,
      displayedRoutineId,
      activeDays,
      bodyWeight,
    ]
  );
  // El filtro solo vale mientras su día tenga barras. Si las pierde (se borra
  // o se mueve su único entreno posterior a la base, o el día sale de la
  // rutina) cae solo a "Semana completa": si no, la gráfica se quedaba sin
  // barras, la tarjeta se plegaba con el filtro dentro y no había vuelta.
  const effectiveDayFilter =
    selectedDayProgress && progressChartWeeks(selectedDayProgress).length > 0
      ? chartDayFilter
      : undefined;
  const filteredWeeklyProgress =
    effectiveDayFilter && selectedDayProgress
      ? selectedDayProgress
      : weeklyProgress;

  // Opciones del filtro de la gráfica: la semana completa (por defecto) o cada
  // día de la rutina. Los días se identifican por su silueta (el nombre real,
  // "Pecho y tríceps", no cabe en el chip): el texto solo sale en el activo.
  // Solo los días con alguna barra que dibujar (una semana posterior a su base
  // que lo entrenara). Un día que aún no tiene con qué compararse —p. ej. no se
  // hizo la semana 1 y se entrena por primera vez en la 2— dejaba la gráfica
  // sin barras: la tarjeta se plegaba con el filtro dentro y no había vuelta.
  // Mirarlo cuesta una pasada por el historial por día, así que solo se hace
  // con la gráfica abierta (el filtro solo se ve ahí); el día elegido reutiliza
  // la suya.
  // El filtro y la gráfica guardan textos y colores ya resueltos: se rehacen al
  // cambiar idioma o tema.
  const languageVersion = useLanguageVersion();
  const themeVersion = useThemeVersion();
  const dayFilterOptions: SegmentedOption<string | undefined>[] = useMemo(
    () => [
      { id: undefined, label: t('Semana completa'), icon: 'calendar-week' },
      ...(showWeeklyProgressChart ? activeDays : [])
        .map((day: WorkoutDay, index: number) => ({ day, index }))
        .filter(
          ({ day }) =>
            progressChartWeeks(
              day.id === chartDayFilter && selectedDayProgress
                ? selectedDayProgress
                : buildWeekProgress(
                    completionStateLogs,
                    displayedRoutineId,
                    activeDays,
                    day.id,
                    bodyWeight
                  )
            ).length > 0
        )
        .map(({ day, index }) => ({
          id: day.id as string | undefined,
          label: getDisplayDayName(day.name) || `${t('Día')} ${index + 1}`,
          gymIcon: resolveDayIcon(day.emoji, day.name),
        })),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      showWeeklyProgressChart,
      activeDays,
      chartDayFilter,
      selectedDayProgress,
      completionStateLogs,
      displayedRoutineId,
      bodyWeight,
      languageVersion,
    ]
  );

  const progressChart = useMemo(
    () => buildProgressChart(filteredWeeklyProgress),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filteredWeeklyProgress, themeVersion, languageVersion]
  );

  // ¿Se puede desplegar la gráfica de progreso? Primera semana de la rutina:
  // no hay previa con la que comparar. Y puede haber varias semanas y aun así
  // ninguna barra: si todas las posteriores a la base son de descarga o no
  // entrenaron el día filtrado, no hay nada que dibujar.
  const canOpenProgressChart =
    filteredWeeklyProgress.length > 1 && progressChart.bars.length > 0;

  // La última semana CON dato. Con la gráfica filtrada por día, la semana en
  // curso puede no haber entrenado aún ese día (`isMissing`, mejora 0): tomarla
  // pintaba "= 0.0%" como si se hubiera estancado. Se usa la última en que sí
  // se entrenó; sin ninguna, la última semana (y entonces sí, 0%).
  const latestPoint =
    [...filteredWeeklyProgress].reverse().find((point) => !point.isMissing) ??
    filteredWeeklyProgress[filteredWeeklyProgress.length - 1];
  // Si la última semana es de descarga, el indicador colapsado hereda el % de la
  // última semana de carga (no baja a 0) y se pinta en azul.
  const latestIsDeload = !!latestPoint?.isDeload;
  const lastLoadImprovement = (() => {
    for (let i = filteredWeeklyProgress.length - 1; i >= 0; i--) {
      const point = filteredWeeklyProgress[i];
      if (!point.isDeload && !point.isMissing) return point.improvement;
    }
    return 0;
  })();

  // Estado visual de la tarjeta principal según la situación de la rutina/día.
  const getHeroState = (): {
    variant: HeroVariant;
    icon: string;
    title: string;
    titleIcon?: string;
    subtitle?: string;
    // Flecha arriba junto al subtítulo, solo cuando hay mejora que mostrar
    // (completado, mejora). El glifo "↑" dentro del texto se veía mal con la
    // tipografía display (Anton no tiene un buen trazo para él): un icono
    // aparte, como el resto de flechas de la app (`TrendDelta`).
    subtitleIcon?: string;
    // El subtítulo NOMBRA el día que toca, así que puede llevar a cambiarlo.
    // Solo en ese estado: los otros subtítulos de la hero dicen otra cosa
    // ("Pulsa para compartir resultados", "Pulsa para cambiar la rutina") y
    // hacerlos abrir el selector de día contradiría su propio texto.
    subtitleIsDay?: boolean;
  } => {
    if (hasNoRoutines) {
      return {
        variant: 'add',
        icon: 'plus-thick',
        title: t('Añade una rutina'),
      };
    }
    if (isRoutineOld && !isDisplayedRoutineActive) {
      return {
        variant: 'closed',
        icon: 'lock-outline',
        title: t('Rutina cerrada'),
        subtitle: t('Pulsa para cambiar la rutina'),
      };
    }
    if (isCurrentWeekCompletedToday) {
      return {
        variant: 'week-completed',
        icon: 'trophy-variant',
        title: t('¡Semana completada!'),
        subtitle: t('Pulsa para compartir resultados'),
      };
    }
    if (todayWorkoutStatus === 'in-progress') {
      // El día que se está entrenando, igual que cuando aún no se ha empezado:
      // es lo que la hero abre al tocarla. Sin "Cambiar": ya hay datos metidos
      // en este día, así que cambiarlo no es una opción (se elige otro desde
      // "Elige la sesión", no desde aquí).
      const inProgressDay = todayLog ? getDay(todayLog.dayId) : undefined;
      return {
        variant: 'start',
        icon: 'weight-lifter',
        title: t('Continúa tu entrenamiento'),
        subtitle: inProgressDay
          ? `${t('Día')} ${inProgressDay.dayNumber} · ${getDisplayDayName(
              inProgressDay.name
            )}`
          : undefined,
      };
    }
    if (todayWorkoutStatus === 'completed') {
      // El resultado de hoy: el % frente a la vez anterior (el mismo dato que
      // su tarjeta del historial), o "Sin mejora" si no se ha mejorado. La
      // primera vez con este día no hay con qué comparar: "Sin mejora" ahí
      // castigaba un entreno que solo marca la referencia. En descarga no se
      // compara. Es la recompensa del momento y dice qué hay detrás del toque
      // (abre el registro de hoy).
      const isDeload = !!todayLog?.isDeload;
      const isFirstTime =
        !!todayLog && !isDeload && !getPreviousFilledLogForSameDay(todayLog);
      const improvement =
        todayLog && !isDeload && !isFirstTime
          ? getLogImprovement(todayLog)
          : null;
      // Lo que se leería "0,0 %" no es mejora.
      const percentText = (improvement?.percent ?? 0).toFixed(1);
      const improved = !!improvement?.isImproved && Number(percentText) > 0;
      return {
        variant: 'completed',
        icon: 'check-bold',
        title: t('Entrenamiento completado'),
        subtitle: improved
          ? t('{n} % de mejora', {
              n: localizeDecimals(percentText),
            })
          : isDeload
          ? t('Semana de descarga')
          : isFirstTime
          ? t('Tu punto de partida')
          : t('Sin mejora'),
        subtitleIcon: improved ? 'arrow-up-bold' : undefined,
      };
    }
    return {
      variant: 'start',
      icon: 'weight-lifter',
      title: t('Empezar entrenamiento'),
      // Qué día toca. Antes la hero no lo decía y mandaba a "Elige la sesión" a
      // responderlo de memoria; ahora lo nombra y lleva directa a él.
      subtitle: suggestedDay
        ? `${t('Día')} ${suggestedDay.dayNumber} · ${getDisplayDayName(
            suggestedDay.name
          )}`
        : undefined,
      subtitleIsDay: !!suggestedDay,
    };
  };
  const hero = getHeroState();
  // Elegir otro día cuelga del subtítulo de la hero, y solo cuando ese
  // subtítulo es el nombre del día que toca.
  const canPickAnotherDay = !!hero.subtitleIsDay && !!onOpenDaySelector;

  // Racha de semanas completas (la semana en curso no la rompe) y días
  // entrenados en ella. Ocupa en la tarjeta de progreso el sitio de las cifras
  // de volumen (kg levantados), que se quitaron.
  const streak = useMemo(
    () => computeStreak(completionGroupedByBlock, activeDays),
    [completionGroupedByBlock, activeDays]
  );
  const getExecutionDateLabel = (log: WorkoutLog): string =>
    weekdayDayMonth(logDateKey(log));

  // Una sola forma de responder "¿es de hoy?" en toda la pantalla: la clave
  // de día del log contra la de hoy (ambas locales, `logDateKey`/`useToday`).
  // Antes los logs sin `date` se comparaban por su fecha FORMATEADA, así que
  // convivían dos criterios y de madrugada podían no coincidir: la tarjeta se
  // marcaba como de hoy (con su ⋯ y su borde dorado) mientras la hero ya lo
  // contaba como de ayer. Y es la marca que decide si tocarla EDITA el entreno.
  // El de anoche que sigue en curso (`useCurrentWorkout`) también cuenta.
  const isLogFromToday = (log: WorkoutLog): boolean =>
    logDateKey(log) === todayKey || log.id === todayLog?.id;

  // El ⋯ de la tarjeta del entreno de HOY abre un menú anclado (los días
  // pasados van directos al Detalle). Solo lleva lo que el toque en la tarjeta
  // no da: ver su Detalle y eliminarlo. Antes era un popup centrado "¿Qué deseas
  // hacer?" con "Continuar" (lo mismo que tocar la tarjeta), "Eliminar" y
  // "Volver". Solo hay una tarjeta de hoy, así que basta un ref.
  const todayOptionsRef = React.useRef<View>(null);

  // Marca/desmarca una semana como descarga (deload). La marca vive en cada log
  // del bloque (semanas derivadas, no guardadas): al margen de las estadísticas.
  const toggleWeekDeload = (block: number) => {
    const weekLogs = groupedByBlock[block] || [];
    if (weekLogs.length === 0) return;
    const nextIsDeload = !isDeloadBlock(weekLogs);
    const stamp = Date.now();
    weekLogs.forEach((log) => {
      dispatch({
        type: 'UPDATE_WORKOUT_LOG',
        payload: {
          ...log,
          isDeload: nextIsDeload || undefined,
          updatedAt: stamp,
        },
      });
    });
  };

  const logToDelete = state.logs.find(
    (l: WorkoutLog) => l.id === logToDeleteId
  );

  const closeDeleteLogModal = () => setLogToDeleteId(undefined);

  const closeLogOptions = () => {
    setLogWithOptionsId(undefined);
    setSelectedLogDayForOptions(undefined);
  };

  // Borrar un entreno borra el entreno, y nada más: su cardio es otra sesión
  // (y los registros viejos que lo llevaban dentro se separaron al arrancar,
  // ver splitMixedCardioLogs), así que ya no hay nada que negociar.
  const handleDeleteLog = () => {
    if (!logToDelete) return;
    dispatch({ type: 'DELETE_WORKOUT_LOG', payload: logToDelete.id });
    closeDeleteLogModal();
  };

  return (
    <View style={styles.container}>
      <StatusBar
        style={theme.statusBarStyle}
        translucent
        backgroundColor="transparent"
      />

      <StretchScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[
          styles.homeScrollContent,
          {
            paddingTop: topBarHeight + GLASS_TOP_BAR_CONTENT_GAP,
            paddingBottom: homeScrollBottomPadding,
          },
        ]}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
      >
        {hasNoRoutines ? (
          // Sin rutinas: un único estado (añadir rutina), sin carrusel, y
          // debajo "Primeros pasos": es la única pantalla que ve todo usuario
          // nuevo, y la hero sola no decía qué hace la app ni que la rutina se
          // puede traer de la Comunidad. Desaparece con la primera rutina.
          <>
            <HeroCard
              variant={hero.variant}
              icon={hero.icon}
              title={hero.title}
              titleIcon={hero.titleIcon}
              subtitle={hero.subtitle}
              subtitleIcon={hero.subtitleIcon}
              onPress={handleStartPress}
            />
            <View style={styles.firstStepsCard}>
              <GradientFill accent={theme.colors.accentLine} />
              <Text style={styles.firstStepsTitle}>{t('Primeros pasos')}</Text>
              {[
                {
                  icon: 'playlist-plus' as const,
                  text: t('Crea una rutina o trae una de la comunidad'),
                },
                {
                  icon: 'weight-lifter' as const,
                  text: t('Registra tu primer día, serie a serie'),
                },
                {
                  icon: 'chart-line' as const,
                  text: t('Mira cómo progresas semana a semana'),
                },
              ].map((step, index) => (
                <View key={step.icon} style={styles.firstStepRow}>
                  <View style={styles.firstStepNumber}>
                    <Text style={styles.firstStepNumberText}>{index + 1}</Text>
                  </View>
                  <MaterialCommunityIcons
                    name={step.icon}
                    size={18}
                    color={theme.colors.primary}
                  />
                  <Text style={styles.firstStepText}>{step.text}</Text>
                </View>
              ))}
              {/* Crear ya lo hace la hero de arriba: aquí solo el camino
                  alternativo. Dos botones dorados con la misma acción hacían
                  dudar de si eran cosas distintas. */}
              {!!onOpenCommunity && (
                <View style={styles.firstStepsActions}>
                  <Button
                    title={t('Traer una rutina de la comunidad')}
                    onPress={onOpenCommunity}
                    variant="secondary"
                    size="medium"
                    style={styles.firstStepsButton}
                  />
                </View>
              )}
            </View>
          </>
        ) : (
          // Una sola hero (lo que toca hoy) y, debajo, la tira con la racha y
          // los retos de la semana, siempre a la vista. Antes era un carrusel de
          // dos tarjetas doradas que, mientras hoy no se había entrenado, se
          // quedaba en la de empezar: los retos no se veían justo al decidir
          // entrenar. Las cifras de volumen viven en la tarjeta de progreso.
          <>
            <HeroCard
              variant={hero.variant}
              icon={hero.icon}
              title={hero.title}
              titleIcon={hero.titleIcon}
              subtitle={hero.subtitle}
              subtitleIcon={hero.subtitleIcon}
              onPress={handleStartPress}
              // El subtítulo nombra el día que toca (tocar la tarjeta entra en
              // él); su botón "Cambiar" abre "Elige la sesión" para coger otro.
              onSubtitlePress={
                canPickAnotherDay ? onOpenDaySelector : undefined
              }
              subtitleAccessibilityLabel={t('Elegir otro día')}
            />
            <ChallengesStrip
              challenges={heroChallenges}
              onPress={() => setShowChallenges(true)}
            />
          </>
        )}

        {ready &&
          filteredWeeklyProgress.length > 0 &&
          (() => {
            // Primera semana de la rutina: no hay semana previa con la que
            // comparar, así que la tarjeta no se despliega (no hay gráfico útil)
            // y no mide nada: el ánimo es su título y a la derecha se dice
            // cuándo empieza a medir, en una columna de ancho fijo para que no
            // le quite sitio al título ni crezca la tarjeta.
            const isFirstWeek = filteredWeeklyProgress.length <= 1;
            // El borde de la tarjeta de la gráfica es siempre el acento
            // estructural. El verde/rojo solo aparece en el dato de
            // subida/bajada de dentro.
            const progressAccent = theme.colors.accentLine;
            const totalImprovement = latestPoint
              ? latestIsDeload
                ? lastLoadImprovement
                : latestPoint.improvement
              : null;
            const showStreak = isDisplayedRoutineActive && streak.weeks >= 2;
            const detailLabel = [
              isFirstWeek
                ? t('La próxima semana verás tu progreso')
                : totalImprovement != null
                ? `${
                    totalImprovement === 0
                      ? '0 %'
                      : weekTrendA11yLabel(
                          totalImprovement,
                          totalImprovement > 0
                        )
                  } ${t('desde la semana 1')}`
                : null,
              showStreak ? `${streak.weeks} ${t('semanas seguidas')}` : null,
              showStreak ? t('{n} días entrenados', { n: streak.days }) : null,
            ]
              .filter(Boolean)
              .join(', ');
            return (
              /* Qué MIDE la gráfica, no el nombre de la rutina: ese ya lo dice
                 el subtítulo de la barra superior dos dedos más arriba. Se
                 titula como su gemela de Cardio ("kcal / mes"). */
              <ChartCard
                style={styles.progressCard}
                accent={progressAccent}
                icon={isFirstWeek ? 'flag-variant-outline' : 'chart-bar'}
                title={
                  isFirstWeek
                    ? t('¡Ánimo con la rutina!')
                    : t('Progreso / semana')
                }
                expandable={canOpenProgressChart}
                expanded={showWeeklyProgressChart}
                onToggle={() => {
                  animateLayout();
                  setShowWeeklyProgressChart((prev: boolean) => !prev);
                }}
                detailLabel={detailLabel}
                right={
                  isFirstWeek ? (
                    <Text style={styles.progressFirstWeek} numberOfLines={2}>
                      {t('La próxima semana verás tu progreso')}
                    </Text>
                  ) : totalImprovement != null ? (
                    // Este % es ACUMULADO: lo subido desde la primera semana de
                    // la rutina (cada día contra su primera sesión), no contra la
                    // semana anterior como el de las cabeceras del historial. Se
                    // dice debajo para que las dos cifras no parezcan la misma.
                    <ChartCardStat
                      trend={{
                        value: totalImprovement,
                        color: latestIsDeload
                          ? theme.colors.emoji_blue
                          : undefined,
                      }}
                      caption={t('desde la semana 1')}
                    />
                  ) : // Sin punto que mostrar no se inventa un dato: antes caía a
                  // un "0%" verde en texto plano —una TERCERA forma de pintar
                  // la mejora— que además decía "no has progresado" donde en
                  // realidad no había nada que comparar.
                  null
                }
                summary={
                  /* La racha de semanas completas (antes un chip suelto sobre
                     la tarjeta). Sustituye a las cifras de kg levantados. Solo
                     con la rutina activa (una cerrada ya no suma racha) y con
                     al menos 2 semanas seguidas: con 0 o 1 no hay racha que
                     contar todavía. */
                  showStreak ? (
                    <StatsStrip
                      icon="fire"
                      iconColor={theme.colors.emoji_orange}
                      value={String(streak.weeks)}
                      unit={t('semanas seguidas')}
                      meta={t('{n} días entrenados', { n: streak.days })}
                    />
                  ) : null
                }
              >
                <BarChart
                  points={progressChart.bars}
                  domain={progressChart.domain}
                  width={chartWidth}
                  formatYTick={(value) => `${fmtNum(value)}%`}
                  signed
                />
                <SegmentedFilter
                  style={{
                    width: chartWidth,
                    marginTop: SEGMENTED_FILTER_CHART_GAP,
                  }}
                  options={dayFilterOptions}
                  labelMode="below"
                  value={effectiveDayFilter}
                  onChange={(id) => {
                    animateLayout();
                    setChartDayFilter(id);
                  }}
                />
              </ChartCard>
            );
          })()}

        {ready && displayedRoutineLogs.length > 0 && (
          // Sin ScrollView anidado: recortaba las sombras de las tarjetas de
          // semana (bordes duros) e interfería con el colapsable. Las semanas
          // scrollean con la vista principal, como en Cardio.
          <View style={styles.weeksSection}>
            {/* Qué miden los % del historial (cabecera de cada semana y de cada
                día): contra la vez anterior. Una línea para toda la lista en vez de
                repetirlo en cada cabecera; el acumulado de la tarjeta de arriba
                lleva su propio rótulo. */}
            <SectionLegend
              title={t('Historial')}
              hint={t('% frente a la vez anterior')}
            />
            <View>
              {blocks.slice(0, visibleWeekCount).map((block: number) => {
                const weekLogs = groupedByBlock[block].slice().reverse();
                const weekCompleted = isWeekCompleted(
                  completionGroupedByBlock[block] || [],
                  activeDays
                );
                // TODAS las semanas arrancan colapsadas, también la que está en
                // curso: el historial se abre para consultar algo concreto, y la
                // semana desplegada de entrada empujaba el resto de la lista
                // fuera de la pantalla. Se despliega con un toque.
                const isExpanded = expandedWeekBlocks[block] ?? false;
                // Semana de descarga: al margen de las estadísticas. En la
                // cabecera, donde va el %, aparece "Descarga" en azul.
                const isDeloadWeek = isDeloadBlock(groupedByBlock[block] || []);
                const weekImprovement = weekImprovementByBlock[block] ?? null;
                const isCurrentWeek =
                  isDisplayedRoutineActive && block === currentWeekBlock;
                // Tarjeta: acento estructural salvo la semana en curso
                // (amarilla). El verde/rojo solo se usa en el dato de
                // subida/bajada.
                const weekAccent = isCurrentWeek
                  ? theme.colors.primaryLine
                  : theme.colors.accentLine;
                // Los hitos solo tienen sentido en una semana ya cerrada: una
                // pasada, o la actual si ya tiene todos sus días. Y una semana
                // cerrada ya no se marca como descarga: los dos botones se
                // turnan. Además hace falta al menos la mitad de los días
                // entrenados: con menos no hay semana que celebrar.
                const weekClosed = !isCurrentWeek || weekCompleted;
                const canShowWeekAchievement =
                  weekClosed &&
                  !!onShowWeekAchievement &&
                  hasEnoughDaysForAchievements(
                    completionGroupedByBlock[block] || [],
                    activeDays
                  );
                const canToggleDeload = isCurrentWeek && !weekCompleted;
                // ¿El entreno de hoy, a medias, es de esta semana?
                const todayInProgress =
                  isCurrentWeek &&
                  todayWorkoutStatus === 'in-progress' &&
                  !!todayLog &&
                  weekLogs.find((l: WorkoutLog) => l.dayId === todayLog.dayId)
                    ?.id === todayLog.id;

                return (
                  // Sin `Animated.View layout`: un padre con animación de layout
                  // (transform) rompía la sombra de elevación de las tarjetas
                  // hijas en Android (aparecía cortada/sin redondear). El colapso
                  // lo anima <Collapsible/> por su propia altura.
                  <View key={block} style={styles.weekBlock}>
                    <Pressable
                      style={[
                        styles.weekHeaderButton,
                        { borderColor: weekAccent },
                      ]}
                      onPress={() => {
                        // Sin LayoutAnimation: dentro del ScrollView anidado no
                        // refluía bien y las cabeceras tapaban los días. Render
                        // condicional directo → reflujo síncrono correcto.
                        setExpandedWeekBlocks(
                          (prev: Record<number, boolean>) => ({
                            ...prev,
                            [block]: !isExpanded,
                          })
                        );
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ expanded: isExpanded }}
                      // Explícita: sin ella Android la compone con lo de
                      // dentro, glifos de los iconos incluidos ("Semana 8, ,
                      // 1,8%, ") y sin la fila de días.
                      accessibilityLabel={[
                        `${t('Semana')} ${block}`,
                        isDeloadWeek
                          ? t('Descarga')
                          : weekImprovement
                          ? weekTrendA11yLabel(
                              weekImprovement.percent,
                              weekImprovement.isImproved
                            )
                          : null,
                        isCurrentWeek && activeDays.length > 0
                          ? t('{n} de {total} días', {
                              n: weekLogs.length,
                              total: activeDays.length,
                            }) +
                            (todayInProgress
                              ? `, ${t('el de hoy a medias')}`
                              : '')
                          : weekCompleted
                          ? t('Semana completa: {n} días', {
                              n: weekLogs.length,
                            })
                          : t('Semana incompleta: {n} de {total} días', {
                              n: weekLogs.length,
                              total: activeDays.length,
                            }),
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    >
                      <GradientFill accent={weekAccent} />

                      <View style={styles.weekTitleRow}>
                        <Text
                          style={[
                            styles.weekTitle,
                            { color: theme.colors.white },
                          ]}
                          // Comparte fila con el % y los días de la semana: con
                          // la letra del sistema grande se montaban.
                          maxFontSizeMultiplier={1.15}
                        >
                          {t('Semana')} {block}
                        </Text>
                        {isDeloadWeek && (
                          <Text style={styles.deloadLabel}>
                            {t('Descarga')}
                          </Text>
                        )}
                        {!isDeloadWeek && !!weekImprovement && (
                          <TrendDelta
                            value={weekImprovement.percent}
                            improved={weekImprovement.isImproved}
                          />
                        )}
                      </View>
                      <View style={styles.weekMetaRow}>
                        {/* La cabecera colapsada muestra solo lo esencial (días +
                            chevron). Descarga y "ver hitos" bajan al cuerpo
                            desplegado (weekActionsRow), donde caben como botones
                            etiquetados en vez de iconos sueltos junto al chevron. */}
                        {/* Semana en curso: los días de la rutina dibujados, no
                            "2 de 4 días". Encendido en verde lo hecho, con aro
                            dorado el que toca y apagado lo que falta: responde
                            "¿qué me queda?" sin abrir nada. La misma fila que
                            la cabecera de Elige la sesión. Con más de seis
                            días no caben junto al título y vuelve el texto. */}
                        {isCurrentWeek &&
                        activeDays.length > 0 &&
                        activeDays.length <= 6 ? (
                          <WeekDaysRow
                            style={styles.weekDaysRow}
                            days={activeDays}
                            doneDayIds={
                              new Set(weekLogs.map((l: WorkoutLog) => l.dayId))
                            }
                            // El aro dorado marca el día que TOCA INSERTAR.
                            // Mientras hoy esté a medias o ya completado,
                            // seguimos "dentro" de ese día: nadie se lleva el
                            // dorado hasta que hoy vuelva a estar sin empezar.
                            nextDayId={
                              todayWorkoutStatus === 'none'
                                ? suggestedDay?.id
                                : undefined
                            }
                            // El día de HOY a medias no se enciende entero: se
                            // va llenando con los ejercicios completados. Solo
                            // se cierra al completarlos (o al pasar el día).
                            inProgress={
                              todayInProgress && todayLog
                                ? {
                                    dayId: todayLog.dayId,
                                    progress: todayExerciseProgress ?? 0,
                                  }
                                : undefined
                            }
                            accessibilityLabel={t('{n} de {total} días', {
                              n: weekLogs.length,
                              total: activeDays.length,
                            })}
                          />
                        ) : isCurrentWeek && activeDays.length > 0 ? (
                          <Text style={styles.weekHeaderMeta}>
                            {t('{n} de {total} días', {
                              n: weekLogs.length,
                              total: activeDays.length,
                            })}
                          </Text>
                        ) : (
                          /* Semana cerrada: el veredicto, no el recuento. Un
                             check verde si se hicieron todos los días de la
                             rutina y un aviso gris si faltó alguno (al
                             desplegar se ve cuál). Antes ponía "4 días", que
                             no decía si eran todos los que tocaban. */
                          <MaterialCommunityIcons
                            name={
                              weekCompleted
                                ? 'check-circle'
                                : 'alert-circle-outline'
                            }
                            size={20}
                            color={
                              weekCompleted
                                ? theme.colors.success
                                : theme.colors.textSecondary
                            }
                            accessibilityLabel={
                              weekCompleted
                                ? t('Semana completa: {n} días', {
                                    n: weekLogs.length,
                                  })
                                : t('Semana incompleta: {n} de {total} días', {
                                    n: weekLogs.length,
                                    total: activeDays.length,
                                  })
                            }
                          />
                        )}
                        <MaterialCommunityIcons
                          name={isExpanded ? 'chevron-up' : 'chevron-down'}
                          size={20}
                          color={theme.colors.textSecondary}
                        />
                      </View>
                    </Pressable>

                    <Collapsible open={isExpanded}>
                      {/* Las acciones son de la SEMANA, no de su último día: van nada
                          más abrir, bajo la cabecera. Al final del cuerpo quedaban
                          detrás de todas las tarjetas de día (350-450 px de scroll con
                          una rutina de 4-5 días), y "Ver hitos" es la ÚNICA puerta a
                          compartir los de una semana pasada: la hero solo los ofrece el
                          día en que la semana se cierra. */}
                      {(canToggleDeload || canShowWeekAchievement) && (
                        <View style={styles.weekActionsRow}>
                          {canToggleDeload && (
                            <Pressable
                              style={({ pressed }: { pressed: boolean }) => [
                                styles.weekActionButton,
                                styles.weekActionDeload,
                                isDeloadWeek && styles.weekActionDeloadActive,
                                pressed && styles.weekAchievementButtonPressed,
                              ]}
                              onPress={() =>
                                setPendingWeekDeload({
                                  block,
                                  isDeload: isDeloadWeek,
                                })
                              }
                              accessibilityRole="button"
                              accessibilityLabel={
                                isDeloadWeek
                                  ? t('Quitar semana de descarga')
                                  : t('Marcar como semana de descarga')
                              }
                            >
                              <MaterialCommunityIcons
                                name="sleep"
                                size={16}
                                color={theme.colors.emoji_blue}
                              />
                              <Text
                                style={[
                                  styles.weekActionText,
                                  { color: theme.colors.emoji_blue },
                                ]}
                              >
                                {isDeloadWeek
                                  ? t('Quitar descarga')
                                  : t('Marcar descarga')}
                              </Text>
                            </Pressable>
                          )}
                          {canShowWeekAchievement && (
                            <Pressable
                              style={({ pressed }: { pressed: boolean }) => [
                                styles.weekActionButton,
                                styles.weekActionAchievement,
                                pressed && styles.weekAchievementButtonPressed,
                              ]}
                              onPress={() =>
                                handleShowWeekAchievementForBlock(block)
                              }
                              accessibilityRole="button"
                              accessibilityLabel={t('Ver hitos de la semana')}
                            >
                              <MaterialCommunityIcons
                                name="trophy-variant-outline"
                                size={16}
                                color={theme.colors.primary}
                              />
                              <Text
                                style={[
                                  styles.weekActionText,
                                  { color: theme.colors.primary },
                                ]}
                              >
                                {t('Ver hitos')}
                              </Text>
                            </Pressable>
                          )}
                        </View>
                      )}
                      {buildWeekEntries(
                        weekLogs,
                        isCurrentWeek || weekCompleted,
                        // Mismo criterio que el aro dorado de la cabecera: el
                        // día que toca, mientras hoy no haya entreno.
                        isCurrentWeek &&
                          !weekCompleted &&
                          todayWorkoutStatus === 'none'
                          ? suggestedDay ?? undefined
                          : undefined
                      ).map(({ key, day, log, upNext }) => {
                        // El día que toca, sin empezar: en oro y a trazos (aún
                        // no es un entreno) y, donde iría el %, "Empezar →".
                        // Un toque abre su registro, como la hero.
                        if (upNext) {
                          return (
                            <Pressable
                              key={key}
                              style={({ pressed }: { pressed: boolean }) => [
                                styles.historyLogCard,
                                styles.historyLogCardUpNext,
                                pressed && styles.historyLogCardPressed,
                              ]}
                              onPress={() => onSelectDay(day)}
                              accessibilityRole="button"
                              accessibilityLabel={t('Empezar {day}', {
                                day: getDisplayDayName(day.name),
                              })}
                            >
                              <View style={styles.historyLogHeader}>
                                <View style={styles.historyLogLeft}>
                                  <View style={styles.historyLogAccent}>
                                    <DayAccentIcon
                                      emoji={day.emoji}
                                      name={day.name}
                                      size={36}
                                    />
                                  </View>
                                  <View style={styles.historyLogInfo}>
                                    <Text
                                      style={styles.historyLogDayName}
                                      numberOfLines={1}
                                    >
                                      {getDisplayDayName(day.name)}
                                    </Text>
                                    <Text style={styles.historyLogUpNextText}>
                                      {t('Te toca')}
                                    </Text>
                                  </View>
                                </View>
                                <View style={styles.historyLogStart}>
                                  <Text style={styles.historyLogStartText}>
                                    {t('Empezar')}
                                  </Text>
                                  <MaterialCommunityIcons
                                    name="arrow-right"
                                    size={18}
                                    color={theme.colors.primary}
                                  />
                                </View>
                              </View>
                            </Pressable>
                          );
                        }
                        // Día que no se hizo: tarjeta apagada en el hueco que
                        // le tocaba, con un toque que lo explica. Antes la
                        // semana solo tenía menos tarjetas y no se veía CUÁL
                        // faltó.
                        if (!log) {
                          return (
                            <Pressable
                              key={key}
                              style={({ pressed }: { pressed: boolean }) => [
                                styles.historyLogCard,
                                styles.historyLogCardMissing,
                                pressed && styles.historyLogCardPressed,
                              ]}
                              onPress={() =>
                                setMissingDayInfo({
                                  day,
                                  weekDate: weekLogs.reduce<string | undefined>(
                                    (min, l) =>
                                      !min || l.date < min ? l.date : min,
                                    undefined
                                  ),
                                })
                              }
                              accessibilityRole="button"
                              accessibilityLabel={t('{day}: sin entrenar', {
                                day: getDisplayDayName(day.name),
                              })}
                            >
                              <View style={styles.historyLogHeader}>
                                <View style={styles.historyLogLeft}>
                                  <View
                                    style={[
                                      styles.historyLogAccent,
                                      styles.historyLogAccentMissing,
                                    ]}
                                  >
                                    <DayAccentIcon
                                      emoji={day.emoji}
                                      name={day.name}
                                      size={36}
                                      color={theme.colors.textMuted}
                                    />
                                  </View>
                                  <View style={styles.historyLogInfo}>
                                    <Text
                                      style={[
                                        styles.historyLogDayName,
                                        styles.historyLogDayNameMissing,
                                      ]}
                                      numberOfLines={1}
                                    >
                                      {getDisplayDayName(day.name)}
                                    </Text>
                                    <Text style={styles.historyLogMissingText}>
                                      {t('Sin entrenar')}
                                    </Text>
                                  </View>
                                </View>
                                <MaterialCommunityIcons
                                  name="minus-circle-outline"
                                  size={20}
                                  color={theme.colors.textMuted}
                                />
                              </View>
                            </Pressable>
                          );
                        }
                        const improvement = getLogImprovement(log);
                        const isToday = isLogFromToday(log);

                        // El % por sesión solo en la semana en curso y en hoy,
                        // donde es accionable ("¿voy mejor que la última vez?").
                        // En semanas cerradas el % de la cabecera ya resume y el
                        // detalle de la sesión conserva su %. Las semanas de
                        // descarga no lo llevan: la cabecera ya rotula "Descarga",
                        // así que sus días se ven como el resto.
                        //
                        // Mide lo mismo que el de la cabecera de la semana (contra
                        // la vez anterior), así que se pinta con el mismo
                        // TrendDelta. OJO: el de la tarjeta de progreso NO es este
                        // dato, es el acumulado desde la semana 1, y por eso lleva
                        // su rótulo debajo. El "igual" (el "=" en ámbar) lo cubre ya
                        // el propio TrendDelta, y cuando no hay con qué comparar no
                        // se pinta nada en vez de un "—" suelto. Si es el día de hoy
                        // y aún está a medias, tampoco: comparar una sesión sin
                        // cerrar no tiene sentido hasta que se completa.
                        const showTrend =
                          (isCurrentWeek || isToday) &&
                          !isDeloadWeek &&
                          !!improvement &&
                          (!isToday || todayWorkoutStatus === 'completed');

                        return (
                          <View key={key}>
                            <HistoryCard
                              isToday={isToday}
                              isCompleted={todayWorkoutStatus === 'completed'}
                              onPress={() => {
                                if (isToday) {
                                  // Hoy: toque directo continúa/edita el registro
                                  // (lo que se quiere el 95% de las veces). El
                                  // ⋯ sigue dando acceso a eliminar.
                                  onEditLog?.(log, day);
                                } else {
                                  // Días pasados: ir directamente a la vista de detalle
                                  onSelectLog?.(log, day);
                                }
                              }}
                            >
                              <HistoryCardRow
                                icon={
                                  <DayAccentIcon
                                    emoji={day.emoji}
                                    name={day.name}
                                    size={36}
                                  />
                                }
                                title={getDisplayDayName(day.name)}
                                date={getExecutionDateLabel(log)}
                                right={
                                  <View style={styles.historyLogRight}>
                                    {showTrend && (
                                      <TrendDelta
                                        value={improvement!.percent}
                                        improved={improvement!.isImproved}
                                      />
                                    )}
                                    {/* Solo el día de HOY lleva el ⋯ aquí (Ver
                                        detalle / Eliminar): un toque en un día
                                        pasado ya abre el Detalle, la única
                                        superficie de acciones del log (editar,
                                        fecha, mover semana, borrar). */}
                                    {isToday && (
                                      <Pressable
                                        ref={todayOptionsRef}
                                        style={({
                                          pressed,
                                        }: {
                                          pressed: boolean;
                                        }) => [
                                          styles.logOptionsButton,
                                          pressed &&
                                            styles.logOptionsButtonPressed,
                                        ]}
                                        onPress={() => {
                                          setLogWithOptionsId(log.id);
                                          setSelectedLogDayForOptions(day);
                                        }}
                                        hitSlop={8}
                                        accessibilityRole="button"
                                        accessibilityLabel={t('Más opciones')}
                                      >
                                        <MaterialCommunityIcons
                                          name="dots-horizontal"
                                          size={20}
                                          color={theme.colors.textSecondary}
                                        />
                                      </Pressable>
                                    )}
                                  </View>
                                }
                              />
                            </HistoryCard>
                          </View>
                        );
                      })}
                    </Collapsible>
                  </View>
                );
              })}
            </View>

            {blocks.length > visibleWeekCount && (
              <LoadMoreButton
                onPress={() => {
                  animateLayout();
                  setVisibleWeekCount((c) => c + WEEKS_PAGE);
                }}
              />
            )}
          </View>
        )}
      </StretchScrollView>

      <ChallengesModal
        visible={showChallenges}
        onClose={() => setShowChallenges(false)}
        title={t('Retos de la semana')}
        challenges={heroChallenges}
      />

      <AnchorMenu
        visible={!!logWithOptionsId}
        onClose={closeLogOptions}
        anchorRef={todayOptionsRef}
        items={[
          {
            icon: 'file-document-outline',
            label: t('Ver detalle'),
            onPress: () => {
              const log = displayedRoutineLogs.find(
                (l) => l.id === logWithOptionsId
              );
              if (log && selectedLogDayForOptions) {
                onSelectLog?.(log, selectedLogDayForOptions);
              }
            },
          },
          {
            icon: 'delete-outline',
            label: t('Eliminar'),
            onPress: () => setLogToDeleteId(logWithOptionsId),
          },
        ]}
      />

      {/* Toque en el hueco de un día que no se entrenó: explica qué significa
          y lleva por el camino corto, el Calendario en el mes de esa semana,
          donde el entreno olvidado se apunta en su fecha. Antes mandaba a
          registrarlo hoy (gastando el entreno de hoy) y cambiarle la fecha. */}
      <ConfirmModal
        visible={!!missingDayInfo}
        icon="calendar-remove-outline"
        title={t('Día sin entrenar')}
        message={t(
          'Esa semana se cerró sin «{day}», así que no cuenta como completa ni suma en la racha. Si lo entrenaste y no lo apuntaste, toca su fecha en el Calendario.',
          { day: getDisplayDayName(missingDayInfo?.day.name ?? '') }
        )}
        cancelLabel={t('Entendido')}
        confirmLabel={t('Ir al calendario')}
        confirmVariant="primary"
        onCancel={() => setMissingDayInfo(undefined)}
        onConfirm={() => {
          const date = missingDayInfo?.weekDate ?? todayKey;
          setMissingDayInfo(undefined);
          onOpenCalendarAt?.(date);
        }}
      />

      <ConfirmModal
        visible={!!pendingWeekDeload}
        icon="sleep"
        title={
          pendingWeekDeload?.isDeload
            ? t('¿Quitar semana de descarga?')
            : t('¿Marcar semana de descarga?')
        }
        message={
          pendingWeekDeload?.isDeload
            ? t(
                'La semana volverá a contar como carga normal en racha, progreso y récords. ¿Continuar?'
              )
            : t(
                'La semana quedará al margen de las estadísticas: no compara ni cuenta para récords. ¿Continuar?'
              )
        }
        confirmLabel={t('Continuar')}
        confirmVariant="primary"
        onConfirm={() => {
          if (pendingWeekDeload) toggleWeekDeload(pendingWeekDeload.block);
          setPendingWeekDeload(null);
        }}
        onCancel={() => setPendingWeekDeload(null)}
      />

      <ConfirmModal
        visible={!!logToDeleteId}
        title={t('¿Eliminar entrenamiento?')}
        message={t('Esta acción no se puede deshacer. ¿Estás seguro?')}
        confirmLabel={t('Eliminar')}
        onConfirm={handleDeleteLog}
        onCancel={closeDeleteLogModal}
      />

      {/* La barra de navegación es fija y vive en app/App.tsx (fuera del pager
          de pestañas), para que no deslice con el contenido al cambiar de vista. */}

      <GlassTopBar
        title={t('Inicio')}
        titleElement={
          <Image
            source={
              theme.mode === 'light'
                ? require('../../assets/title-day.png')
                : require('../../assets/title.png')
            }
            style={styles.titleImage}
            resizeMode="contain"
          />
        }
        // El hueco del subtítulo orienta, como en el resto de pantallas: qué
        // rutina estás viendo (Inicio muestra la SELECCIONADA, que no siempre
        // es la activa). Antes gastaba el sitio más visto de la app en el
        // número de versión, que ya vive al pie de Configuración.
        subtitle={displayedRoutine?.name ?? t('Añade tu primera rutina')}
        // El subtítulo lleva a la ficha de ESA rutina (antes un ⋯ con una sola
        // opción, "Ir a la rutina", que abría la ACTIVA aunque se enseñara
        // otra).
        onSubtitlePress={displayedRoutine ? onOpenDisplayedRoutine : undefined}
        subtitleIcon="chevron-right"
        topInset={insets.top}
        onLayout={onTopBarLayout}
      />
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scroll: {
      flex: 1,
    },
    homeScrollContent: {
      flexGrow: 1,
    },
    titleImage: {
      width: 115,
      height: 24,
      alignSelf: 'flex-start',
    },
    // Solo márgenes: la piel de la tarjeta (borde, degradado, paddings y el
    // centrado de la gráfica) vive en `ChartCard`, compartida con Cardio.
    // Sin marginTop propio: la separa de los retos el marginBottom de la tira
    // (md), el mismo que separa los retos de la hero. Antes sumaba un xs y el
    // hueco de arriba y el de abajo de los retos no coincidían.
    progressCard: {
      marginHorizontal: theme.spacing.md,
      marginBottom: 0,
    },
    // "Primeros pasos" (solo sin rutinas): tarjeta de lista con dos salidas.
    firstStepsCard: {
      marginHorizontal: theme.spacing.md,
      marginTop: theme.spacing.sm,
      marginBottom: theme.spacing.sm,
      padding: 16,
      gap: 12,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      overflow: 'hidden',
      ...theme.shadow.soft,
    },
    firstStepsTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: theme.colors.text,
    },
    firstStepRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    firstStepNumber: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.primaryFill,
    },
    firstStepNumberText: {
      fontSize: 12,
      fontWeight: '800',
      color: theme.colors.onGold,
    },
    firstStepText: {
      flex: 1,
      fontSize: 14,
      color: theme.colors.textSecondary,
      lineHeight: 19,
    },
    firstStepsActions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 4,
    },
    firstStepsButton: {
      flex: 1,
    },
    weekMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    // Dos líneas de 14 caben en el alto de `ChartCardStat`: la tarjeta mide lo
    // mismo que el resto de semanas.
    progressFirstWeek: {
      width: 104,
      marginLeft: 12,
      fontSize: 11,
      fontWeight: '600',
      color: theme.colors.textSecondary,
      lineHeight: 14,
      textAlign: 'right',
    },
    weeksSection: {
      marginHorizontal: theme.spacing.md,
      // Un poco más de aire que entre las tarjetas de arriba (md): aquí empieza
      // otra cosa, una lista con su propia cabecera.
      marginTop: theme.spacing.lg,
      marginBottom: theme.spacing.md,
    },
    weekBlock: {
      // Mismo ritmo vertical que Cardio: separación entre semanas = 10, y las
      // tarjetas de día se separan 12 con su propio marginTop (ver historyLogCard).
      marginBottom: 10,
    },
    weekHeaderButton: {
      paddingVertical: 14,
      paddingHorizontal: 14,
      minHeight: 52,
      borderRadius: theme.borderRadius.sm,
      backgroundColor: theme.colors.surface,
      borderLeftWidth: 5,
      borderColor: theme.colors.primaryLine,
      overflow: 'hidden',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
      ...theme.shadow.soft,
    },
    weekTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexShrink: 1,
      gap: 10,
    },
    // Título "Semana N": estilo display compartido con Cardio (lib/textStyles).
    // El color lo pone el render inline (blanco), como en Cardio.
    weekTitle: weekTitleText(),
    // "Descarga" en azul en el hueco del %, para una semana de deload.
    deloadLabel: {
      fontSize: 14,
      fontWeight: '800',
      color: theme.colors.emoji_blue,
      backgroundColor: theme.colors.emoji_blueMuted,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: theme.borderRadius.pill,
      overflow: 'hidden',
      lineHeight: 18,
    },
    // Los días de la semana en curso, uno por disco pequeño.
    weekDaysRow: {
      marginRight: 2,
    },
    weekHeaderMeta: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      fontWeight: '700',
      lineHeight: 16,
    },
    weekAchievementButtonPressed: {
      opacity: 0.6,
    },
    // Acciones de la semana (descarga / ver logros): botones etiquetados al
    // PRINCIPIO del cuerpo desplegado, no en la cabecera colapsada (antes eran
    // iconos sueltos amontonados junto al chevron) ni al final del todo (antes
    // había que pasar todas las tarjetas de día para llegar a ellos).
    weekActionsRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 12,
    },
    weekActionButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 10,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      backgroundColor: theme.colors.surface,
    },
    weekActionDeload: {
      borderColor: theme.colors.emoji_blue,
    },
    weekActionDeloadActive: {
      backgroundColor: theme.colors.emoji_blueMuted,
    },
    weekActionAchievement: {
      borderColor: theme.colors.primaryLine,
    },
    weekActionText: {
      fontSize: 13,
      fontWeight: '800',
    },
    // Padding vertical menor que el horizontal y SIN `minHeight`: dentro solo
    // hay un icono de 36 y dos renglones, así que el alto lo fijaba el mínimo y
    // no el contenido, y sobraba aire arriba y abajo en la lista que más se
    // recorre. Con el icono (36) + 10 arriba y abajo la tarjeta mide lo que
    // pesa. Misma medida que su gemela de Cardio (`dailyCard`).
    historyLogCard: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      paddingVertical: 10,
      paddingHorizontal: theme.spacing.md,
      marginTop: 10,
      borderWidth: 1,
      borderColor: theme.colors.border,
      // Explícito: el hueco (a trazos) pasa a sesión al entrenarlo, y Android
      // no quita el trazo solo.
      borderStyle: 'solid',
      justifyContent: 'center',
      overflow: 'hidden',
      ...theme.shadow.soft,
    },
    historyLogCardPressed: {
      opacity: 0.8,
    },
    // Día que no se entrenó: misma caja, sin relleno ni sombra y con el borde
    // a trazos, para que se lea como un hueco y no como una sesión más.
    historyLogCardMissing: {
      backgroundColor: 'transparent',
      borderStyle: 'dashed',
      borderColor: theme.colors.textMuted,
      // Sin elevación: una sombra haría flotar un hueco (en Android la sombra
      // la da `elevation`, así que no basta con shadowOpacity).
      shadowOpacity: 0,
      elevation: 0,
    },
    // El día que toca, sin empezar: la caja del hueco (a trazos, sin sombra)
    // pero en oro, el color de "lo siguiente" (como el aro de la cabecera).
    historyLogCardUpNext: {
      backgroundColor: theme.colors.primaryMuted,
      borderStyle: 'dashed',
      borderWidth: 2,
      borderColor: theme.colors.primaryLine,
      shadowOpacity: 0,
      elevation: 0,
    },
    historyLogUpNextText: {
      fontSize: 14,
      color: theme.colors.primary,
      marginTop: 2,
      lineHeight: 16,
      fontWeight: '700',
    },
    historyLogStart: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    historyLogStartText: {
      color: theme.colors.primary,
      fontSize: 15,
      fontWeight: '800',
    },
    historyLogAccentMissing: {
      opacity: 0.55,
    },
    historyLogDayNameMissing: {
      color: theme.colors.textSecondary,
    },
    historyLogMissingText: {
      fontSize: 14,
      color: theme.colors.textMuted,
      marginTop: 2,
      lineHeight: 16,
      fontWeight: '600',
    },
    historyLogHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
    },
    historyLogLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    historyLogAccent: {
      marginLeft: -4,
      marginRight: 12,
    },
    historyLogInfo: {
      flex: 1,
      minWidth: 0,
    },
    // Nombre de día: estilo display compartido con Cardio y el selector de día.
    historyLogDayName: dayNameText(),
    // TrendDelta y el botón de opciones de HOY, uno junto al otro, pegados al
    // borde derecho de la fila (el resto de la cabecera lo pone HistoryCardRow).
    historyLogRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    // Zona de toque de 36 (icono de 20 + 8 por lado) más su hitSlop: dentro de
    // una tarjeta que también se pulsa, quedarse corto abría el registro.
    logOptionsButton: {
      padding: 8,
      // Los márgenes negativos devuelven el padding: el botón crece hacia
      // fuera sin empujar la fila ni hacer más alta la tarjeta.
      margin: -6,
      marginRight: -10,
      borderRadius: theme.borderRadius.sm,
    },
    logOptionsButtonPressed: {
      opacity: 0.6,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
