import { subscribeTheme } from '@lib/themeStore';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  AppState,
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  LayoutChangeEvent,
  PanResponder,
  Platform,
} from 'react-native';
import Animated, {
  Easing,
  LayoutAnimationConfig,
  withTiming,
} from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { useKeepAwake } from 'expo-keep-awake';
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useWorkout } from '@hooks/useWorkout';
import { useExerciseKeyResolver } from '@hooks/useExerciseKeyResolver';
import { useExerciseNoteOf } from '@hooks/useExerciseNotes';
import { getCatalogExercise } from '@data/exerciseCatalog';
import { isBarbellEquipment } from '@lib/plates';
import {
  EXERCISE_NOTE_MAX_LENGTH,
  nextExerciseNote,
  upsertExerciseNote,
} from '@lib/exerciseNotes';
import { useAfterFirstPaint } from '@hooks/useDeferredReady';
// expo-notifications does not support web; load it only on native platforms
const Notifications: typeof import('expo-notifications') | null =
  Platform.OS !== 'web' ? require('expo-notifications') : null;
import {
  ChallengesModal,
  ConfirmModal,
  RestTimerModal,
  DatePickerModal,
  DayAccentIcon,
  ExerciseEditorModal,
  ExerciseInputDraft,
  ExerciseInputField,
  ExerciseTileGrid,
  InvalidAddReason,
  CardioInputField,
  FloatingBackButton,
  FLOATING_BACK_BUTTON_HEIGHT,
  getFloatingBackButtonMetrics,
  GradientFill,
  GlassTopBar,
  GLASS_TOP_BAR_CONTENT_GAP,
  useGlassTopBarHeight,
  Toast,
  StretchScrollView,
  FitText,
  WeekDateConfirmModal,
} from '../../components';
import { GlassBlur } from '../../components/GlassBlur';
import {
  GLASS_BACK_BUTTON_BORDER,
  GLASS_BACK_BUTTON_OVERLAY,
  GLASS_BACK_BUTTON_TEXT,
  GLASS_REST_TIMER_BG,
} from '../../components/glassTokens';
import {
  dateAssignmentConflict,
  groupLogsIntoWeekBlocks,
  isDeloadBlock,
  orderedBlockNumbers,
  takenStrengthDates,
} from '@lib/weeks';
import {
  cardioEntryDataOf,
  cardioLogFromEntries,
  isCardioOnlyLog,
  lastCardioEntryByDiscipline,
  recentCustomDisciplines,
  weightForTimestamp,
} from '@lib/cardio';
import {
  MAX_SET_REPS,
  MAX_SET_WEIGHT_KG,
  formatSeriesString,
  isSkippedSet,
  loggedSetsOf,
  planSetCount,
} from '@lib/parsers';
import {
  combineDateWithTime,
  findDayInRoutines,
  findRoutineOfDay,
  formatRestTime,
  formatWorkoutDuration,
  generateId,
  getLogTimestamp,
  getToday,
  weekdayDayMonth,
} from '@lib/utils';
import {
  WorkoutDay,
  WorkoutLog,
  ExerciseLog,
  CardioEntryData,
  CardioLog,
  ParsedSet,
  WorkoutExercise,
  WorkoutRoutine,
} from '../../types';
import { theme, getTrainingAccent, getDisplayDayName } from '@lib/theme';
import { localizeDecimals, t } from '@lib/i18n';
import {
  buildImprovementFromStrengthScores,
  getTotalSetsStrengthScore,
  sessionDurationMinutes,
  shiftExerciseTimestamps,
} from '@lib/progress';
import { withExerciseCatalogId } from '@lib/routines';
import {
  buildTargetReps,
  createEmptyExercise,
  ExerciseForm,
} from '@lib/exerciseForm';
import {
  extraExercisesFromLog,
  isExtraExerciseId,
  isExtraExerciseLog,
  makeExtraExerciseId,
} from '@lib/extraExercises';
import {
  exerciseLogKey,
  getRecordSetIndexes,
  weightStepFromHistory,
} from '@lib/exerciseProgress';
import {
  extendRestTimer,
  getRestDuration,
  REST_TIMER_CHANNEL_ID,
  startRestTimer,
  stopRestTimer,
  useRestSecondsLeft,
  useRestTimer,
} from '@lib/restTimerStore';
import { useRestFillStyle } from '@lib/restFill';
import { setOpenWorkoutLog } from '@lib/openWorkout';
import { useBodyWeight } from '@lib/bodyWeight';
import { challengeProgressLabel, computeChallenges } from '@lib/challenges';

interface WorkoutLogScreenProps {
  day: WorkoutDay;
  log?: WorkoutLog;
  // Sesión de solo cardio: se oculta todo lo de fuerza y el log se marca para
  // no aparecer en Inicio (solo en Cardio).
  cardioOnly?: boolean;
  // Este entreno abre semana nueva aunque el día no se repita ("Nueva semana"
  // en Elige la sesión). Solo cuenta si el registro es nuevo.
  startsNewWeek?: boolean;
  // Fecha de un entreno olvidado (desde una celda vacía del Calendario). Abre
  // un registro nuevo en esa fecha en vez de continuar el de hoy.
  initialDate?: string;
  onBack: () => void;
  // Abrir la ficha de la rutina a la que pertenece este día (con él desplegado).
  onOpenRoutine?: () => void;
  // Abrir la evolución de un ejercicio (Progreso por ejercicio) por su clave,
  // desde el ⋯ de su panel. Se vuelve a este registro.
  onOpenExerciseProgress?: (exerciseKey: string) => void;
}

// Pausa tras la última tecla antes de guardar la nota de un ejercicio.
const NOTE_SAVE_DELAY_MS = 600;

// Lado de la × que salta el descanso. El icono ES el botón (disco lleno con el
// aspa recortada), así que el tamaño del dibujo y el del control coinciden.
// Grande: se pulsa con el pulgar y con las manos ocupadas, y es la única forma
// de quitarse el bloque de encima.
const TIMER_CLOSE_SIZE = 34;
// Cuánto puede subir el bloque desde su sitio (pegado a "Volver") arrastrándolo:
// hasta el borde inferior de la barra de título, nunca por encima. El tope real
// se calcula con la altura medida del bloque; esto es solo el aire que se le
// deja a la barra.
const TIMER_DRAG_TOP_GAP = 10;
// Desplazamiento mínimo para que un arrastre sea un arrastre y no un toque en
// el "+30s" o en la ×.
const TIMER_DRAG_SLOP = 6;
// Espera antes de bajar al panel o al remate: el tiempo de que el panel nuevo
// se pinte e informe de su posición.
const SCROLL_SETTLE_MS = 120;
// Padding lateral del scroll. La tira de casillas lo recibe para sangrar hasta
// el borde de la pantalla y arrancar alineada con el panel.
const SCROLL_SIDE_PADDING = 16;
// Claves del panel del ejercicio elegido y de la tarjeta "Entreno completado"
// entre las posiciones de tarjetas.
const PANEL_KEY = '__panel__';
const COMPLETED_CARD_KEY = '__completed__';
// El panel se da por visto si su borde superior cae entre la barra de título y
// esta fracción de la pantalla; si no, la lista baja hasta él.
const PANEL_VISIBLE_RATIO = 0.5;
// Transición del panel al cambiar de ejercicio. El MARCO no se anima: el nuevo
// aparece en el mismo frame en que se va el viejo y se lee como la misma
// tarjeta. Solo su contenido entra, rápido, deslizándose un poco desde el lado
// hacia el que giró la ruleta mientras aparece. Antes se animaba la tarjeta
// entera (aparecía medio transparente, o se cruzaba con la vieja) y se leía
// como un parpadeo.
const PANEL_SWAP_MS = 220;
const PANEL_SWAP_SHIFT = 12;
const makePanelContentEntering = (dir: 1 | -1) => () => {
  'worklet';
  const config = {
    duration: PANEL_SWAP_MS,
    easing: Easing.out(Easing.cubic),
  };
  return {
    initialValues: {
      opacity: 0,
      transform: [{ translateX: dir * PANEL_SWAP_SHIFT }],
    },
    animations: {
      opacity: withTiming(1, config),
      transform: [{ translateX: withTiming(0, config) }],
    },
  };
};
// Lo que dura el aviso "Serie borrada · Deshacer".
const UNDO_TOAST_MS = 4500;
// Mejora mínima que se enseña: por debajo, a un decimal se leería "0,0 %".
const MIN_SHOWN_IMPROVEMENT_PERCENT = 0.05;

export function WorkoutLogScreen({
  day,
  log,
  cardioOnly,
  startsNewWeek,
  initialDate,
  onBack,
  onOpenRoutine,
  onOpenExerciseProgress,
}: WorkoutLogScreenProps) {
  // La pantalla no se apaga mientras se registra: entre serie y serie pasan
  // minutos y desbloquear el móvil con las manos ocupadas es la fricción del
  // banco. Solo aquí; se libera al salir de la pantalla.
  useKeepAwake();

  const insets = useSafeAreaInsets();
  // Alto de la ventana desde el marco del área segura, no `useWindowDimensions`:
  // ese marco es el que `FullSizeLayoutLock` congela mientras la app está en la
  // ventanita del descanso, así que el tope del bloque del descanso no salta al
  // volver.
  const { height: windowHeight } = useSafeAreaFrame();
  const { state, dispatch } = useWorkout();
  const resolveExerciseKey = useExerciseKeyResolver();
  // Las tarjetas de ejercicio (lo caro de pintar) entran un frame después de la
  // vista: así "Empezar entrenamiento" abre al instante y no tras pintarlo todo.
  const contentReady = useAfterFirstPaint();

  const getActiveDays = (): WorkoutDay[] => {
    const activeRoutine = state.routines.find(
      (r: WorkoutRoutine) => r.id === state.activeRoutineId
    );
    return activeRoutine?.days || [];
  };

  const [selectedDay] = useState(() => {
    if (log) {
      const activeDays = getActiveDays();
      return activeDays.find((d) => d.id === log.dayId) || day;
    }
    return day;
  });

  // Función para obtener el último log de hoy para este día
  const getLatestTodayLog = () => {
    const today = getToday();
    const logsForDayToday = state.logs.filter(
      (l) => l.dayId === selectedDay.id && l.date === today
    );
    if (logsForDayToday.length === 0) return null;

    // Retornar el más reciente (createdAt más alto)
    return logsForDayToday.reduce((latest, current) =>
      current.createdAt > latest.createdAt ? current : latest
    );
  };

  // Obtener el log existente: si se pasa log, usarlo; sino el último de hoy
  const existingLog = log || (initialDate ? null : getLatestTodayLog());

  // Identidad de ESTA sesión, fijada al montar y ya inmutable: el log que se
  // edita, el entreno de hoy que se continúa, o uno nuevo.
  //
  // Antes el autoguardado generaba un id NUEVO en cada serie y borraba el log
  // anterior para insertar otro. Si ese borrado no llegaba —fecha distinta de
  // hoy (no se hacía), dos guardados en el mismo tick (el `state` del render aún
  // no lo veía) o la nube devolviendo la versión ya borrada— quedaba un log
  // huérfano con todo lo insertado hasta ese momento. Y un día repetido abre
  // bloque nuevo en `lib/weeks.ts`, así que el entreno salía clonado "en la
  // semana siguiente". Con id fijo el autoguardado siempre actualiza el mismo
  // log y no hay nada que borrar.
  const [sessionLogId] = useState(() => existingLog?.id ?? generateId());
  // Lo mismo por ejercicio: el id de cada apunte (y de él, el de cada serie,
  // ver lib/db/mappers.ts) se fija la primera vez y no cambia en la sesión. Con
  // uno nuevo por autoguardado, cada serie dejaba en la nube todas las filas
  // de ejercicios y series del entreno marcadas como borradas y recreadas.
  const exerciseLogIdsRef = useRef<Record<string, string> | null>(null);
  if (!exerciseLogIdsRef.current) {
    const ids: Record<string, string> = {};
    existingLog?.exercises.forEach((ex) => {
      if (!ids[ex.exerciseId]) ids[ex.exerciseId] = ex.id;
    });
    exerciseLogIdsRef.current = ids;
  }
  const exerciseLogIdFor = (exerciseId: string): string => {
    const ids = exerciseLogIdsRef.current as Record<string, string>;
    if (!ids[exerciseId]) ids[exerciseId] = generateId();
    return ids[exerciseId];
  };
  // Mismo motivo para el cardio: un id nuevo por guardado dejaba en la nube una
  // fila marcada como borrada por cada autoguardado de la sesión.
  const [sessionCardioId] = useState(
    () => existingLog?.cardio?.id ?? generateId()
  );
  // Lo del cardio que esta pantalla no edita (notas que junta la fusión de
  // sesiones del mismo día, distancia, ritmo): se conserva al guardar, o
  // rehacer el cardio desde las entradas lo borraba.
  const [sessionCardioKept] = useState(() => ({
    notes: existingLog?.cardio?.notes,
    distance: existingLog?.cardio?.distance,
    pace: existingLog?.cardio?.pace,
  }));
  // Mismo motivo para `createdAt` (con él se ordenan y agrupan las semanas): si
  // se recalcula en cada guardado, la sesión se va desplazando hacia delante.
  const [sessionCreatedAt] = useState(
    () => existingLog?.createdAt ?? Date.now()
  );
  // Inicio REAL de la sesión (el `createdAt` que se guarda y del que parte la
  // duración): la primera serie, no el momento de abrir la pantalla (abrirla y
  // tardar en empezar inflaba los minutos). Arranca en `sessionCreatedAt` y
  // `handleAddSet` lo mueve a "ahora" al meter la primera serie del día. En un
  // ref: el autoguardado de esa misma serie tiene que verlo en el mismo tick.
  const sessionStartRef = useRef(sessionCreatedAt);
  // ¿El log de la sesión ya está creado? En un ref (síncrono), no en `state`:
  // dos guardados seguidos sin re-render en medio verían el mismo estado y
  // crearían dos logs.
  const sessionLogExistsRef = useRef(!!existingLog);
  // Hora de la última serie de cada ejercicio (su `timestamp`, que el Detalle
  // usa para la duración del entreno). Se conserva entre autoguardados: antes
  // cada guardado ponía la hora actual a TODOS y la duración salía siempre 0.
  const exerciseStampRef = useRef<Record<string, number>>(
    Object.fromEntries(
      (existingLog?.exercises ?? [])
        .filter((e) => typeof e.timestamp === 'number')
        .map((e) => [e.exerciseId, e.timestamp])
    )
  );

  // Fecha del entreno: se puede registrar un día olvidado o reasignar uno
  // guardado a otro día. Arranca en la del log editado (o hoy al crear).
  const originalDate = log?.date ?? existingLog?.date ?? getToday();
  const [selectedDate, setSelectedDate] = useState(initialDate ?? originalDate);
  const [showDatePicker, setShowDatePicker] = useState(false);
  // Fecha pendiente de confirmar porque parte una semana existente ('split') o
  // deja el entreno solo en una semana entre otras ('lone'). `initial`: es la
  // fecha con la que se abrió desde el Calendario, y cancelar sale del registro.
  const [pendingDate, setPendingDate] = useState<{
    date: string;
    reason: 'split' | 'lone';
    initial?: boolean;
  } | null>(null);

  // Editando una sesión que NO es de hoy: rellenar o corregir un entreno de otro
  // día no es entrenar, así que no se lanza la cuenta atrás de descanso (ni su
  // notificación). Editar el log de hoy sí mantiene el temporizador.
  const isEditingPastLog =
    (!!log && (log.date ?? getToday()) !== getToday()) ||
    (!!initialDate && initialDate !== getToday());

  // Ejercicios ADICIONALES de la sesión (lib/extraExercises): los añade el "+"
  // de la ruleta y no son del día. También en un ref: el guardado que sigue a
  // añadir uno tiene que verlo en el mismo tick, antes del re-render.
  const [extraExercises, setExtraExercisesState] = useState<WorkoutExercise[]>(
    () => extraExercisesFromLog(existingLog?.exercises)
  );
  const extraExercisesRef = useRef(extraExercises);
  const setExtraExercises = (next: WorkoutExercise[]) => {
    extraExercisesRef.current = next;
    setExtraExercisesState(next);
  };
  // Lo que se registra en esta sesión: los del día y, detrás, los adicionales.
  const sessionExercises: WorkoutExercise[] = [
    ...selectedDay.exercises,
    ...extraExercises,
  ];
  // Adicional que se está creando en el popup (el mismo de la rutina).
  const [extraDraft, setExtraDraft] = useState<ExerciseForm | null>(null);

  // Cargar datos iniciales del log existente si existe
  const initialExerciseSets = sessionExercises.reduce(
    (acc, ex) => ({
      ...acc,
      [ex.id]: loggedSetsOf(
        existingLog?.exercises.find((e: ExerciseLog) => e.exerciseId === ex.id)
      ),
    }),
    {} as Record<string, ParsedSet[]>
  );

  // Notas VIEJAS de este entreno (una por ejercicio y semana, hasta 0.9). Ya no
  // se escriben, pero se conservan al reguardar el entreno: son las que se
  // enseñan juntas mientras el ejercicio no tenga nota propia (ver
  // lib/exerciseNotes.ts), y en los móviles sin actualizar.
  const [legacyExerciseNotes] = useState<Record<string, string>>(() => {
    const notes: Record<string, string> = {};
    for (const exerciseLog of existingLog?.exercises ?? []) {
      if (exerciseLog.notes) notes[exerciseLog.exerciseId] = exerciseLog.notes;
    }
    return notes;
  });

  // El cardio ya NO se fusiona con la fuerza: son dos sesiones distintas del
  // mismo día, cada una con su log, su nota y su borrado. Antes un día con las
  // dos cosas acababa en un solo log (el de cardio se absorbía dentro del de
  // fuerza, o al revés), y eso ataba las dos: el registro de fuerza pedía
  // cardio al pie, el detalle de un entreno lo mostraba, borrar la fuerza
  // preguntaba por el cardio y la nota era la misma para las dos.
  const initialCardioEntries = cardioOnly
    ? cardioEntryDataOf(existingLog?.cardio)
    : [];

  // Estado para almacenar las series agregadas por cada ejercicio
  const [exerciseSets, setExerciseSets] =
    useState<Record<string, ParsedSet[]>>(initialExerciseSets);
  // Las series vivas, para el "Deshacer" de un borrado: su aviso se creó en un
  // render anterior y no ve lo que haya pasado después.
  const exerciseSetsRef = useRef(exerciseSets);
  exerciseSetsRef.current = exerciseSets;

  const [cardioEntries, setCardioEntries] =
    useState<CardioEntryData[]>(initialCardioEntries);
  // Nota de la SESIÓN: el contexto del día ("gym lleno, cambié banca por
  // mancuernas"), lo único que explica los datos raros al revisar el histórico.
  // Distinta de las notas por ejercicio (de la rutina, getExerciseNote) y, desde que cardio y
  // fuerza son sesiones aparte, propia de CADA una: la nota del cardio ya no es
  // la del entreno de fuerza de ese mismo día.
  const [sessionNote, setSessionNote] = useState(
    () => existingLog?.notes ?? ''
  );
  // La nota de la sesión se guarda como la del ejercicio: tras una pausa al
  // escribir, al soltar el campo y al salir (antes, el entreno entero en cada
  // tecla). Esto es lo último guardado, para no repetir.
  const savedSessionNoteRef = useRef((existingLog?.notes ?? '').trim());
  const flushSessionNoteRef = useRef<() => void>(() => {});
  // La nota solo ocupa sitio si ya hay algo escrito; si no, se pide con el
  // botón del pie, el mismo en fuerza y en cardio (antes, en fuerza, solo
  // estaba en el ⋯ de la barra, junto al temporizador, y no se encontraba).
  const [sessionNoteOpen, setSessionNoteOpen] = useState(
    () => !!existingLog?.notes
  );
  const sessionNoteInputRef = useRef<TextInput>(null);
  const [sessionNoteFocusRequest, setSessionNoteFocusRequest] = useState(0);
  const openSessionNote = () => {
    setSessionNoteOpen(true);
    setSessionNoteFocusRequest((n) => n + 1);
  };
  // Escribiendo: "Hecho" cierra el teclado (multilínea: Intro salta de línea).
  const [sessionNoteFocused, setSessionNoteFocused] = useState(false);
  // Borrar es vaciarla y recogerla (se autoguarda vacía = sin nota).
  const deleteSessionNote = () => {
    setSessionNote('');
    setSessionNoteOpen(false);
    sessionNoteInputRef.current?.blur();
  };
  // Rutina a la que pertenece el día (si ya no está en ninguna, la activa).
  // Archivados incluidos: corregir un entreno de un día que salió del plan lo
  // deja en su rutina.
  const getRoutineIdForDay = () =>
    findRoutineOfDay(state.routines, selectedDay.id)?.id ||
    state.activeRoutineId ||
    '';

  // ── Nota de cada ejercicio: de la rutina, no de este entreno ──────────────
  // Sale cada vez que se entrena el ejercicio en esta rutina (lib/exerciseNotes).
  // Lo tecleado se ve al momento (`noteDrafts`) y se guarda en la rutina tras
  // una pausa (cada tecla sería una escritura en la BD y una subida a la nube),
  // o al salir de la pantalla.
  const exerciseNoteOf = useExerciseNoteOf();
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const getExerciseNote = (exercise: WorkoutExercise): string =>
    noteDrafts[exercise.id] ??
    exerciseNoteOf(getRoutineIdForDay(), {
      name: exercise.name,
      catalogId: exercise.catalogId,
    });
  // Lo pendiente de guardar, por ejercicio, y la lista de notas al día aunque
  // el reducer aún no haya repintado (dos guardados seguidos no deben crear dos
  // notas para el mismo ejercicio).
  const pendingNotesRef = useRef<
    Record<string, { exercise: WorkoutExercise; text: string }>
  >({});
  const noteSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedNotesRef = useRef(state.exerciseNotes);
  savedNotesRef.current = state.exerciseNotes;
  const flushExerciseNotes = () => {
    if (noteSaveTimerRef.current) {
      clearTimeout(noteSaveTimerRef.current);
      noteSaveTimerRef.current = null;
    }
    const pending = Object.values(pendingNotesRef.current);
    if (!pending.length) return;
    // Sin rutina (el día ya no está en ninguna y no hay activa) la nota no
    // tiene dónde guardarse: se queda pendiente en vez de tirarla.
    const routineId = getRoutineIdForDay();
    if (!routineId) return;
    pendingNotesRef.current = {};
    for (const { exercise, text } of pending) {
      const note = nextExerciseNote(
        savedNotesRef.current,
        routineId,
        { name: exercise.name, catalogId: exercise.catalogId },
        // Solo espacios = sin nota (vacía, que manda sobre las viejas).
        text.trim() ? text : '',
        resolveExerciseKey,
        Date.now(),
        generateId
      );
      savedNotesRef.current = upsertExerciseNote(savedNotesRef.current, note);
      dispatch({ type: 'SET_EXERCISE_NOTE', payload: note });
    }
  };
  const flushExerciseNotesRef = useRef(flushExerciseNotes);
  flushExerciseNotesRef.current = flushExerciseNotes;
  // Se guarda también al salir de la pantalla y al irse la app a segundo
  // plano: cerrarla justo al escribir (o que Android la mate en segundo plano)
  // no debe perder la nota.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') {
        flushExerciseNotesRef.current();
        flushSessionNoteRef.current();
      }
    });
    return () => {
      subscription.remove();
      flushExerciseNotesRef.current();
      flushSessionNoteRef.current();
    };
  }, []);
  const handleExerciseNoteChange = (
    exercise: WorkoutExercise,
    text: string
  ) => {
    setNoteDrafts((prev) => ({ ...prev, [exercise.id]: text }));
    pendingNotesRef.current[exercise.id] = { exercise, text };
    if (noteSaveTimerRef.current) clearTimeout(noteSaveTimerRef.current);
    noteSaveTimerRef.current = setTimeout(
      () => flushExerciseNotesRef.current(),
      NOTE_SAVE_DELAY_MS
    );
  };

  // ¿Semana de descarga? La marca vive en cada log del bloque (semana). Se decide
  // por el bloque al que se une esta sesión:
  //  - Continuar una semana ya marcada como descarga la hereda automáticamente.
  //  - Iniciar una semana nueva (primer día) permite marcarla desde el menú ⋯.
  const deloadWeekInfo = (() => {
    const routineId = getRoutineIdForDay();
    // Se excluye el log de ESTA sesión: decidimos si abre semana nueva frente
    // al resto, sin contarse a sí misma.
    const others = state.logs.filter(
      (l) =>
        l.routineId === routineId &&
        !isCardioOnlyLog(l) &&
        l.id !== sessionLogId &&
        !(l.dayId === selectedDay.id && l.date === selectedDate)
    );
    const blocks = groupLogsIntoWeekBlocks(
      others,
      (l) => findDayInRoutines(state.routines, l.dayId)?.dayNumber
    );
    const ordered = orderedBlockNumbers(blocks);
    const lastBlock = ordered.length ? blocks[ordered[ordered.length - 1]] : [];
    const lastDays = new Set(lastBlock.map((l) => l.dayId));
    // Continúa la semana en curso si esta tiene días y este día aún no se ha
    // entrenado en ella (si no, abre semana nueva).
    const continuesCurrentWeek =
      lastDays.size > 0 && !lastDays.has(selectedDay.id);
    // Marcar descarga solo tiene sentido en la semana en curso (la más reciente),
    // no al editar semanas antiguas: si esta sesión es anterior a la última semana
    // ya registrada, no es la actual y no debe ofrecer marcar/quitar descarga.
    const sessionTs = log
      ? getLogTimestamp(log)
      : existingLog
      ? getLogTimestamp(existingLog)
      : new Date(`${selectedDate}T23:59:59`).getTime();
    const lastBlockTs = lastBlock.length
      ? Math.max(...lastBlock.map((l) => getLogTimestamp(l)))
      : 0;
    const isLatestWeek = lastBlock.length === 0 || sessionTs >= lastBlockTs;
    return {
      isFirstDayOfNewWeek: !continuesCurrentWeek,
      weekAlreadyDeload: continuesCurrentWeek && isDeloadBlock(lastBlock),
      isLatestWeek,
    };
  })();

  // Sesión de descarga: al editar se conserva el valor del log; al continuar una
  // semana ya de descarga se hereda; al iniciar semana nueva arranca en falso
  // (se marca desde el menú ⋯).
  const [isDeloadSession, setIsDeloadSession] = useState<boolean>(
    () =>
      log?.isDeload ?? existingLog?.isDeload ?? deloadWeekInfo.weekAlreadyDeload
  );
  // Marcar o quitar descarga siempre pide confirmación (afecta a objetivos de
  // series y peso propuesto, y al marcar con datos metidos los borra).
  const [pendingDeload, setPendingDeload] = useState<'mark' | 'unmark' | null>(
    null
  );

  // Editar el descanso por defecto sin salir del registro (opción del ⋯). Es
  // donde de verdad se toca: estás entrenando y se te queda corto.
  const [showTimerModal, setShowTimerModal] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
    duration?: number;
    // Tarjeta breve en el centro (récord, mejora), no cartel al pie.
    centered?: boolean;
    // Solo centrada: el dato grande, su icono y su color (ver Toast).
    headline?: string;
    icon?: React.ComponentProps<typeof Toast>['icon'];
    tone?: React.ComponentProps<typeof Toast>['tone'];
    // Ráfaga de confeti tras la píldora centrada.
    celebrate?: boolean;
    // "Deshacer" de un borrado (serie o entrada de cardio).
    undo?: () => void;
    // Cambia en cada aviso: dos borrados seguidos reinician la cuenta.
    key?: number;
  } | null>(null);
  // El descanso ya no vive aquí: es un singleton (lib/restTimerStore) que
  // sobrevive a salir de esta pantalla. Antes era estado local y la navegación
  // —que desmonta la pantalla— lo mataba junto con su aviso: mirar el
  // Calendario entre serie y serie dejaba el descanso en nada.
  const restTimer = useRestTimer();
  const timerSeconds = useRestSecondsLeft();
  // Solo se pinta en ESTA sesión el descanso que se lanzó desde ella; si viene
  // de otro día (se dejó corriendo y se abrió otro registro), lo enseña la
  // barra flotante y aquí no se mezcla.
  const activeTimerId =
    restTimer && restTimer.dayId === selectedDay.id
      ? restTimer.exerciseId
      : null;
  const { topBarHeight, onTopBarLayout } = useGlassTopBarHeight(insets.top);
  const { bottom: floatingBackBottom, scrollBottomPadding } =
    getFloatingBackButtonMetrics(insets.bottom);
  // El descanso flota al pie, justo encima de "Volver": la MISMA posición que
  // ocupa la barra de descanso cuando se sale de esta pantalla (ver
  // `restBarBottom` en App.tsx), para que el temporizador no salte de sitio al
  // entrar y salir del registro. Aquí conserva su contenido completo.
  const floatingTimerBottom =
    floatingBackBottom + FLOATING_BACK_BUTTON_HEIGHT + 10;
  const showFloatingTimer = !!activeTimerId && timerSeconds > 0;

  // ── Subir y bajar el bloque del descanso ──────────────────────────────────
  //
  // El descanso se posa encima de la lista y tapa justo el ejercicio que estás
  // metiendo. Se puede apartar arrastrándolo en vertical, pero solo dentro del
  // hueco libre: nunca por debajo de su sitio (encima de "Volver") ni por
  // encima del borde inferior de la barra de título. Se recorta en cada render
  // (`timerLift`) porque el tope depende de la altura medida del bloque, que se
  // conoce después del primer pintado.
  const [timerLiftRaw, setTimerLiftRaw] = useState(0);
  const [timerHeight, setTimerHeight] = useState(0);
  const timerMaxLift = Math.max(
    0,
    windowHeight -
      topBarHeight -
      TIMER_DRAG_TOP_GAP -
      timerHeight -
      floatingTimerBottom
  );
  const timerLift = Math.min(timerLiftRaw, timerMaxLift);
  const timerLiftRef = useRef(0);
  timerLiftRef.current = timerLift;
  const timerMaxLiftRef = useRef(0);
  timerMaxLiftRef.current = timerMaxLift;
  const timerDragStart = useRef(0);
  // PanResponder (RN de serie) y no `react-native-gesture-handler`: el pan
  // casero con RNGH ya se colgó en MIUI (ver CONVENTIONS.md) y aquí no hay que
  // competir con ningún scroll horizontal. Solo se queda el gesto si el dedo
  // se mueve en vertical más que el umbral, así que la × y el "+30s" siguen
  // recibiendo sus toques.
  const timerPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        Math.abs(gesture.dy) > TIMER_DRAG_SLOP &&
        Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderGrant: () => {
        timerDragStart.current = timerLiftRef.current;
      },
      onPanResponderMove: (_evt, gesture) => {
        const next = Math.min(
          timerMaxLiftRef.current,
          Math.max(0, timerDragStart.current - gesture.dy)
        );
        setTimerLiftRaw(next);
      },
    })
  ).current;
  // Relleno del bloque: lo YA consumido del descanso, de izquierda a derecha.
  // La mecánica vive en `lib/restFill`, compartida con la barra flotante y la
  // ventanita PiP: el mismo descanso se rellena igual en las tres caras.
  const timerFillStyle = useRestFillStyle(showFloatingTimer);
  const dayAccent = getTrainingAccent({
    emoji: selectedDay.emoji,
    name: selectedDay.name,
  });

  // Descanso por defecto entre series (ajuste de la PERSONA, el mismo que
  // Configuración): el modal lo cambia al momento con flechas.
  const openTimerModal = () => setShowTimerModal(true);

  // Arrancar, alargar y cortar el descanso: la mecánica (cuenta atrás,
  // notificación y ventanita flotante) vive en el store, que es su dueño. Aquí
  // solo se dice CUÁNDO, con los datos del día que lo lanza.
  const stopTimer = () => stopRestTimer();

  const startOrResetTimer = (exerciseId: string, durationSeconds: number) => {
    const exercise = sessionExercises.find((ex) => ex.id === exerciseId);
    // El permiso de notificaciones se pide AQUÍ, al primer descanso, y no al
    // abrir la pantalla: pedido nada más entrar, antes de la primera serie y
    // sin saber que existe el descanso, el diálogo del sistema se deniega.
    // Ahora llega justo cuando el aviso "ha terminado el descanso" va a tener
    // sentido. Es asíncrono y no bloquea el arranque de la cuenta atrás.
    void ensureNotificationPermission();
    startRestTimer({
      seconds: durationSeconds,
      exerciseId,
      exerciseName: exercise?.name || '',
      dayId: selectedDay.id,
      dayName: getDisplayDayName(selectedDay.name),
      routineId: getRoutineIdForDay(),
    });
  };

  const extendTimerBy = (extraSeconds: number) => extendRestTimer(extraSeconds);

  // Pide el permiso una sola vez por sesión de pantalla (el sistema recuerda
  // la respuesta; esto solo evita repetir la consulta en cada serie).
  const permissionAskedRef = useRef(false);
  const ensureNotificationPermission = async () => {
    if (!Notifications || permissionAskedRef.current) return;
    permissionAskedRef.current = true;
    try {
      const permissions = await Notifications.getPermissionsAsync();
      if (permissions.status !== 'granted') {
        await Notifications.requestPermissionsAsync();
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
    }
  };

  // El canal de Android se configura al abrir la pantalla (no pide nada al
  // usuario); el permiso se pide al primer descanso (ver startOrResetTimer).
  useEffect(() => {
    if (!Notifications) return;

    const configureNotifications = async () => {
      try {
        if (Platform.OS === 'android') {
          // Remove previous channels to avoid stale channel settings kept by Android.
          await Notifications.deleteNotificationChannelAsync(
            'rest-timer'
          ).catch(() => undefined);
          await Notifications.deleteNotificationChannelAsync(
            'rest-timer-v2'
          ).catch(() => undefined);
          await Notifications.deleteNotificationChannelAsync(
            'rest-timer-v3'
          ).catch(() => undefined);
          await Notifications.deleteNotificationChannelAsync(
            'rest-timer-v4'
          ).catch(() => undefined);

          await Notifications.setNotificationChannelAsync(
            REST_TIMER_CHANNEL_ID,
            {
              name: 'Rest Timer',
              importance: Notifications.AndroidImportance.MAX,
              vibrationPattern: [0, 300, 150, 300, 150, 300],
              lightColor: theme.colors.primary,
              lockscreenVisibility:
                Notifications.AndroidNotificationVisibility.PUBLIC,
              bypassDnd: true,
              sound: 'default',
            }
          );
        }
      } catch (error) {
        console.error('Error configuring notifications:', error);
      }
    };

    configureNotifications();
  }, []);

  // La cuenta atrás, su final (vibración), su notificación y la ventanita
  // flotante los lleva el store: aquí solo se lee. Y salir de la pantalla YA NO
  // lo mata — mirar el calendario entre serie y serie no es terminar el
  // descanso—: muere al llegar a cero o al pulsar "Saltar", desde la tarjeta o
  // desde la barra flotante que lo acompaña por el resto de la app.

  // Mensaje de "Añadir serie" fallido según la causa real, en vez de un único
  // aviso genérico que confunde cuando el dato tecleado no está vacío.
  const getInvalidAddMessage = (reason: InvalidAddReason): string => {
    switch (reason) {
      case 'negative':
        return t('El peso y las repeticiones no pueden ser negativos');
      case 'too-large':
        return t('Valor demasiado alto (máx. {max}kg / {reps} reps)', {
          max: MAX_SET_WEIGHT_KG,
          reps: MAX_SET_REPS,
        });
      case 'format':
        return t('Valor no válido: usa solo números');
      case 'empty':
      default:
        return t('Rellena primero los datos');
    }
  };

  // Objetivo de series efectivo. En descarga se recorta una serie (3→2, 2→1),
  // nunca por debajo de una; sin descarga es el objetivo tal cual.
  const effectiveTargetSets = (targetSets?: number): number => {
    const base = targetSets ?? 0;
    if (!isDeloadSession || base <= 0) return base;
    return Math.max(1, base - 1);
  };

  // Cuántos ejercicios del día siguen sin alcanzar su objetivo de series (los
  // sin objetivo no cuentan: nunca se dan por "completos"). Sirve para decidir,
  // al terminar un ejercicio, si aún tiene sentido descansar —queda otro por
  // hacer— o ya no —era el último—.
  const countIncompleteExercises = (
    sets: Record<string, ParsedSet[]>
  ): number =>
    sessionExercises.filter((ex) => {
      const target = effectiveTargetSets(ex.targetSets);
      if (target <= 0) return false;
      return planSetCount(sets[ex.id]) < target;
    }).length;

  // ¿Ejercicio hecho? Solo con objetivo y alcanzado: sin objetivo nunca lo está.
  const isExerciseDone = (
    exercise: WorkoutDay['exercises'][number],
    sets: Record<string, ParsedSet[]>
  ): boolean => {
    const target = effectiveTargetSets(exercise.targetSets);
    return target > 0 && planSetCount(sets[exercise.id]) >= target;
  };

  // El primero del día sin hacer: con él se arranca y a él se pasa al
  // completar el elegido. Null si ya no queda ninguno.
  const firstIncomplete = (sets: Record<string, ParsedSet[]>): string | null =>
    sessionExercises.find((ex) => !isExerciseDone(ex, sets))?.id ?? null;

  // Momento de esta sesión, para que los récords se midan solo contra lo
  // anterior (al rellenar un día pasado no cuenta lo que vino después).
  const sessionTimestamp = existingLog
    ? getLogTimestamp(existingLog)
    : combineDateWithTime(selectedDate, sessionCreatedAt);

  // Todas las series previas de cada ejercicio de la sesión, por su identidad
  // (como Progreso por ejercicio): el récord atraviesa rutinas y nombres.
  const previousSetsByExercise = useMemo(() => {
    const keys = new Map(
      selectedDay.exercises.map((ex) => [resolveExerciseKey(ex), ex.id])
    );
    const byId: Record<string, ParsedSet[]> = {};
    state.logs.forEach((l) => {
      if (l.id === sessionLogId || getLogTimestamp(l) >= sessionTimestamp) {
        return;
      }
      l.exercises.forEach((ex) => {
        if (isExtraExerciseLog(ex)) return;
        const id = keys.get(exerciseLogKey(ex, resolveExerciseKey));
        if (!id) return;
        (byId[id] ??= []).push(...loggedSetsOf(ex));
      });
    });
    return byId;
  }, [
    state.logs,
    selectedDay,
    sessionLogId,
    sessionTimestamp,
    resolveExerciseKey,
  ]);

  // ── Ejercicio elegido y subir hasta su panel ──────────────────────────────
  //
  // Los ejercicios van en una ruleta y SIEMPRE hay uno elegido: el que encaja
  // en su marco de oro, cuyo panel de series va DEBAJO, con el mismo borde de
  // oro. Arranca en el primero sin hacer; girar la ruleta o tocar otra casilla
  // lo cambia, y al completar el elegido se pasa al primero de la lista que
  // quede sin hacer. Con el día terminado el panel se queda abierto en el
  // último (para corregir) y debajo sale "Entreno completado".
  // `pickedExerciseId` es lo elegido a mano o por avance; null = el primero
  // sin hacer (ver `selectedExerciseId`, más abajo).
  const [pickedExerciseId, setPickedExerciseId] = useState<string | null>(null);
  // Lo tecleado y sin añadir en el panel de cada ejercicio. El panel se monta
  // de nuevo al cambiar de ejercicio (`key`); sin esto, el peso ajustado para
  // la siguiente serie volvía a lo sugerido al ir a otro y regresar. En un ref:
  // solo se lee al montar el panel.
  const inputDraftsRef = useRef<Record<string, ExerciseInputDraft>>({});
  // Al cambiar de ejercicio la lista baja hasta el panel si no está a la vista
  // (o hasta "Entreno completado" al terminar el día).
  const listRef = useRef<Animated.ScrollView>(null);
  const panelRef = useRef<View>(null);
  // Posición del panel y del remate dentro de la lista (onLayout).
  const cardTopRef = useRef<Record<string, number>>({});
  const [scrollRequest, setScrollRequest] = useState(0);
  const noteCardTop = (key: string) => (e: LayoutChangeEvent) => {
    cardTopRef.current[key] = e.nativeEvent.layout.y;
  };
  // A qué baja la lista al atender la petición: al panel, o al remate si el
  // cambio es por haber terminado el día.
  const scrollTargetRef = useRef<'panel' | 'completed'>('panel');
  const selectExercise = (
    exerciseId: string,
    target: 'panel' | 'completed' = 'panel'
  ) => {
    setPickedExerciseId(exerciseId);
    scrollTargetRef.current = target;
    setScrollRequest((n) => n + 1);
  };
  // Al completar el elegido: al siguiente sin hacer o, si no queda, se queda
  // en él y la lista baja hasta "Entreno completado".
  const advanceFrom = (
    exerciseId: string,
    sets: Record<string, ParsedSet[]>
  ) => {
    const next = firstIncomplete(sets);
    if (next) selectExercise(next);
    else selectExercise(exerciseId, 'completed');
  };

  const recordSetsOf = (exerciseId: string, sets: ParsedSet[]) =>
    getRecordSetIndexes(previousSetsByExercise[exerciseId] ?? [], sets);

  const handleAddSet = (exerciseId: string, set: ParsedSet) => {
    const targetSets = effectiveTargetSets(
      sessionExercises.find((ex) => ex.id === exerciseId)?.targetSets
    );

    const updated = {
      ...exerciseSets,
      [exerciseId]: [...(exerciseSets[exerciseId] || []), set],
    };
    // Corregir un entreno de otro día no es entrenar: su hora no se toca.
    if (!isEditingPastLog) {
      const now = Date.now();
      // Primera serie de la sesión: el cronómetro arranca aquí. Salvo que ya
      // sea otro día (abierta a las 23:55, primera serie a las 00:05): la fecha
      // del log es la de apertura, y su hora (`createdAt`, con la que se agrupa
      // por semanas y se ordena) caería en el día siguiente. Entonces se queda
      // la hora de apertura, como antes.
      const isFirstSet = Object.values(exerciseSets).every(
        (sets) => !sets?.length
      );
      if (isFirstSet && getToday() === originalDate) {
        sessionStartRef.current = now;
      }
      exerciseStampRef.current[exerciseId] = now;
    }
    setExerciseSets(updated);
    autoSaveWorkout(updated);
    // Al cerrar el objetivo se pasa al siguiente; una serie extra (por encima
    // de él) se queda en este ejercicio.
    const completesExercise =
      targetSets > 0 &&
      !set.extra &&
      planSetCount(updated[exerciseId]) === targetSets;
    if (exerciseId === selectedExerciseId && completesExercise) {
      advanceFrom(exerciseId, updated);
    }

    // Al cerrar el ejercicio, su mejora frente a la vez anterior (el dato de
    // su casilla), en la misma píldora y con la misma duración que el récord.
    // Solo si celebra algo: "Sin mejora" tapaba el panel del siguiente justo
    // al saltar a él, y ya se queda en la casilla y en la insignia del panel.
    // Mismas reglas que la casilla: sin descarga, sin adicionales y sin
    // series saltadas (ahí no se compara).
    const trend =
      completesExercise &&
      !isDeloadSession &&
      !isExtraExerciseId(exerciseId) &&
      !updated[exerciseId].some(isSkippedSet)
        ? buildExerciseImprovement(
            updated[exerciseId],
            getComparableExerciseLog(exerciseId)
          )
        : null;
    const trendText = trend?.isImproved
      ? `+${t('{n} % de mejora', {
          n: localizeDecimals(Math.abs(trend.percent).toFixed(1)),
        })}`
      : null;
    const isRecord = recordSetsOf(exerciseId, updated[exerciseId]).has(
      updated[exerciseId].length - 1
    );

    if (isRecord) {
      // Con confeti y algo más de tiempo: es el momento de más subidón del
      // registro. La `key` reinicia aviso y ráfaga si llega otro récord
      // seguido. Si además cierra el ejercicio, la mejora va en la misma
      // tarjeta, debajo (un aviso no pisa al otro).
      setToast({
        headline: t('Récord'),
        message: trendText ?? '',
        icon: 'trophy',
        tone: 'gold',
        type: 'success',
        duration: 2200,
        centered: true,
        celebrate: true,
        key: Date.now(),
      });
    } else if (trend?.isImproved) {
      // La cifra en grande y el rótulo debajo: el dato se lee de un vistazo.
      setToast({
        headline: `+${localizeDecimals(Math.abs(trend.percent).toFixed(1))} %`,
        message: t('de mejora'),
        icon: 'trending-up',
        tone: 'success',
        type: 'success',
        duration: 2200,
        centered: true,
        key: Date.now(),
      });
    }

    // Editando un entreno de otro día: se guarda la serie pero no hay descanso.
    if (isEditingPastLog) return;

    const willReachTarget =
      targetSets > 0 && planSetCount(updated[exerciseId]) >= targetSets;

    if (willReachTarget) {
      // Objetivo alcanzado. Si aún quedan ejercicios por completar en el día, el
      // descanso sigue teniendo sentido (toca pasar al siguiente): se lanza el
      // temporizador, que se pinta BAJO la tarjeta —ya completada—. Si era el
      // último, no hay siguiente serie ni ejercicio: se detiene.
      if (countIncompleteExercises(updated) > 0) {
        void startOrResetTimer(exerciseId, getRestDuration());
      } else {
        void stopTimer();
      }
      return;
    }

    // Activar temporizador solo si aún faltan series por completar.
    void startOrResetTimer(exerciseId, getRestDuration());
  };

  // Quita la serie del índice indicado (la × de su burbuja).
  const handleRemoveSet = (exerciseId: string, index: number) => {
    let updatedSets = (exerciseSets[exerciseId] || []).filter(
      (_, i) => i !== index
    );
    // Borrar todos los vacíos (guiones) del final
    while (updatedSets.length > 0) {
      const lastSet = updatedSets[updatedSets.length - 1];
      if (lastSet.weight === -1 || lastSet.reps === -1) {
        updatedSets = updatedSets.slice(0, -1);
      } else {
        break;
      }
    }

    const before = exerciseSets[exerciseId] || [];
    const updated = { ...exerciseSets, [exerciseId]: updatedSets };
    setExerciseSets(updated);
    autoSaveWorkout(updated);

    // Detener el temporizador si está activo para este ejercicio
    if (activeTimerId === exerciseId) {
      void stopTimer();
    }

    // La × es pequeña y está pegada a la burbuja de al lado: el borrado se
    // puede deshacer (en vez de confirmarse, que encarecería el borrado bueno).
    // Solo si el ejercicio no ha cambiado desde entonces.
    showUndo(t('Serie borrada'), () => {
      const current = exerciseSetsRef.current;
      if (current[exerciseId] !== updatedSets) return;
      const restored = { ...current, [exerciseId]: before };
      setExerciseSets(restored);
      autoSaveRef.current(restored);
    });
  };

  // Aviso "… · Deshacer" de un borrado. Algo más corto que el de por defecto
  // de un aviso con acción: entre series se lee de un vistazo y estorba.
  const showUndo = (message: string, undo: () => void) =>
    setToast({
      message,
      type: 'success',
      undo,
      duration: UNDO_TOAST_MS,
      key: Date.now(),
    });
  // Todas las ejecuciones anteriores de un ejercicio (ordenadas de más reciente
  // a más antigua), respetando el tope temporal al editar un log existente.
  // Salta las semanas de descarga: un deload nunca es la referencia "anterior"
  // (misma regla que la vista de consulta, DetailScreen), así que al empezar una
  // semana normal tras una de descarga la referencia es la anterior al deload.
  //
  // Primero se busca en ESTE día de ESTA rutina (por `exerciseId`, que es
  // distinto en cada rutina). Si no hay nada hecho de verdad —la rutina se
  // estrena, o el día aún no se ha entrenado—, se cae a la última vez que se
  // hizo el mismo ejercicio en CUALQUIER log, por su identidad
  // (lib/exerciseIdentity.ts, como Progreso por ejercicio une el histórico entre
  // rutinas): cambiar de rutina o de nombre no borra la memoria de un press de
  // banca que llevas meses haciendo. Eso se enseña de referencia, pero no se
  // compara (ver `getComparableExerciseLog`).
  const getPreviousExerciseRuns = (exerciseId: string) => {
    const isExtra = isExtraExerciseId(exerciseId);
    // La sesión en curso nunca es su propia referencia (su id ya es estable,
    // esté el log creado o no).
    const currentLogId = sessionLogId;

    // Tope temporal: "anterior" es lo previo a ESTA sesión, no lo más reciente
    // de todo. Al editar un log, o al apuntar un día pasado (Calendario, o
    // cambiando la fecha), lo hecho después no es referencia. El mismo tope que
    // los récords (`sessionTimestamp`).
    const currentLogDate = sessionTimestamp;

    // Ejecuciones de los logs dados que pasen el filtro de ejercicio, sin el
    // log actual, sin los posteriores al editado y sin descargas; de más
    // reciente a más antigua.
    const collectRuns = (
      logs: WorkoutLog[],
      matches: (ex: ExerciseLog) => boolean
    ) =>
      logs
        .filter(
          (log) =>
            log.id !== currentLogId &&
            getLogTimestamp(log) < currentLogDate &&
            !log.isDeload
        )
        .flatMap((log) =>
          log.exercises
            // Lo hecho como adicional no es referencia de los de la rutina; un
            // adicional sí ve todo su historial (ver abajo).
            .filter((ex) => (isExtra || !isExtraExerciseLog(ex)) && matches(ex))
            .map((ex) => ({
              ...ex,
              logDate: log.createdAt,
              logId: log.id,
              logDayId: log.dayId,
            }))
        )
        .sort((a, b) => b.logDate - a.logDate);

    // Un adicional no es de este día: su "anterior" es la última vez que se
    // hizo ESE ejercicio, en la rutina que sea (o como adicional).
    const sameDayRuns = isExtra
      ? []
      : collectRuns(
          state.logs.filter((log) => log.dayId === selectedDay.id),
          (ex) => ex.exerciseId === exerciseId
        );
    if (sameDayRuns.some(hasLoggedSets)) return sameDayRuns;

    const exercise = sessionExercises.find((ex) => ex.id === exerciseId);
    if (!exercise) return sameDayRuns;
    const key = resolveExerciseKey(exercise);
    return collectRuns(
      state.logs,
      (ex) => exerciseLogKey(ex, resolveExerciseKey) === key
    );
  };

  // ¿Ese registro dice algo? Un ejercicio SALTADO se guarda igual que uno hecho
  // (una fila por serie), pero con todas a (-1, -1) —"-" en el rawInput—: existir
  // existe y no aporta nada, así que como "anterior" dejaba la comparación y los
  // placeholders en blanco.
  const hasLoggedSets = (log: ExerciseLog | null): boolean =>
    loggedSetsOf(log).some((s) => !isSkippedSet(s));

  // "Anterior" es la última vez que este ejercicio se hizo DE VERDAD, no la
  // última sesión del día: si la semana pasada se saltó (o se saltó varias
  // seguidas) se retrocede hasta la que sí tiene series. Las semanas de descarga
  // ya quedaron fuera en getPreviousExerciseRuns.
  const getPreviousExerciseLog = (exerciseId: string) =>
    getPreviousExerciseRuns(exerciseId).find(hasLoggedSets) || null;

  // Con qué se mide la mejora: la vez anterior de ESTE día. La base de un día es
  // su primera ejecución, sea la semana que sea; lo hecho en otra rutina o en
  // otro día solo sirve de referencia (otro plan, otras series y otras reps).
  const getComparableExerciseLog = (exerciseId: string) => {
    const previous = getPreviousExerciseLog(exerciseId);
    return previous?.logDayId === selectedDay.id ? previous : null;
  };

  // De dónde viene la referencia que se enseña cuando NO es de este día: el
  // nombre del día si es de esta misma rutina, o "Rutina · Día" si es de otra
  // (la que se borró queda como "otra rutina"). Null si es de este día.
  const getReferenceSource = (
    reference: { logId: string; logDayId: string } | null
  ): string | null => {
    if (!reference || reference.logDayId === selectedDay.id) return null;
    const refLog = state.logs.find((l) => l.id === reference.logId);
    const day = findDayInRoutines(state.routines, reference.logDayId);
    const dayName = day ? getDisplayDayName(day.name) : '';
    if (refLog?.routineId === getRoutineIdForDay()) return dayName || null;
    const routineName = state.routines.find((r) => r.id === refLog?.routineId)
      ?.name;
    if (!routineName) return t('otra rutina');
    return dayName ? `${routineName} · ${dayName}` : routineName;
  };

  // ¿Tiene el log algún peso real (>0)? Las series a peso corporal (weight -1)
  // o vacías no sirven para calcular el peso de descarga.
  const hasUsableWeight = (log: ExerciseLog | null): boolean =>
    loggedSetsOf(log).some((s) => s.weight > 0);

  // Base para el peso sugerido en descarga: la última semana en que este
  // ejercicio se hizo con peso real, no necesariamente la inmediatamente
  // anterior (que pudo saltarse o hacerse sin carga).
  const getPreviousWeightLog = (exerciseId: string): ExerciseLog | null =>
    getPreviousExerciseRuns(exerciseId).find(hasUsableWeight) || null;

  const buildExerciseImprovement = (
    currentSets: ParsedSet[],
    previousLog: ExerciseLog | null
  ): { isImproved: boolean; percent: number } | null => {
    if (!previousLog) return null;
    // Sin ninguna serie válida todavía no hay nada que comparar: un ejercicio
    // que no se ha hecho salía en −100% en vez de quedarse sin dato.
    if (!currentSets.some((set) => set.reps > 0)) return null;

    const currentScore = getTotalSetsStrengthScore(currentSets);
    const previousScore = getTotalSetsStrengthScore(
      previousLog.parsedSets || []
    );
    const improvement = buildImprovementFromStrengthScores(
      currentScore,
      previousScore
    );
    // Lo que a un decimal se leería "0,0 %" no es mejora.
    return improvement && improvement.percent < MIN_SHOWN_IMPROVEMENT_PERCENT
      ? { ...improvement, isImproved: false }
      : improvement;
  };

  const handleFinishExercise = (exerciseId: string) => {
    const targetSets = effectiveTargetSets(
      sessionExercises.find((ex) => ex.id === exerciseId)?.targetSets
    );
    if (targetSets > 0) {
      // Rellenar con guiones cada serie que falte para alcanzar el objetivo
      const currentSets = exerciseSets[exerciseId] || [];
      const setsToAdd = targetSets - planSetCount(currentSets);
      let finalSets = exerciseSets;

      if (setsToAdd > 0) {
        const filledSets = [...currentSets];
        for (let i = 0; i < setsToAdd; i++) {
          filledSets.push({ weight: -1, reps: -1 });
        }
        finalSets = { ...exerciseSets, [exerciseId]: filledSets };
        setExerciseSets(finalSets);
        autoSaveWorkout(finalSets);
        const wasSelected = exerciseId === selectedExerciseId;
        if (wasSelected) advanceFrom(exerciseId, finalSets);
        // El ⋯ está pegado a la cabecera del panel: saltar por error se deshace
        // de un toque, como borrar una serie (si el ejercicio no ha cambiado).
        showUndo(t('Ejercicio saltado'), () => {
          const current = exerciseSetsRef.current;
          if (current[exerciseId] !== filledSets) return;
          const restored = { ...current, [exerciseId]: currentSets };
          setExerciseSets(restored);
          autoSaveRef.current(restored);
          if (wasSelected) selectExercise(exerciseId);
        });
      }

      // Saltar NO es descansar: el ejercicio se cierra porque no se va a hacer
      // (o no se va a terminar), así que no se lanza descanso ninguno y el que
      // estuviera corriendo por ESTE ejercicio se detiene. Antes, saltar un
      // ejercicio sin tocarlo dejaba 2:30 de cuenta atrás por un esfuerzo que
      // nunca existió. Si el salto cierra el día, se corta también el que
      // viniera de otro ejercicio (y se quita el aviso que ya sonó): ya no hay
      // siguiente serie que avisar. El descanso de OTRO día no se toca.
      const closesDay = countIncompleteExercises(finalSets) === 0;
      if (
        activeTimerId === exerciseId ||
        (closesDay && (!restTimer || !!activeTimerId))
      ) {
        void stopTimer();
      }
    }
  };

  // Construye el WorkoutLog a partir de las series indicadas (reutilizado por
  // el auto-guardado y por el guardado manual). `isDeload` se puede forzar al
  // alternar el modo descarga (el estado aún no se ha propagado en ese tick).
  const buildWorkoutLog = (
    sets: Record<string, ParsedSet[]>,
    isDeloadValue: boolean = isDeloadSession
  ): WorkoutLog => {
    // Los adicionales, del ref: pueden haberse añadido en este mismo tick.
    const exerciseLogs: ExerciseLog[] = [
      ...selectedDay.exercises,
      ...extraExercisesRef.current,
    ].map((ex) => {
      const exSets = sets[ex.id] || [];
      const rawInput = formatSeriesString(exSets);

      return {
        id: exerciseLogIdFor(ex.id),
        exerciseId: ex.id,
        exerciseName: ex.name,
        // El ejercicio del catálogo identifica el apunte en el historial; el
        // nombre es solo su etiqueta (ver lib/exerciseIdentity.ts).
        catalogId: ex.catalogId,
        order: ex.order,
        rawInput,
        parsedSets: exSets,
        // La nota vieja de este entreno, intacta (la de ahora es de la rutina).
        notes: legacyExerciseNotes[ex.id],
        // Hora de su última serie; sin series, la del inicio de la sesión.
        timestamp: exerciseStampRef.current[ex.id] ?? sessionStartRef.current,
      };
    });

    // Una entrada por esfuerzo (como las series); sin entradas no hay cardio.
    const cardioLog: CardioLog | undefined = cardioEntries.length
      ? {
          ...cardioLogFromEntries(
            sessionCardioId,
            cardioEntries,
            sessionCardioKept.notes
          ),
          distance: sessionCardioKept.distance,
          pace: sessionCardioKept.pace,
        }
      : undefined;

    // Al reasignar la fecha hay que mover también `createdAt`: es con lo que se
    // ordenan y agrupan las semanas (getLogTimestamp lo prioriza). Se conserva
    // la hora del log y se cambia solo el día; si la fecha no cambia, intacto.
    const createdAt =
      selectedDate === originalDate
        ? sessionStartRef.current
        : combineDateWithTime(selectedDate, sessionStartRef.current);

    return {
      id: sessionLogId,
      routineId: getRoutineIdForDay(),
      dayId: selectedDay.id,
      date: selectedDate,
      // Con la fecha cambiada, las horas de los ejercicios se mueven lo mismo
      // que createdAt (si no, el Detalle no daría duración).
      exercises: shiftExerciseTimestamps(
        exerciseLogs,
        createdAt - sessionStartRef.current
      ),
      cardio: cardioLog,
      createdAt,
      updatedAt: Date.now(),
      // Marca de "este entreno abre semana" (la pone y la quita mover el día
      // entre semanas desde el detalle, ver lib/weeks.ts): se conserva tanto al
      // editar como al continuar el entreno de hoy.
      startsNewWeek:
        log?.startsNewWeek ??
        existingLog?.startsNewWeek ??
        (startsNewWeek || undefined),
      cardioOnly: log?.cardioOnly ?? (cardioOnly || undefined),
      // Semana de descarga: se marca este día para que el bloque entero cuente
      // como descarga (ver isDeloadBlock).
      isDeload: isDeloadValue || undefined,
      // Nota de la sesión (el contexto del día). Se guarda con el resto: no
      // tiene botón propio, igual que las series y el cardio.
      notes: sessionNote.trim() || undefined,
    };
  };

  // Persiste el log de la sesión. Siempre el MISMO id (`sessionLogId`): se crea
  // en el primer guardado y a partir de ahí se actualiza en el sitio, así que el
  // autoguardado nunca puede dejar un segundo entreno del mismo día suelto.
  const persistWorkoutLog = (workoutLog: WorkoutLog) => {
    if (sessionLogExistsRef.current) {
      dispatch({ type: 'UPDATE_WORKOUT_LOG', payload: workoutLog });
      return;
    }

    sessionLogExistsRef.current = true;
    dispatch({ type: 'ADD_WORKOUT_LOG', payload: workoutLog });
  };

  const autoSaveWorkout = (
    sets: Record<string, ParsedSet[]>,
    isDeloadValue: boolean = isDeloadSession
  ) => {
    try {
      persistWorkoutLog(buildWorkoutLog(sets, isDeloadValue));
      savedSessionNoteRef.current = sessionNote.trim();
    } catch (error) {
      console.error('Error auto-saving workout:', error);
    }
  };
  // La versión de este render, para quien guarda desde un aviso viejo
  // ("Deshacer"): así guarda con las notas y el cardio de ahora.
  const autoSaveRef = useRef(autoSaveWorkout);
  autoSaveRef.current = autoSaveWorkout;

  // Hay series ya insertadas en esta sesión (lo que se borraría al pasar a
  // descarga, porque cambian los objetivos de series y el peso propuesto).
  const hasInsertedData = Object.values(exerciseSets).some(
    (arr) => arr.length > 0
  );

  // Alterna el modo descarga. Al activarlo con datos ya metidos se limpian (los
  // pide el flujo de descarga: menos series y peso más ligero). Al quitarlo se
  // conserva lo insertado.
  const applyDeload = (next: boolean, clearData: boolean) => {
    const sets = clearData
      ? sessionExercises.reduce(
          (acc, ex) => ({ ...acc, [ex.id]: [] }),
          {} as Record<string, ParsedSet[]>
        )
      : exerciseSets;
    if (clearData) {
      setExerciseSets(sets);
      // Sin datos se vuelve a empezar por el primero, con lo sugerido de
      // descarga en las casillas (no lo tecleado antes).
      setPickedExerciseId(null);
      inputDraftsRef.current = {};
    }
    setIsDeloadSession(next);
    // Persistir solo si ya existe un log (creado por el autoguardado o editado):
    // en una sesión nueva y vacía basta con el estado, se guardará al añadir.
    if (log || existingLog || hasInsertedData) {
      autoSaveWorkout(sets, next);
    }
  };

  const handleToggleDeload = () => {
    setPendingDeload(isDeloadSession ? 'unmark' : 'mark');
  };

  // Las series se autoguardan al añadirlas/borrarlas, pero el cardio y la nota
  // de la sesión no persisten al teclearse: sin esto, salir con "Volver" tras
  // escribir un cardio o una nota los perdería. Se vuelca el estado en cuanto
  // cambian (si ya hay algo que guardar), de modo que salir por cualquier vía es
  // seguro. Las notas de los ejercicios van aparte, a la rutina.
  const hasSessionToSave = () =>
    !!(
      log ||
      existingLog ||
      hasInsertedData ||
      cardioEntries.length ||
      sessionNote.trim()
    );
  const cardioNotesMountedRef = useRef(false);
  useEffect(() => {
    if (!cardioNotesMountedRef.current) {
      cardioNotesMountedRef.current = true;
      return;
    }
    if (hasSessionToSave()) autoSaveWorkout(exerciseSets);
    // Solo depende del cardio a propósito: las series ya persisten por su
    // cuenta y añadir exerciseSets aquí duplicaría el guardado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardioEntries]);
  // La nota de la sesión, con pausa (ver `savedSessionNoteRef`).
  flushSessionNoteRef.current = () => {
    if (sessionNote.trim() === savedSessionNoteRef.current) return;
    if (hasSessionToSave()) autoSaveWorkout(exerciseSets);
  };
  const sessionNoteMountedRef = useRef(false);
  useEffect(() => {
    if (!sessionNoteMountedRef.current) {
      sessionNoteMountedRef.current = true;
      return;
    }
    const timer = setTimeout(
      () => flushSessionNoteRef.current(),
      NOTE_SAVE_DELAY_MS
    );
    return () => clearTimeout(timer);
  }, [sessionNote]);

  // Fecha del subtítulo: la misma forma que el historial y el Detalle.
  const getSubtitleDate = (): string => weekdayDayMonth(selectedDate);

  // Duración de la sesión junto a la fecha, la misma que da el Detalle (del
  // inicio a la última serie): el día de hoy se abre aquí y no en el Detalle,
  // así que sin esto no se veía en ningún sitio. Se recalcula al apuntar cada
  // serie (las horas viven en un ref, pero añadir una serie re-renderiza).
  const sessionMinutes = cardioOnly
    ? 0
    : sessionDurationMinutes(
        sessionStartRef.current,
        Object.values(exerciseStampRef.current)
      );
  const sessionDuration =
    sessionMinutes > 0 ? formatWorkoutDuration(sessionMinutes) : null;

  // Resumen del remate "Entreno completado": duración, series hechas (sin las
  // saltadas) y récords de hoy ("52 min · 18 series · 2 récords").
  const completedSummary = (): string => {
    let sets = 0;
    let records = 0;
    sessionExercises.forEach((ex) => {
      const exSets = exerciseSets[ex.id] || [];
      sets += exSets.filter((set) => !isSkippedSet(set)).length;
      records += recordSetsOf(ex.id, exSets).size;
    });
    return [
      // formatWorkoutDuration da { value, unit }, no texto.
      sessionDuration && `${sessionDuration.value} ${sessionDuration.unit}`,
      sets === 1 ? t('1 serie') : t('{n} series', { n: sets }),
      records > 0
        ? records === 1
          ? t('1 récord')
          : t('{n} récords', { n: records })
        : null,
    ]
      .filter(Boolean)
      .join(' · ');
  };

  // Clave de día (dayNumber) para agrupar semanas, igual que Inicio.
  const dayNumberForLog = (l: WorkoutLog): number | undefined =>
    findDayInRoutines(state.routines, l.dayId)?.dayNumber;

  // ¿Poner el entreno en `date` descoloca las semanas? (ver
  // `dateAssignmentConflict`, el mismo aviso que da el Detalle).
  const dateConflict = (date: string): 'split' | 'lone' | null => {
    const routineId = getRoutineIdForDay();
    const movedLog: WorkoutLog = {
      ...(log || existingLog || ({ id: sessionLogId } as WorkoutLog)),
      dayId: selectedDay.id,
    };
    return dateAssignmentConflict(
      state.logs.filter((l) => l.routineId === routineId),
      movedLog,
      combineDateWithTime(date, log?.createdAt || Date.now()),
      dayNumberForLog,
      state.routines.find((r) => r.id === routineId)?.days.length ?? 0
    );
  };

  const applyChosenDate = (date: string) => {
    setShowDatePicker(false);
    if (date === selectedDate) return;
    const reason = dateConflict(date);
    if (reason) {
      setPendingDate({ date, reason });
      return;
    }
    setSelectedDate(date);
  };

  // Entreno olvidado abierto desde el Calendario: la fecha ya viene puesta, así
  // que el aviso se da al entrar, antes de meter nada.
  useEffect(() => {
    if (!initialDate) return;
    const reason = dateConflict(initialDate);
    if (reason) setPendingDate({ date: initialDate, reason, initial: true });
    // Solo al montar: la fecha inicial no cambia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fija un GIF del catálogo al ejercicio de la rutina (botón "Asignar" del
  // buscador). Se guarda en la rutina, no en el log, para que el play quede
  // directo la próxima vez y viaje al compartir.
  const handleAssignGif = (exerciseId: string, catalogId: string) => {
    if (isExtraExerciseId(exerciseId)) {
      setExtraExercises(
        extraExercisesRef.current.map((ex) =>
          ex.id === exerciseId ? { ...ex, catalogId } : ex
        )
      );
      if (sessionLogExistsRef.current) autoSaveWorkout(exerciseSets);
      setToast({
        message: t('GIF asignado al ejercicio'),
        type: 'success',
        duration: 2000,
      });
      return;
    }
    const routineId = getRoutineIdForDay();
    const routine = state.routines.find((r) => r.id === routineId);
    const day = routine?.days.find((d) => d.id === selectedDay.id);
    if (!routine || !day) return;
    dispatch({
      type: 'UPDATE_DAY',
      payload: {
        routineId,
        dayId: day.id,
        day: withExerciseCatalogId(day, exerciseId, catalogId),
      },
    });
    setToast({
      message: t('GIF asignado al ejercicio'),
      type: 'success',
      duration: 2000,
    });
  };

  // catalogId VIVO del ejercicio (refleja una asignación recién hecha sin salir).
  const liveDay = state.routines
    .flatMap((r) => r.days)
    .find((d) => d.id === selectedDay.id);
  const liveCatalogId = (exerciseId: string): string | undefined =>
    liveDay?.exercises.find((ex) => ex.id === exerciseId)?.catalogId;

  // "+" de la ruleta: el popup de añadir ejercicio de la rutina. Al cerrarlo
  // con nombre, el adicional entra al final y se lleva al marco.
  const commitExtraDraft = () => {
    const draft = extraDraft;
    setExtraDraft(null);
    if (!draft || !draft.name.trim()) return;
    const targetReps = buildTargetReps(draft);
    const exercise: WorkoutExercise = {
      id: makeExtraExerciseId(draft.sets, targetReps),
      name: draft.name.trim(),
      order:
        selectedDay.exercises.length + extraExercisesRef.current.length + 1,
      targetSets: draft.sets,
      targetReps,
      catalogId: draft.catalogId,
    };
    setExtraExercises([...extraExercisesRef.current, exercise]);
    const sets = { ...exerciseSetsRef.current, [exercise.id]: [] };
    setExerciseSets(sets);
    // Con el entreno ya guardado, el adicional se guarda ya (si no, al salir
    // sin meterle series se perdería); si no, entra con la primera serie.
    if (sessionLogExistsRef.current) autoSaveWorkout(sets);
    selectExercise(exercise.id);
  };

  // ¿Está todo el día hecho? Solo cuenta si se ha metido algo: un día cuyos
  // ejercicios no tienen objetivo daría cero incompletos sin haber empezado.
  const allExercisesDone =
    !cardioOnly &&
    sessionExercises.length > 0 &&
    hasInsertedData &&
    countIncompleteExercises(exerciseSets) === 0;

  // Retos e insignias no cuentan este entreno hasta que el día está terminado:
  // todos los ejercicios completos o salir del registro. Si no, se recalculaban
  // con cada serie autoguardada y saltaba un "reto superado" a mitad de sesión.
  // Corregir un entreno de otro día no es entrenar: ese no se aparta (lo que ya
  // ganó no debe desaparecer mientras se edita).
  useEffect(() => {
    if (isEditingPastLog) return;
    setOpenWorkoutLog(allExercisesDone ? null : sessionLogId);
  }, [isEditingPastLog, allExercisesDone, sessionLogId]);
  useEffect(() => () => setOpenWorkoutLog(null), []);

  // Retos que ha movido ESTA sesión (de fuerza en la tarjeta de completado; de
  // cardio bajo lo apuntado):
  // los de antes (sin ella) contra los de ahora. Si la sesión abre semana, la
  // ventana es otra y lo de antes cuenta como cero.
  const bodyWeight = useBodyWeight();
  // Cardio: lo de la última vez en cada disciplina (sugerido al elegirla) y el
  // peso con el que se estiman las kcal del popup.
  const lastCardioEntries = useMemo(
    () => (cardioOnly ? lastCardioEntryByDiscipline(state.logs) : {}),
    [cardioOnly, state.logs]
  );
  // Disciplinas propias recientes: casilla con su nombre tras las fijas.
  const customCardioDisciplines = useMemo(
    () => (cardioOnly ? recentCustomDisciplines(state.logs) : []),
    [cardioOnly, state.logs]
  );
  // En cardio, los retos de cardio en cuanto hay algo apuntado (se autoguarda
  // al meterlo): no hay "día terminado" que esperar.
  const hasCardioInput = cardioOnly && cardioEntries.length > 0;
  const sessionChallenges = useMemo(() => {
    if (!allExercisesDone && !hasCardioInput) return null;
    const category = cardioOnly ? 'cardio' : 'strength';
    const input = {
      routines: state.routines,
      activeRoutineId: state.activeRoutineId,
      weight: bodyWeight,
    };
    const ofSession = (logs: WorkoutLog[]) =>
      computeChallenges({ ...input, logs }).filter(
        (c) => c.category === category
      );
    const before = ofSession(state.logs.filter((l) => l.id !== sessionLogId));
    const after = ofSession(state.logs);
    const advanced = after.filter((c) => {
      const prev = before.find(
        (b) => b.id === c.id && b.periodKey === c.periodKey
      );
      return c.current > (prev?.current ?? 0);
    });
    return { all: after, advanced };
  }, [
    allExercisesDone,
    hasCardioInput,
    cardioOnly,
    state.logs,
    state.routines,
    state.activeRoutineId,
    bodyWeight,
    sessionLogId,
  ]);
  const [showChallenges, setShowChallenges] = useState(false);

  // Los retos que ha movido la sesión, pulsables hacia la lista de la semana.
  // Lo comparten el remate de fuerza y el registro de cardio.
  const renderSessionChallenges = () =>
    sessionChallenges?.advanced.length ? (
      <Pressable
        style={({ pressed }) => [
          styles.completedChallenges,
          pressed && styles.buttonPressed,
        ]}
        onPress={() => setShowChallenges(true)}
        accessibilityRole="button"
        accessibilityLabel={sessionChallenges.advanced
          .map((c) => `${c.name}. ${challengeProgressLabel(c, true)}`)
          .join('. ')}
        accessibilityHint={t('Ver los retos de la semana')}
      >
        {sessionChallenges.advanced.map((c) => (
          <View key={c.id} style={styles.completedChallengeRow}>
            <MaterialCommunityIcons
              name={
                (c.done ? 'check-circle' : c.icon) as React.ComponentProps<
                  typeof MaterialCommunityIcons
                >['name']
              }
              size={16}
              color={c.done ? theme.colors.success : theme.colors.primary}
            />
            <Text style={styles.completedChallengeName} numberOfLines={1}>
              {c.name}
            </Text>
            <Text style={styles.completedChallengeValue}>
              {challengeProgressLabel(c, true)}
            </Text>
          </View>
        ))}
      </Pressable>
    ) : null;

  // Ejercicio cuyo panel se pinta bajo la ruleta: el elegido (a mano o al
  // completar el anterior) o, si no hay, el primero sin hacer. Al abrir un día
  // ya terminado, el primero: la ruleta siempre tiene uno en el marco.
  const selectedExerciseId =
    pickedExerciseId &&
    sessionExercises.some((ex) => ex.id === pickedExerciseId)
      ? pickedExerciseId
      : firstIncomplete(exerciseSets) ?? sessionExercises[0]?.id ?? null;
  const selectedExercise = sessionExercises.find(
    (ex) => ex.id === selectedExerciseId
  );

  // Sentido de la transición del panel, decidido en el MISMO render en que
  // cambia el ejercicio (antes de montar el nuevo). Al abrir la pantalla no
  // hay transición: el panel ya está.
  const [panelSwap, setPanelSwap] = useState<{
    id: string | null;
    dir: 1 | -1;
    animate: boolean;
  }>({ id: selectedExerciseId, dir: 1, animate: false });
  if (panelSwap.id !== selectedExerciseId) {
    const indexOf = (id: string | null) =>
      sessionExercises.findIndex((ex) => ex.id === id);
    setPanelSwap({
      id: selectedExerciseId,
      dir: indexOf(selectedExerciseId) >= indexOf(panelSwap.id) ? 1 : -1,
      animate: panelSwap.id !== null,
    });
  }

  // Atiende la petición de desplazar (ver `listRef`): espera a que el panel
  // nuevo se pinte y, si no se ve (o se ve muy abajo), lo deja bajo la barra.
  // Con el día terminado va hasta "Entreno completado".
  useEffect(() => {
    if (!scrollRequest) return;
    const scrollToCard = (key: string) => {
      const top = cardTopRef.current[key];
      if (top == null) return;
      listRef.current?.scrollTo({
        y: Math.max(0, top - topBarHeight - GLASS_TOP_BAR_CONTENT_GAP),
        animated: true,
      });
    };
    const timer = setTimeout(() => {
      if (scrollTargetRef.current === 'completed') {
        if (allExercisesDone) scrollToCard(COMPLETED_CARD_KEY);
        return;
      }
      if (!selectedExerciseId) return;
      panelRef.current?.measureInWindow((_x, y) => {
        if (y >= topBarHeight && y <= windowHeight * PANEL_VISIBLE_RATIO) {
          return;
        }
        scrollToCard(PANEL_KEY);
      });
    }, SCROLL_SETTLE_MS);
    return () => clearTimeout(timer);
    // Solo la petición: el resto se lee tal como está al atenderla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollRequest]);

  // "Añadir nota de la sesión": la tarjeta sale al pie de la lista, así que se
  // baja hasta ella y se deja lista para escribir.
  useEffect(() => {
    if (!sessionNoteFocusRequest) return;
    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
      sessionNoteInputRef.current?.focus();
    }, SCROLL_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [sessionNoteFocusRequest]);

  // Contenido del temporizador de descanso (cuenta atrás + acciones). Antes se
  // inyectaba dentro de la tarjeta del ejercicio (o debajo, si ya estaba
  // completa), así que se movía por la lista y desaparecía al hacer scroll;
  // ahora va en un bloque flotante que se posa sobre ella (`floatingTimer`).
  // Una sola fila centrada: asa de arrastre, cuenta atrás y "+30s", con la × de
  // cerrar —grande— en la esquina del bloque, y encima un rótulo pequeño que
  // dice qué se espera (siguiente serie o siguiente ejercicio). Lo que queda de
  // descanso lo pinta el RELLENO de la tarjeta, que la cruza de izquierda a
  // derecha.
  // ¿El descanso es antes de otra serie del mismo ejercicio o antes del
  // siguiente? Lo dice si el ejercicio que lo lanzó ya tiene todas sus series.
  const restExercise = sessionExercises.find((ex) => ex.id === activeTimerId);
  const restTarget = effectiveTargetSets(restExercise?.targetSets);
  const restBeforeNextExercise =
    restTarget > 0 &&
    planSetCount(exerciseSets[activeTimerId ?? '']) >= restTarget;

  const renderRestTimerContent = () => (
    <>
      {/* Asa de arrastre: el bloque se aparta arrastrándolo en vertical, y
          sin ella nada lo decía (AGENTS: nada escondido tras un
          gesto). Barra "grabber" como la de las hojas inferiores: el icono
          de 18 px apenas se veía. Solo pinta: el gesto es de todo el bloque. */}
      <View style={styles.timerHandle} pointerEvents="none">
        <View style={styles.timerHandleBar} />
      </View>
      {/* Qué se está esperando: sin él, el bloque era un número suelto. */}
      <Text style={styles.timerCaption} numberOfLines={1}>
        {restBeforeNextExercise
          ? t('Tiempo hasta el siguiente ejercicio')
          : t('Tiempo hasta la siguiente serie')}
      </Text>
      {/* Cerrar el descanso: en la esquina del bloque, como la × que cierra
          cualquier cosa. Fuera de la fila para no robarle sitio al reloj. */}
      <Pressable
        style={({ pressed }) => [
          styles.timerCloseButton,
          pressed && styles.timerActionButtonPressed,
        ]}
        onPress={() => {
          void stopTimer();
        }}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={t('Saltar descanso')}
      >
        {/* Disco lleno con la × recortada, EXACTAMENTE la de las series
            metidas (misma tinta `white`): misma marca de "quitar esto" en toda
            la tarjeta. */}
        <MaterialCommunityIcons
          name="close-circle"
          size={TIMER_CLOSE_SIZE}
          color={GLASS_BACK_BUTTON_TEXT}
        />
      </Pressable>
      <View style={styles.timerRow}>
        <Text style={styles.timerText} maxFontSizeMultiplier={1.2}>
          {formatRestTime(timerSeconds)}
        </Text>
        {/* Acción VISIBLE (nada escondido tras un gesto): alargar el descanso.
            En oro, el color de lo que se pulsa: es el único control del bloque
            con el que se hace algo (la × solo cierra). */}
        <Pressable
          style={({ pressed }) => [
            styles.timerActionButton,
            pressed && styles.timerActionButtonPressed,
          ]}
          onPress={() => {
            void extendTimerBy(30);
          }}
          accessibilityRole="button"
          accessibilityLabel={t('Añadir 30 segundos')}
        >
          <MaterialCommunityIcons
            name="plus"
            size={18}
            color={theme.colors.onGold}
          />
          <Text style={styles.timerActionText} numberOfLines={1}>
            30s
          </Text>
        </Pressable>
      </View>
    </>
  );

  return (
    <View style={styles.container}>
      <StatusBar
        style={theme.statusBarStyle}
        translucent
        backgroundColor="transparent"
      />

      <StretchScrollView
        ref={listRef}
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: topBarHeight + GLASS_TOP_BAR_CONTENT_GAP,
            paddingBottom: scrollBottomPadding,
          },
        ]}
        showsVerticalScrollIndicator={false}
        // Con el teclado abierto, el toque en "Añadir serie" (o en las
        // flechas) llega al botón: sin esto, el primero solo cerraba el
        // teclado y había que volver a pulsar.
        keyboardShouldPersistTaps="handled"
      >
        {/* La vista entra YA (barra, fondo, volver) y las tarjetas un frame
            después: ver `contentReady`. */}
        {!contentReady ? (
          <ActivityIndicator
            style={styles.contentLoading}
            color={theme.colors.primary}
          />
        ) : (
          <>
            {/* Los ejercicios en casillas (el mismo dibujo que la ficha de la
            rutina), en una tira que se desliza en horizontal: se elige uno con
            un toque y su panel sale debajo, enlazado por el mismo borde de
            oro. El GIF se reproduce desde la casilla elegida (su play). */}
            {sessionExercises.length > 0 && (
              <View style={styles.exerciseGrid}>
                <ExerciseTileGrid
                  exercises={sessionExercises.map((exercise) => ({
                    id: exercise.id,
                    name: exercise.name,
                    catalogId: liveCatalogId(exercise.id) ?? exercise.catalogId,
                    targetSets: effectiveTargetSets(exercise.targetSets),
                    targetReps: exercise.targetReps,
                    extra: isExtraExerciseId(exercise.id),
                  }))}
                  accent={dayAccent}
                  selection={{
                    selectedId: selectedExerciseId,
                    inset: SCROLL_SIDE_PADDING,
                    onAssignGif: handleAssignGif,
                    onSelect: (id) => selectExercise(id),
                    onAdd: () => setExtraDraft(createEmptyExercise()),
                    progressOf: (id) => {
                      const exercise = sessionExercises.find(
                        (ex) => ex.id === id
                      );
                      const sets = exerciseSets[id] || [];
                      const completed =
                        !!exercise && isExerciseDone(exercise, exerciseSets);
                      return {
                        // Las saltadas (—) no cuentan como hechas, ni las
                        // extra (van por encima del objetivo).
                        done: sets.filter((s) => !isSkippedSet(s) && !s.extra)
                          .length,
                        hasNote:
                          !!exercise && !!getExerciseNote(exercise).trim(),
                        target: effectiveTargetSets(exercise?.targetSets),
                        completed,
                        trend:
                          // Un adicional ve su anterior, pero no puntúa mejora.
                          completed &&
                          !isDeloadSession &&
                          !isExtraExerciseId(id)
                            ? buildExerciseImprovement(
                                sets,
                                getComparableExerciseLog(id)
                              )
                            : null,
                      };
                    },
                  }}
                />
                <ExerciseEditorModal
                  visible={!!extraDraft}
                  exercise={extraDraft}
                  accent={theme.colors.primaryLine}
                  onChange={(changes) =>
                    setExtraDraft((draft) =>
                      draft ? { ...draft, ...changes } : draft
                    )
                  }
                  onDone={commitExtraDraft}
                />
              </View>
            )}

            {/* Panel del ejercicio elegido: el mismo campo de siempre, fijo
            abierto. `key` por ejercicio: lo tecleado y el cronómetro son de
            ESE ejercicio y no pasan al siguiente. */}
            {selectedExercise &&
              (() => {
                const exercise = selectedExercise;
                const previousLog = getPreviousExerciseLog(exercise.id);
                const comparableLog = getComparableExerciseLog(exercise.id);
                const currentSets = exerciseSets[exercise.id] || [];
                const improvement = buildExerciseImprovement(
                  currentSets,
                  comparableLog
                );
                // En descarga el peso sugerido se calcula sobre la última
                // semana con carga real: si la anterior no tiene peso en este
                // ejercicio, se retrocede hasta la que sí lo tuvo. (En descarga
                // la comparación "Anterior" no se muestra, así que reusar este
                // log como previousLog solo afecta al peso propuesto.)
                const previousLogForField =
                  isDeloadSession && !hasUsableWeight(previousLog)
                    ? getPreviousWeightLog(exercise.id)
                    : previousLog;
                return (
                  <View
                    ref={panelRef}
                    collapsable={false}
                    onLayout={noteCardTop(PANEL_KEY)}
                  >
                    {/* `skipExiting`, con la `key` en él: al cambiar de
                      ejercicio el panel viejo se va ENTERO y al instante. Sin
                      esto sus bloques ("Anterior", la nota…) hacían su propio
                      fundido de salida encima del nuevo: textos dobles. */}
                    <LayoutAnimationConfig skipExiting key={exercise.id}>
                      <ExerciseInputField
                        extra={isExtraExerciseId(exercise.id)}
                        contentEntering={
                          panelSwap.animate
                            ? makePanelContentEntering(panelSwap.dir)
                            : undefined
                        }
                        target={{
                          sets: effectiveTargetSets(exercise.targetSets),
                          reps: exercise.targetReps,
                        }}
                        deload={isDeloadSession}
                        barbell={isBarbellEquipment(
                          getCatalogExercise(exercise.catalogId)?.equipment
                        )}
                        addedSets={currentSets}
                        recordSetIndexes={recordSetsOf(
                          exercise.id,
                          currentSets
                        )}
                        weightStep={weightStepFromHistory(
                          [
                            ...(previousSetsByExercise[exercise.id] ?? []),
                            ...currentSets,
                          ].map((s) => s.weight)
                        )}
                        onAddSet={(set: ParsedSet) =>
                          handleAddSet(exercise.id, set)
                        }
                        onInvalidAdd={(reason) =>
                          setToast({
                            message: getInvalidAddMessage(reason),
                            type: 'error',
                            duration: 2000,
                          })
                        }
                        onRemoveSet={(index) =>
                          handleRemoveSet(exercise.id, index)
                        }
                        onFinishExercise={() =>
                          handleFinishExercise(exercise.id)
                        }
                        onNotesChange={(text) =>
                          handleExerciseNoteChange(exercise, text)
                        }
                        notes={getExerciseNote(exercise)}
                        onOpenHistory={
                          onOpenExerciseProgress && previousLog
                            ? () =>
                                onOpenExerciseProgress(
                                  resolveExerciseKey(exercise)
                                )
                            : undefined
                        }
                        draft={inputDraftsRef.current[exercise.id]}
                        onDraftChange={(next) => {
                          inputDraftsRef.current[exercise.id] = next;
                        }}
                        previousLog={previousLogForField}
                        referenceSource={getReferenceSource(previousLog)}
                        suggestTargetReps={
                          !comparableLog && !isExtraExerciseId(exercise.id)
                        }
                        improvement={
                          isDeloadSession || isExtraExerciseId(exercise.id)
                            ? null
                            : improvement
                        }
                        accent={dayAccent}
                      />
                    </LayoutAnimationConfig>
                  </View>
                );
              })()}

            {/* Fuerza: al completar el último ejercicio, un remate que diga que
            está hecho, bajo el panel (que sigue abierto para corregir). Sin CTA de
            cierre: el registro se autoguarda y "Volver" ya sale (el antiguo
            "Terminar" hacía exactamente lo mismo). */}
            {allExercisesDone && (
              <View
                style={styles.completedCard}
                onLayout={noteCardTop(COMPLETED_CARD_KEY)}
              >
                <GradientFill accent={theme.colors.success} />
                <View style={styles.completedRow}>
                  <MaterialCommunityIcons
                    name="check-circle"
                    size={20}
                    color={theme.colors.success}
                  />
                  <Text style={styles.completedText}>
                    {t('Entreno completado')}
                  </Text>
                </View>
                {/* Lo que ha dado de sí, en una línea: es el momento de más
                motivación y antes había que ir al Detalle o a Inicio. */}
                <Text style={styles.completedSummary}>
                  {completedSummary()}
                </Text>
                {/* Lo que ha movido esta sesión en los retos de la semana: el
                momento de más motivación, y el progreso parcial no se veía en
                ningún sitio hasta volver a Inicio. */}
                {!!sessionChallenges?.advanced.length && (
                  <Text style={styles.sessionChallengesTitle}>
                    {t('Retos que has avanzado')}
                  </Text>
                )}
                {renderSessionChallenges()}
              </View>
            )}

            {/* El cardio solo se mete desde la pestaña de Cardio: aquí se registra
            fuerza. Antes este campo estaba también al pie de un día de fuerza,
            lo que ataba las dos cosas en un mismo log. */}
            {cardioOnly && (
              <CardioInputField
                entries={cardioEntries}
                onChangeEntries={setCardioEntries}
                accent={dayAccent}
                lastEntries={lastCardioEntries}
                customDisciplines={customCardioDisciplines}
                weightKg={weightForTimestamp(bodyWeight, sessionTimestamp)}
                onEntryDeleted={(undo) => showUndo(t('Cardio borrado'), undo)}
                dateLabel={
                  selectedDate === getToday()
                    ? undefined
                    : weekdayDayMonth(selectedDate)
                }
              />
            )}
            {/* Los retos de cardio que ha avanzado lo apuntado (kcal y días de la
            semana), en el momento de apuntarlo, como el remate de
            fuerza; antes había que salir a la pestaña para ver "¡superado!". */}
            {cardioOnly && !!sessionChallenges?.advanced.length && (
              <View style={styles.cardioChallenges}>
                <Text style={styles.sessionChallengesTitle}>
                  {t('Retos que has avanzado')}
                </Text>
                {renderSessionChallenges()}
              </View>
            )}

            {/* Nota de la SESIÓN, al pie y junto al cardio: lo que pasó hoy y no
            cabe en ningún ejercicio ("gym lleno, cambié banca por mancuernas").
            Es lo que explica los datos raros al revisar el histórico. Se
            autoguarda como el cardio: no lleva "Guardar", solo borrar y, al
            escribir, "Hecho" para cerrar el teclado. Sin escribir, se pide
            con el botón de debajo, igual en fuerza y en cardio. */}
            {sessionNoteOpen ? (
              <View
                style={[styles.sessionNoteCard, { borderLeftColor: dayAccent }]}
              >
                <View style={styles.sessionNoteHeader}>
                  <MaterialCommunityIcons
                    name="note-text-outline"
                    size={18}
                    color={theme.colors.text}
                  />
                  <Text style={styles.sessionNoteTitle}>
                    {t('Nota de la sesión')}
                  </Text>
                  <View style={styles.sessionNoteActions}>
                    <Pressable
                      onPress={deleteSessionNote}
                      hitSlop={8}
                      style={({ pressed }) => [
                        styles.sessionNoteAction,
                        pressed && styles.buttonPressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={t('Borrar nota')}
                    >
                      <MaterialCommunityIcons
                        name="trash-can-outline"
                        size={20}
                        color={theme.colors.textSecondary}
                      />
                    </Pressable>
                    {sessionNoteFocused && (
                      <Pressable
                        onPress={() => sessionNoteInputRef.current?.blur()}
                        hitSlop={8}
                        style={({ pressed }) => [
                          styles.sessionNoteDone,
                          pressed && styles.buttonPressed,
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={t('Terminar nota')}
                      >
                        <MaterialCommunityIcons
                          name="check"
                          size={16}
                          color={theme.colors.onGold}
                        />
                        <Text style={styles.sessionNoteDoneText}>
                          {t('Hecho')}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </View>
                <TextInput
                  ref={sessionNoteInputRef}
                  style={styles.sessionNoteInput}
                  value={sessionNote}
                  onChangeText={setSessionNote}
                  onFocus={() => setSessionNoteFocused(true)}
                  onBlur={() => {
                    setSessionNoteFocused(false);
                    flushSessionNoteRef.current();
                  }}
                  placeholder={t('Ej: gym lleno, cambié banca por mancuernas')}
                  placeholderTextColor={theme.colors.textSecondary}
                  multiline
                  textAlignVertical="top"
                  maxLength={EXERCISE_NOTE_MAX_LENGTH}
                />
              </View>
            ) : (
              <Pressable
                style={({ pressed }) => [
                  styles.addSessionNoteButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={openSessionNote}
                accessibilityRole="button"
                accessibilityLabel={t('Añadir nota de la sesión')}
              >
                <MaterialCommunityIcons
                  name="note-plus-outline"
                  size={18}
                  color={theme.colors.primary}
                />
                <Text style={styles.addSessionNoteText}>
                  {t('Añadir nota de la sesión')}
                </Text>
              </Pressable>
            )}

            {/* Ni fuerza ni cardio llevan botón de guardar: las series, las
            disciplinas y las notas se autoguardan al meterlas, así que "Volver"
            ya cierra sin perder nada. El "Hecho" del cardio no hacía más que
            validar que hubiera algo antes de salir, y para eso basta con no
            haber insertado nada. */}
          </>
        )}
      </StretchScrollView>

      {/* En solo cardio la pantalla se titula como la tarjeta de disciplinas
          (icono 'run' + "Cardio") y el subtítulo es solo la fecha: no hay
          ejercicios que rellenar, así que no hay nada más que decir. */}
      <GlassTopBar
        title={cardioOnly ? t('Cardio') : getDisplayDayName(selectedDay.name)}
        titleElement={
          <View style={styles.topBarTitleRow}>
            {cardioOnly ? (
              <MaterialCommunityIcons
                name="run-fast"
                size={24}
                color={theme.colors.white}
              />
            ) : (
              <DayAccentIcon
                emoji={selectedDay.emoji}
                name={selectedDay.name}
                size={24}
              />
            )}
            <FitText
              key={cardioOnly ? 'cardio' : selectedDay.name}
              style={styles.topBarTitleText}
              minFontSize={12}
            >
              {cardioOnly ? t('Cardio') : getDisplayDayName(selectedDay.name)}
            </FitText>
          </View>
        }
        subtitle={[
          getSubtitleDate(),
          sessionDuration && `${sessionDuration.value} ${sessionDuration.unit}`,
          isDeloadSession && t('Descarga'),
        ]
          .filter(Boolean)
          .join(' · ')}
        onSubtitlePress={() => setShowDatePicker(true)}
        topInset={insets.top}
        onLayout={onTopBarLayout}
        menuItems={
          // "Cambiar fecha" no va en el ⋯: el subtítulo de la barra ya es un
          // enlace visible (icono calendar-edit) que abre el mismo DatePicker,
          // igual que en el Detalle. Una acción, una vía.
          cardioOnly
            ? undefined
            : [
                ...(onOpenRoutine
                  ? [
                      {
                        icon: 'file-document-edit-outline' as const,
                        label: t('Ir a la rutina'),
                        onPress: onOpenRoutine,
                      },
                    ]
                  : []),
                {
                  icon: 'timer-cog-outline' as const,
                  label: t('Temporizador de descanso'),
                  onPress: openTimerModal,
                },
                // Marcar como descarga solo tiene sentido al iniciar una semana
                // nueva (su primer día) y solo en la semana en curso: las semanas
                // antiguas no se marcan. Los días siguientes la heredan solos.
                ...(deloadWeekInfo.isFirstDayOfNewWeek &&
                deloadWeekInfo.isLatestWeek
                  ? [
                      {
                        icon: isDeloadSession
                          ? ('sleep-off' as const)
                          : ('sleep' as const),
                        label: isDeloadSession
                          ? t('Quitar semana de descarga')
                          : t('Marcar semana de descarga'),
                        onPress: handleToggleDeload,
                      },
                    ]
                  : []),
              ]
        }
      />

      {/* Un entreno por día: los días que ya tienen uno salen bloqueados (el
          cardio suelto no ocupa día). */}
      <DatePickerModal
        visible={showDatePicker}
        value={selectedDate}
        onSelect={applyChosenDate}
        onRequestClose={() => setShowDatePicker(false)}
        takenDates={
          cardioOnly ? undefined : takenStrengthDates(state.logs, sessionLogId)
        }
      />

      <WeekDateConfirmModal
        reason={pendingDate?.reason ?? null}
        onConfirm={() => {
          if (pendingDate) setSelectedDate(pendingDate.date);
          setPendingDate(null);
        }}
        onCancel={() => {
          const leave = !!pendingDate?.initial;
          setPendingDate(null);
          if (leave) onBack();
        }}
      />

      <ConfirmModal
        visible={pendingDeload !== null}
        title={
          pendingDeload === 'unmark'
            ? t('¿Quitar semana de descarga?')
            : t('¿Marcar semana de descarga?')
        }
        message={
          pendingDeload === 'unmark'
            ? t(
                'La semana volverá a contar como carga normal (objetivos de series y peso completos). ¿Continuar?'
              )
            : hasInsertedData
            ? t(
                'Se borrarán los datos ya insertados de esta sesión para prepararla como descarga (menos series y peso más ligero). ¿Continuar?'
              )
            : t(
                'La semana se preparará como descarga: menos series y peso más ligero. ¿Continuar?'
              )
        }
        confirmLabel={t('Continuar')}
        confirmVariant="primary"
        onConfirm={() => {
          if (pendingDeload === 'unmark') {
            applyDeload(false, false);
          } else {
            applyDeload(true, hasInsertedData);
          }
          setPendingDeload(null);
        }}
        onCancel={() => setPendingDeload(null)}
      />

      <ChallengesModal
        visible={showChallenges}
        onClose={() => setShowChallenges(false)}
        title={t('Retos de la semana')}
        challenges={sessionChallenges?.all ?? []}
      />

      <FloatingBackButton onPress={onBack} bottom={floatingBackBottom} />

      {/* Descanso en curso de ESTE día, flotando sobre la lista justo encima
          de "Volver". Fuera del registro lo releva la barra de la raíz, en el
          mismo sitio. */}
      {showFloatingTimer && (
        <View
          style={[
            styles.floatingTimer,
            { bottom: floatingTimerBottom + timerLift },
          ]}
          onLayout={(e) => setTimerHeight(e.nativeEvent.layout.height)}
          {...timerPan.panHandlers}
        >
          {/* Cristal oscuro como "Volver", pero más denso (ver
              GLASS_REST_TIMER_BG): deja intuir la lista sin competir con la
              cuenta atrás. */}
          <GlassBlur tint={GLASS_REST_TIMER_BG} style={styles.timerBlur} />
          <View style={styles.timerGlassOverlay} pointerEvents="none" />
          {/* El paso del descanso se pinta como un relleno que cruza la
              tarjeta de IZQUIERDA a DERECHA (llena = se acabó), en vez de la
              rueda de antes: se lee de reojo sin buscar un anillo pequeño, y no
              se confunde con el cronómetro del ejercicio, que son dígitos lisos
              dentro de la tarjeta. Avanza de forma continua, no a saltos de un
              segundo. */}
          <Animated.View
            style={[styles.timerFill, timerFillStyle]}
            pointerEvents="none"
          />
          <View style={styles.timerContainer}>{renderRestTimerContent()}</View>
        </View>
      )}

      {toast && (
        <Toast
          key={toast.key}
          message={toast.message}
          type={toast.type}
          duration={toast.duration}
          centered={toast.centered}
          celebrate={toast.celebrate}
          headline={toast.headline}
          icon={toast.icon}
          tone={toast.tone}
          actionLabel={toast.undo ? t('Deshacer') : undefined}
          onAction={
            toast.undo
              ? () => {
                  toast.undo?.();
                  setToast(null);
                }
              : undefined
          }
          onDismiss={() => setToast(null)}
        />
      )}

      {/* Descanso por defecto entre series, sin salir del registro. Ajuste de
          la PERSONA (el mismo que edita Configuración); cambia el de las
          próximas series, no el descanso en curso. */}
      <RestTimerModal
        visible={showTimerModal}
        onClose={() => setShowTimerModal(false)}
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
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: SCROLL_SIDE_PADDING,
      paddingTop: 0,
    },
    // Spinner del frame en que la vista ya está y sus tarjetas aún no.
    contentLoading: {
      marginTop: 40,
    },
    // Casillas arriba; el panel o el remate, debajo.
    exerciseGrid: {
      marginBottom: 4,
    },
    // Remate del día completado: tarjeta verde con el CTA de cierre.
    completedCard: {
      marginTop: 15,
      padding: 16,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.success,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
      gap: 10,
      ...theme.shadow.soft,
    },
    completedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    completedText: {
      flex: 1,
      fontSize: 16,
      fontWeight: '800',
      color: theme.colors.text,
    },
    completedSummary: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    // Retos que ha movido la sesión: una fila por reto, pulsable en bloque.
    completedChallenges: {
      gap: 6,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.inputBg,
    },
    cardioChallenges: {
      marginTop: 12,
      gap: 8,
    },
    // "Retos que has avanzado": mismo rótulo en el remate de fuerza y en cardio.
    sessionChallengesTitle: {
      fontSize: 13,
      fontWeight: '800',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: theme.colors.textSecondary,
    },
    completedChallengeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    completedChallengeName: {
      flex: 1,
      fontSize: 14,
      fontWeight: '700',
      color: theme.colors.text,
    },
    completedChallengeValue: {
      fontSize: 13,
      fontWeight: '800',
      color: theme.colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    // Nota de la sesión: misma carpintería que la tarjeta de cardio (borde
    // izquierdo del acento del día), para que se lean como dos apuntes del día.
    sessionNoteCard: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      marginVertical: 12,
      padding: 16,
      gap: 10,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderLeftWidth: 5,
      borderLeftColor: theme.colors.primaryLine,
      ...theme.shadow.soft,
    },
    sessionNoteHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    sessionNoteTitle: {
      flex: 1,
      fontSize: 16,
      fontWeight: '800',
      color: theme.colors.text,
    },
    // Borrar y "Hecho" a la derecha del título.
    sessionNoteActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    sessionNoteAction: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sessionNoteDone: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 5,
      paddingHorizontal: 12,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: theme.colors.primaryFill,
    },
    sessionNoteDoneText: {
      color: theme.colors.onGold,
      fontSize: 13,
      fontWeight: '800',
    },
    sessionNoteInput: {
      minHeight: 64,
      backgroundColor: theme.colors.inputBg,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: 12,
      color: theme.colors.text,
      fontSize: 14,
      lineHeight: 20,
    },
    addSessionNoteButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginVertical: 12,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1.5,
      borderColor: theme.colors.primaryLine,
      backgroundColor: theme.colors.surface,
    },
    addSessionNoteText: {
      color: theme.colors.primary,
      fontWeight: '800',
      fontSize: 15,
    },
    buttonPressed: {
      opacity: 0.85,
    },
    // Mismo patrón que las burbujas de serie (`serieTag` de ExerciseInputField):
    // relleno del acento al 18% y tinta del acento. Sin sombra: un fondo
    // translúcido con `elevation` pinta en Android un rectángulo de esquinas
    // vivas dentro del redondeo (ver checklist de frontend-design.md).
    // Cristal translúcido con blur, piel de "Volver" pero más denso
    // (GLASS_REST_TIMER_BG). Sin `elevation`: un fondo con transparencias y
    // elevación pinta en Android un rectángulo de esquinas vivas dentro del
    // redondeo (ver frontend-design.md).
    floatingTimer: {
      position: 'absolute',
      left: 16,
      right: 16,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: GLASS_REST_TIMER_BG,
      borderWidth: 1,
      borderColor: GLASS_BACK_BUTTON_BORDER,
      overflow: 'hidden',
    },
    timerBlur: {
      ...StyleSheet.absoluteFillObject,
    },
    timerGlassOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: GLASS_BACK_BUTTON_OVERLAY,
    },
    // Rótulo del bloque: qué se espera (siguiente serie o ejercicio).
    timerCaption: {
      fontSize: 12,
      fontWeight: '700',
      color: GLASS_BACK_BUTTON_TEXT,
      opacity: 0.8,
      textAlign: 'center',
      lineHeight: 16,
      marginBottom: 4,
      // Deja libre la × de la esquina.
      paddingHorizontal: 34,
    },
    // Lo consumido del descanso: crece de izquierda a derecha hasta llenar la
    // tarjeta cuando se acaba. Va pegado al borde izquierdo, detrás del
    // contenido.
    timerFill: {
      position: 'absolute',
      top: 0,
      left: 0,
      bottom: 0,
      // Tinta clara del cristal: en día `accentLine` es gris y no se vería
      // sobre el cristal oscuro.
      backgroundColor: GLASS_BACK_BUTTON_TEXT + '3D',
    },
    timerContainer: {
      borderRadius: theme.borderRadius.lg,
      // Arriba, hueco para el asa de arrastre.
      paddingTop: 20,
      paddingBottom: 12,
      paddingHorizontal: 14,
      justifyContent: 'center',
    },
    timerHandle: {
      position: 'absolute',
      top: 7,
      left: 0,
      right: 0,
      alignItems: 'center',
    },
    timerHandleBar: {
      width: 44,
      height: 5,
      borderRadius: 3,
      backgroundColor: GLASS_BACK_BUTTON_TEXT,
      opacity: 0.55,
    },
    // Fila única del descanso, centrada en el bloque. El hueco lateral es
    // simétrico (no solo a la derecha) para que el centrado sea el real y de
    // paso el contenido nunca llegue a la × de la esquina.
    timerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'stretch',
      justifyContent: 'center',
      gap: 14,
      // Hueco simétrico para que el centrado sea el real y el contenido nunca
      // llegue a la × de la esquina, que ahora es más grande.
      paddingHorizontal: 34,
    },
    // Cuenta atrás: ahora es el protagonista del bloque (la rueda ya no está;
    // el paso del tiempo lo pinta el relleno de la tarjeta).
    timerText: {
      fontSize: 34,
      fontWeight: '800',
      color: GLASS_BACK_BUTTON_TEXT,
      fontVariant: ['tabular-nums'],
    },
    // "+30s" en oro macizo: es lo ÚNICO que se pulsa dentro del bloque (el
    // descanso corre solo), así que lleva el color de las acciones y destaca
    // sobre el relleno gris del acento.
    timerActionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: theme.colors.primaryFill,
    },
    // Cerrar el descanso: aspa en la esquina superior derecha del bloque. Sin
    // borde ni fondo propios (la forma la pone el icono `close-circle`); su
    // `hitSlop` le da el área de toque que el dibujo no tiene.
    timerCloseButton: {
      position: 'absolute',
      top: 6,
      right: 6,
      zIndex: 1,
      width: TIMER_CLOSE_SIZE,
      height: TIMER_CLOSE_SIZE,
      alignItems: 'center',
      justifyContent: 'center',
    },
    timerActionButtonPressed: {
      opacity: 0.6,
    },
    timerActionText: {
      fontSize: 16,
      fontWeight: '800',
      color: theme.colors.onGold,
    },
    topBarTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    topBarTitleText: {
      fontSize: 20,
      fontWeight: '800',
      color: theme.colors.text,
      lineHeight: 24,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
