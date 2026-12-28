import { subscribeTheme } from '@lib/themeStore';
import React, { useState, useRef, useEffect, useId } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  View,
  StyleSheet,
  Pressable,
  Keyboard,
  InputAccessoryView,
  Platform,
} from 'react-native';
import { Text, TextInput } from './AppText';
import Animated, {
  Easing,
  LayoutAnimationConfig,
  ZoomIn,
} from 'react-native-reanimated';
import { ParsedSet, ExerciseLog } from '../types';
import { theme } from '@lib/theme';
import { language, localizeDecimals, parseTypedNumber, t } from '@lib/i18n';
import {
  MAX_SET_REPS,
  MAX_SET_SECONDS,
  MAX_SET_WEIGHT_KG,
  SET_SEPARATOR,
  formatParsedSet,
  isSkippedSet,
  isTimeBasedReps,
  loggedSetsOf,
  planSetCount as countPlanSets,
  sanitizeDecimalInput,
  setListParts,
} from '@lib/parsers';
import { getImprovementColor } from '@lib/utils';
import { haptics } from '@lib/haptics';
import { EXERCISE_NOTE_MAX_LENGTH } from '@lib/exerciseNotes';
import {
  DELOAD_WEIGHT_FACTOR,
  doubleProgressionSuggestion,
  suggestNextSet,
  targetRepRange,
} from '@lib/exerciseProgress';
import { groupPlates, platesPerSide } from '@lib/plates';
import { CardTint } from './CardTint';
import { TrendDelta } from './TrendDelta';
import { AnchorMenu, AnchorMenuItem } from './AnchorMenu';
import { fadeIn, fadeOut, layoutTransition } from '@lib/layoutAnimation';

// La burbuja de la serie recién metida entra con un pequeño "pop" (crece y se
// pasa un poco antes de asentarse): se nota de reojo, un fundido no.
const bubblePop = ZoomIn.duration(260).easing(Easing.out(Easing.back(2.2)));

// Ritmo fijo de la repetición al mantener pulsado − / + (~8 pasos por
// segundo): rápido para recorrer, pero se sigue con la vista y con el dedo.
const HOLD_REPEAT_MS = 120;

// × de borrado de una serie: diámetro del aspa en la esquina de la burbuja.
const SERIE_REMOVE_SIZE = 16;

// Medidas de un campo (rótulo, hueco y la caja de la cifra): con ellas se centra
// el "×" a la altura de las cifras, no de las flechas de debajo.
// Su alto es fijo (el "×" se centra con él), con sitio para la línea ya ampliada
// (16 × 1,2): justo a 16, la letra grande del sistema se cortaba por debajo.
const INPUT_LABEL_HEIGHT = 20;
const INPUT_LABEL_LINE = 16;
const INPUT_LABEL_MAX_FONT_SCALE = 1.2;
const INPUT_FIELD_GAP = 3;
const INPUT_HEIGHT = 66;
const TIMES_GLYPH_LINE = 28;
// Línea de la nota del ejercicio: su alto mínimo (una línea).
const NOTE_LINE_HEIGHT = 18;
// Botones redondos de la nota (borrar / terminar).
const NOTE_ACTION_SIZE = 26;

// Motivo por el que "Añadir serie" no se pudo completar, para que el padre
// muestre el aviso correcto en vez de un "rellena los datos" genérico.
export type InvalidAddReason =
  | 'empty'
  | 'format'
  | 'negative'
  | 'too-large'
  | 'too-long';

// Redondea a cuarto de kilo: el peso sugerido en descarga queda siempre en un
// valor entero o con decimales .25/.5/.75 (nada de 63,8 kg imposibles de poner).
const roundToQuarter = (n: number): number => Math.round(n * 4) / 4;

// La serie que entraría al pulsar "Añadir" (lo tecleado o, si no, lo sugerido),
// o por qué no se puede añadir.
type PendingSet =
  | { ok: true; set: ParsedSet }
  | { ok: false; reason: InvalidAddReason };

interface ExerciseInputFieldProps {
  target?: {
    sets?: number;
    reps?: string;
  };
  addedSets: ParsedSet[];
  // Índices de `addedSets` que baten el récord del ejercicio: burbuja en oro.
  recordSetIndexes?: Set<number>;
  onAddSet: (set: ParsedSet) => void;
  // Se invoca al pulsar "Añadir serie" sin datos válidos (p. ej. 0×0 sin caso
  // anterior que rellene los placeholders, un valor negativo o uno disparatado).
  // El padre muestra el aviso según el motivo.
  onInvalidAdd?: (reason: InvalidAddReason) => void;
  // Borra la serie del índice dado (la × de su burbuja). Sustituye al antiguo
  // "Borrar última serie": cualquier serie mal metida se quita desde su propio
  // registro, sin arrastrar las de después.
  onRemoveSet: (index: number) => void;
  // Corrige la serie del índice dado (tocar su burbuja), sin moverla de sitio.
  onUpdateSet: (index: number, set: ParsedSet) => void;
  onFinishExercise: () => void;
  // Nota del ejercicio EN LA RUTINA: la misma cada vez que se entrena (ver
  // lib/exerciseNotes.ts). Se escribe en la propia tarjeta y se autoguarda;
  // borrarla es vaciarla.
  onNotesChange: (text: string) => void;
  notes?: string;
  // Abrir el historial del ejercicio (popup, sin salir del registro). Solo llega
  // si ya se ha hecho alguna vez.
  onOpenHistory?: () => void;
  // La última vez que se hizo este ejercicio (de este día o, si aquí no hay,
  // de otra rutina u otro día): es lo que enseña "Anterior" y su primera
  // serie es la sugerencia. Enseñar una sesión y proponer desde otra
  // confundía (antes, de otra rutina, se enseñaba la MEJOR).
  previousLog?: ExerciseLog | null;
  // De dónde viene la referencia cuando NO es de este mismo día ("Rutina
  // vieja · Piernas", o solo el día si es de esta rutina). Sin él se leía como
  // la vez anterior de este día.
  referenceSource?: string | null;
  // La referencia no es de este día (otra rutina, otro día): sus reps se
  // sugieren solo si caben en el rango de ahora; si no, el tope del rango.
  suggestTargetReps?: boolean;
  improvement?: { isImproved: boolean; percent: number } | null;
  accent?: string;
  // Entrada del CONTENIDO (no del marco) al montarse: el registro la usa al
  // cambiar de ejercicio. El marco (borde y fondo) no se anima: aparece en el
  // mismo frame en que se va el anterior y se lee como la misma tarjeta.
  contentEntering?: React.ComponentProps<typeof Animated.View>['entering'];
  // Ejercicio ADICIONAL (lib/extraExercises): anillo azul bajo el borde de oro,
  // como su casilla.
  extra?: boolean;
  // Semana de descarga: sin porcentaje ni comparación con la anterior, y el peso
  // por defecto en la casilla baja al ~75% del de la semana previa.
  deload?: boolean;
  // Salto de las flechas del peso (`weightStepFromHistory`); 1 kg por defecto.
  weightStep?: number;
  // Lo tecleado en las casillas y aún sin añadir. El panel se monta de nuevo
  // al cambiar de ejercicio: el registro lo guarda por ejercicio y lo devuelve
  // al volver, para no perder el peso ajustado para la siguiente serie.
  draft?: ExerciseInputDraft;
  onDraftChange?: (draft: ExerciseInputDraft) => void;
  // Ejercicio del catálogo con barra: lo que pesa la suya. Bajo las casillas,
  // los discos por lado del peso que enseñan (lib/plates.ts); tocarlos la cambia
  // (`onEditBar`).
  barKg?: number;
  onEditBar?: () => void;
  // La última serie borrada, mientras no se meta otra: es la que se sugiere (se
  // borra para repetirla o corregirla, casi nunca para olvidarla).
  removedSet?: ParsedSet;
  // Levanta el cuerpo (dominadas, fondos, flexiones): los kilos son el lastre y
  // la casilla lo dice, para que un 0 no parezca que falta algo.
  bodyweight?: boolean;
}

/** Casillas del panel sin añadir; null = sin tocar (enseña lo sugerido). */
export interface ExerciseInputDraft {
  weight: string | null;
  reps: string | null;
}

/**
 * Panel del ejercicio elegido en la ruleta del registro: siempre abierto y sin
 * GIF ni nombre (los lleva la casilla elegida, justo encima y con el mismo
 * borde de oro). Arriba la vez anterior y el ⋯; debajo las casillas de peso ×
 * reps con sus flechas, el botón de añadir y las series metidas.
 */
export function ExerciseInputField({
  target,
  addedSets,
  recordSetIndexes,
  onAddSet,
  onInvalidAdd,
  onRemoveSet,
  onUpdateSet,
  onFinishExercise,
  onNotesChange,
  notes,
  onOpenHistory,
  previousLog,
  referenceSource,
  suggestTargetReps = false,
  improvement,
  accent = theme.colors.primary,
  contentEntering,
  extra = false,
  deload = false,
  weightStep = 1,
  draft,
  onDraftChange,
  barKg,
  onEditBar,
  removedSet,
  bodyweight = false,
}: ExerciseInputFieldProps) {
  // Lo TECLEADO en cada casilla; null = sin tocar, y entonces la casilla enseña
  // el valor sugerido como texto de verdad (no como pista gris): lo que se ve es
  // lo que se guarda. Vaciarla a mano ('') es distinto de no tocarla. Arranca
  // en lo que se dejó al salir de este ejercicio (`draft`).
  const [weightValue, setWeightValue] = useState<string | null>(
    draft?.weight ?? null
  );
  const [repsValue, setRepsValue] = useState<string | null>(
    draft?.reps ?? null
  );
  // Serie que se está corrigiendo (tocando su burbuja): las casillas enseñan sus
  // valores. Lo que hubiera tecleado para la siguiente se guarda aparte y
  // vuelve al terminar.
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const draftBeforeEditRef = useRef<ExerciseInputDraft | null>(null);
  const editingSet =
    editingIndex === null ? undefined : addedSets[editingIndex];
  const isEditing = !!editingSet;

  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;
  useEffect(() => {
    // Corrigiendo, lo de las casillas es de otra serie: no es el borrador.
    if (draftBeforeEditRef.current) return;
    onDraftChangeRef.current?.({ weight: weightValue, reps: repsValue });
  }, [weightValue, repsValue]);
  // "Siguiente" en el teclado del peso salta a las reps.
  const repsInputRef = useRef<TextInput>(null);

  // Repetición de los steppers +/- mientras se mantiene pulsado.
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopHold = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };
  // Arranca con el pulsado largo (el toque suelto da su paso en `onPress`):
  // primer paso inmediato y luego a RITMO FIJO, con su roce del vibrador en
  // cada paso: la cifra y el dedo van al mismo compás. Antes aceleraba (hasta
  // 45 ms entre pasos) y no se podía seguir ni parar donde se quería.
  const startHold = (fn: () => void) => {
    stopHold();
    fn();
    const tick = () => {
      fn();
      holdTimerRef.current = setTimeout(tick, HOLD_REPEAT_MS);
    };
    holdTimerRef.current = setTimeout(tick, HOLD_REPEAT_MS);
  };
  useEffect(() => () => stopHold(), []);

  // Reps y segundos, solo enteros (el peso, `sanitizeDecimalInput`).
  const sanitizeIntInput = (txt: string): string => txt.replace(/[^0-9]/g, '');

  // Sube/baja el peso a saltos de `weightStep` (lo que sueles subir en este
  // ejercicio: 2,5 en barra, 2 en mancuernas…) desde el valor actual (o el
  // sugerido si el campo está vacío), sin bajar de 0. Un valor fuera de la
  // rejilla va al escalón contiguo en el sentido pulsado (61 con saltos de 2,5
  // → arriba 62,5 / abajo 60).
  // Con actualización FUNCIONAL (sobre el valor vigente, no el de este render):
  // al mantener pulsado, el temporizador repite siempre la misma función, y
  // leyendo el valor del render en que empezó la pulsación cada paso volvía a
  // escribir el mismo número y la cifra no avanzaba.
  const stepWeight = (dir: 1 | -1) => {
    const suggested = localizeDecimals(getWeightPlaceholder());
    setWeightValue((prev) => {
      const base = parseTypedNumber((prev ?? suggested).trim() || '0');
      const safe = isNaN(base) ? 0 : base;
      const steps = safe / weightStep;
      const next =
        dir > 0
          ? (Math.floor(steps + 1e-9) + 1) * weightStep
          : (Math.ceil(steps - 1e-9) - 1) * weightStep;
      const rounded = Math.round(Math.max(0, next) * 100) / 100;
      return localizeDecimals(String(rounded));
    });
  };
  // Sube/baja reps o segundos en unidades enteras, sin bajar de 0.
  const stepReps = (dir: 1 | -1) => {
    const suggested = getRepPlaceholder();
    setRepsValue((prev) => {
      const base = parseTypedNumber((prev ?? suggested).trim() || '0');
      const safe = isNaN(base) ? 0 : Math.round(base);
      return String(Math.max(0, safe + dir));
    });
  };

  // Campo de la nota, en la tarjeta. Se ve si hay nota o si se ha abierto desde
  // el ⋯; vacío y sin foco, se recoge.
  const hasNote = !!notes?.trim();
  const [noteOpen, setNoteOpen] = useState(false);
  const noteInputRef = useRef<TextInput>(null);
  const [noteFocusRequest, setNoteFocusRequest] = useState(0);
  const openNote = () => {
    setNoteOpen(true);
    setNoteFocusRequest((n) => n + 1);
  };
  useEffect(() => {
    if (!noteFocusRequest) return;
    // Tras el render que monta el campo.
    const id = setTimeout(() => noteInputRef.current?.focus(), 60);
    return () => clearTimeout(id);
  }, [noteFocusRequest]);
  const showNoteField = noteOpen || hasNote;
  // Escribiendo: el ✓ cierra el teclado (el campo es multilínea, así que
  // "Intro" salta de línea en vez de terminar).
  const [noteFocused, setNoteFocused] = useState(false);
  const deleteNote = () => {
    onNotesChange('');
    setNoteOpen(false);
    noteInputRef.current?.blur();
  };
  // Alto del campo = el de su texto. Sin fijarlo, el multiline de Android se
  // queda en su alto mínimo nativo (~48dp) y deja hueco bajo una sola línea.
  const [noteHeight, setNoteHeight] = useState(NOTE_LINE_HEIGHT);

  // Acciones poco frecuentes del ejercicio (saltar, nota, cronómetro): viven en
  // el ⋯ de la cabecera en vez de en una fila de botones bajo "Añadir serie".
  // Es un botón VISIBLE con su icono, el mismo patrón del ⋯ de `GlassTopBar` y
  // del historial de Inicio; nada queda tras un gesto oculto.
  const [showActions, setShowActions] = useState(false);
  const actionsButtonRef = useRef<View>(null);

  // Cronómetro para ejercicios medidos en tiempo
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  // El panel del cronómetro se despliega desde el ⋯ (en un ejercicio por
  // tiempo ya sale abierto). Una vez en marcha (o con una medida sin usar) se
  // queda a la vista solo, para no esconder la cuenta.
  const [showStopwatch, setShowStopwatch] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerStartedAtRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Heurística para rotular la casilla ("Segundos" en vez de "Repeticiones")
  // cuando el objetivo se escribió en tiempo ("3x30s") y para sacar ahí el
  // cronómetro ya abierto: en un isométrico cronometrar ES registrar la serie.
  // No decide si HAY cronómetro: el ⋯ lo ofrece siempre, así que una plancha
  // escrita "3x30" (sin la "s") también se cronometra.
  const isTimeBased = isTimeBasedReps(target?.reps);

  // El panel del cronómetro está a la vista si el ejercicio es por tiempo, si
  // se ha abierto desde el ⋯, si está corriendo o si dejó una medida aún sin
  // volcar a las repeticiones.
  const stopwatchVisible =
    isTimeBased || showStopwatch || timerRunning || timerSeconds > 0;

  // Cuenta desde la hora de arranque, no sumando un segundo por latido: con la
  // pantalla apagada los latidos se paran y una plancha de 60 s marcaba 20.
  const elapsedSeconds = () =>
    Math.floor((Date.now() - timerStartedAtRef.current) / 1000);
  const startTimer = () => {
    timerStartedAtRef.current = Date.now();
    setTimerSeconds(0);
    setTimerRunning(true);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(
      () => setTimerSeconds(elapsedSeconds()),
      250
    );
  };

  const stopTimer = () => {
    setTimerRunning(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    // Por tiempo, los segundos SON la serie: van solos a su casilla. En los
    // demás ("Cronometrar" desde el ⋯) la casilla son reps y se pide aparte.
    const seconds = elapsedSeconds();
    if (isTimeBased && seconds > 0) {
      setTimerSeconds(seconds);
      setRepsValue(String(seconds));
    }
  };

  const useTimerAsReps = () => {
    setRepsValue(String(timerSeconds));
    setTimerSeconds(0);
  };

  const formatTimerDisplay = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Series del PLAN (las extra no cuentan para completar): si se borra una del
  // plan con una extra ya metida, el ejercicio vuelve a estar en curso.
  const planSetCount = countPlanSets(addedSets);
  const isMaxSetsReached = target?.sets ? planSetCount >= target.sets : false;
  const hasAddedSets = addedSets.length > 0;
  // Serie de MÁS con el objetivo ya cumplido (una de descarga, una porque iba
  // bien): las casillas vuelven a salir solo si se piden desde "Serie extra".
  const [extraSetOpen, setExtraSetOpen] = useState(false);
  const showInputs = !isMaxSetsReached || extraSetOpen || isEditing;
  // Rótulo del botón de añadir: la serie que ENTRA, en ordinal ("Añadir 3.ª
  // serie") y "última" al llegar al objetivo. Lo hecho lo cuenta la casilla de
  // la ruleta ("2/3"). Sin objetivo, o por encima de él, la acción a secas. Con
  // objetivo de UNA serie, "última" desde el principio. Corrigiendo una ya
  // metida, el mismo botón la guarda.
  const nextSet = planSetCount + 1;
  const addSetLabel =
    editingIndex !== null && isEditing
      ? t('Guardar {ord} serie', { ord: ordinal(editingIndex + 1) })
      : !target?.sets || isMaxSetsReached
      ? t('Añadir serie')
      : nextSet >= target.sets
      ? t('Añadir última serie')
      : t('Añadir {ord} serie', { ord: ordinal(nextSet) });

  // iOS: el teclado numérico tapa el botón de añadir y no trae tecla de cerrar,
  // así que el mismo botón va también pegado encima del teclado.
  const accessoryId = useId();
  const keyboardAccessory = Platform.OS === 'ios' ? accessoryId : undefined;

  // Al completarse (todas las series hechas) la tarjeta se tiñe de verde para
  // marcarla como terminada.
  const cardAccent = isMaxSetsReached ? theme.colors.success : accent;
  // Tinta de iconos y series: `accent` es una línea neutra, no se leería.
  const cardInk = isMaxSetsReached ? theme.colors.success : theme.colors.text;

  // Series de la sesión anterior (`previousLog`): la que enseña "Anterior" y
  // de la que sale la sugerencia. En descarga esa línea no se ve y es la última
  // con carga real (ya elegida así por el registro). Sin series parseadas, las
  // del texto; "-" es vacío.
  const previousSets: ParsedSet[] = loggedSetsOf(previousLog);

  // Primera serie hecha de esa sesión (las saltadas, "—", no cuentan); null
  // sin historial.
  const suggestionFirstSet = (): ParsedSet | null =>
    previousSets.find((s) => !isSkippedSet(s)) ?? null;

  // Última serie de HOY hecha de verdad: tras "Saltar resto" las últimas son
  // "—" (guardadas como −1) y "Serie extra" las proponía y "Añadir" fallaba.
  // Sin ninguna, se sugiere como si no hubiera series (desde la vez anterior).
  const lastDoneSet = (): ParsedSet | undefined => {
    for (let i = addedSets.length - 1; i >= 0; i--) {
      if (!isSkippedSet(addedSets[i])) return addedSets[i];
    }
    return undefined;
  };

  // Doble progresión: la vez anterior de ESTE día todas las series llegaron
  // al tope del rango, así que se propone ya el peso siguiente con el mínimo
  // del rango (lib/exerciseProgress). No en descarga, ni por tiempo, ni con
  // una referencia de otro día u otra rutina (otro plan).
  const progression =
    !deload && !isTimeBased && !suggestTargetReps
      ? doubleProgressionSuggestion(
          previousSets,
          target?.reps,
          target?.sets,
          weightStep
        )
      : null;
  // Recién borrada una serie, sus valores mandan sobre cualquier otra
  // sugerencia (corrigiendo otra, no pintan nada).
  const removed = isEditing ? undefined : removedSet;
  // Solo mientras no hay series de hoy: luego manda la última metida.
  const progressionShown = !!progression && !lastDoneSet() && !removed;
  // Con series de hoy, la forma de la vez anterior: si entonces se subió (o se
  // bajó) de peso en la que toca, se propone ese salto; subir, solo si la
  // última llegó al tope del rango. Una extra repite la última.
  const nextStep =
    isMaxSetsReached && !isEditing
      ? null
      : suggestNextSet(
          previousSets,
          addedSets,
          deload,
          progression ? weightStep : 0,
          targetRepRange(target?.reps)?.max
        );

  const getWeightPlaceholder = () => {
    if (removed) return String(removed.weight);
    const last = lastDoneSet();
    if (nextStep) return String(nextStep.weight);
    if (last) return String(last.weight);
    if (progression) return String(progression.weight);
    const prev = suggestionFirstSet()?.weight ?? null;
    // En descarga se sugiere ~75% del peso previo, redondeado a cuarto de kilo.
    if (deload && prev != null && prev > 0) {
      return String(roundToQuarter(prev * DELOAD_WEIGHT_FACTOR));
    }
    if (prev != null) return String(prev);
    return '0';
  };

  // Máximo del rango objetivo (p. ej. '6-8' → 8, '30-45s' → 45, '10-12/lado'
  // → 12). Se usa como sugerencia cuando no hay historial que rellenar.
  const getTargetMaxRep = () => {
    const nums = target?.reps?.match(/\d+/g);
    if (!nums?.length) return null;
    return String(Math.max(...nums.map(Number)));
  };

  // ¿Caben esas reps en el rango objetivo de ahora? Sin rango, sí.
  const fitsTargetReps = (reps: number) => {
    const nums = target?.reps?.match(/\d+/g)?.map(Number);
    if (!nums?.length) return true;
    return reps >= Math.min(...nums) && reps <= Math.max(...nums);
  };

  // Rango objetivo para el rótulo de la casilla ("REPETICIONES · 8-10"). Por
  // tiempo, sin su "s": el rótulo ya dice "SEGUNDOS".
  const targetReps =
    (isTimeBased
      ? target?.reps?.replace(
          /(\d)\s*s(?:eg(?:undos?)?|ec(?:onds?)?)?\b\.?/gi,
          '$1'
        )
      : target?.reps
    )?.trim() || null;

  const getRepPlaceholder = () => {
    if (removed) return String(removed.reps);
    const last = lastDoneSet();
    if (nextStep && (!suggestTargetReps || fitsTargetReps(nextStep.reps)))
      return String(nextStep.reps);
    if (last) return String(last.reps);
    if (progression) return String(progression.reps);
    const targetMaxRep = getTargetMaxRep();
    const first = suggestionFirstSet();
    // De otra rutina u otro día, sus reps solo si encajan en el plan de ahora
    // (un 5×5 de otra rutina no sirve para un 10-12): si no, el tope del rango.
    if (first && (!suggestTargetReps || fitsTargetReps(first.reps)))
      return String(first.reps);
    if (suggestTargetReps && targetMaxRep) return targetMaxRep;
    // Sin historial: sugerir el tope del rango objetivo del ejercicio. Sin
    // rango tampoco, nada: la casilla queda vacía y pide el dato.
    return targetMaxRep ?? '';
  };

  // Lo que enseña cada casilla: lo tecleado o, sin tocar, lo sugerido.
  const shownWeight = () =>
    weightValue ?? localizeDecimals(getWeightPlaceholder());
  const shownReps = () => repsValue ?? getRepPlaceholder();

  // Discos por lado del peso que enseña la casilla (al día con − / +). Solo con
  // barra; si los discos de siempre no llegan exacto, se queda en lo que pesa la
  // barra, que hay que poder cambiar igual.
  const platesLine = (() => {
    if (barKg === undefined) return null;
    const bar = localizeDecimals(String(barKg));
    const plates = platesPerSide(parseTypedNumber(shownWeight()), barKg);
    if (!plates) return t('Barra: {kg} kg', { kg: bar });
    if (!plates.length) return t('Solo la barra ({kg} kg)', { kg: bar });
    const perSide = groupPlates(plates)
      .map(({ kg, count }) => {
        const shown = localizeDecimals(String(kg));
        return count > 1 ? `${count}×${shown}` : shown;
      })
      .join(' + ');
    return t('Por lado: {plates} · barra {kg}', {
      plates: perSide,
      kg: bar,
    });
  })();

  // Por tiempo, el objetivo del cronómetro es lo que enseña la casilla: al
  // llegar avisa (vibra una vez y se pone en verde) y sigue contando.
  const timerTarget =
    isTimeBased && timerRunning ? parseTypedNumber(shownReps()) || 0 : 0;
  const timerTargetReached = timerTarget > 0 && timerSeconds >= timerTarget;
  useEffect(() => {
    if (timerTargetReached) haptics.targetReached();
  }, [timerTargetReached]);

  // La serie que entraría ahora: exactamente lo que enseñan las casillas.
  const readPendingSet = (): PendingSet => {
    const weightStr = shownWeight().trim();
    const repsStr = shownReps().trim();
    if (!weightStr || !repsStr) return { ok: false, reason: 'empty' };
    // El teclado español escribe coma: "22,5" es un peso válido.
    const weight = parseTypedNumber(weightStr);
    const reps = parseTypedNumber(repsStr);

    if (isNaN(weight) || isNaN(reps)) return { ok: false, reason: 'format' };
    if (weight < 0 || reps < 0) return { ok: false, reason: 'negative' };
    // Cronometrado (o por tiempo) son segundos, con su propio tope: una
    // plancha de 120 s se rechazaba por "demasiadas repeticiones".
    if (stopwatchVisible && reps > MAX_SET_SECONDS) {
      return { ok: false, reason: 'too-long' };
    }
    if (
      weight > MAX_SET_WEIGHT_KG ||
      (!stopwatchVisible && reps > MAX_SET_REPS)
    ) {
      return { ok: false, reason: 'too-large' };
    }
    // Campo vacío y sin serie anterior ni objetivo del que tirar como
    // placeholder: no hay nada que añadir, no es un valor "negativo".
    if (reps === 0) return { ok: false, reason: 'empty' };
    return { ok: true, set: { weight, reps } };
  };

  const startEdit = (index: number) => {
    const set = addedSets[index];
    if (!draftBeforeEditRef.current) {
      draftBeforeEditRef.current = { weight: weightValue, reps: repsValue };
    }
    setEditingIndex(index);
    // Una saltada ("—") no tiene valores: se propone lo de siempre.
    const skipped = isSkippedSet(set);
    setWeightValue(skipped ? null : localizeDecimals(String(set.weight)));
    setRepsValue(skipped ? null : String(set.reps));
  };

  const endEdit = () => {
    const before = draftBeforeEditRef.current;
    draftBeforeEditRef.current = null;
    setEditingIndex(null);
    setWeightValue(before?.weight ?? null);
    setRepsValue(before?.reps ?? null);
    Keyboard.dismiss();
  };

  const handleAddSet = () => {
    const pending = readPendingSet();
    if (!pending.ok) {
      onInvalidAdd?.(pending.reason);
      return;
    }

    if (editingIndex !== null && editingSet) {
      onUpdateSet(
        editingIndex,
        editingSet.extra ? { ...pending.set, extra: true } : pending.set
      );
      haptics.addSet();
      endEdit();
      return;
    }

    // Con el objetivo ya cumplido, la serie es de MÁS: se marca para que no
    // puntúe en la mejora.
    onAddSet(isMaxSetsReached ? { ...pending.set, extra: true } : pending.set);
    // Confirmación que se nota sin mirar: un toque corto del vibrador.
    haptics.addSet();
    // Las casillas vuelven a lo sugerido, que ahora es la serie recién metida.
    setWeightValue(null);
    setRepsValue(null);
    // Ya apuntada: el cronómetro queda a cero para la siguiente.
    if (!timerRunning) setTimerSeconds(0);
    // La serie extra es una: para otra, otra vez "Serie extra".
    if (isMaxSetsReached) setExtraSetOpen(false);
    Keyboard.dismiss();
  };

  const addButton = (
    <Pressable
      style={({ pressed }) => [
        styles.addButton,
        { backgroundColor: theme.colors.primaryFill },
        pressed && styles.addButtonPressed,
      ]}
      onPress={handleAddSet}
      accessibilityRole="button"
      accessibilityLabel={addSetLabel}
    >
      <MaterialCommunityIcons
        name={isEditing ? 'check-circle' : 'plus-circle'}
        size={22}
        color={theme.colors.onGold}
      />
      <Text style={styles.addButtonText}>{addSetLabel}</Text>
    </Pressable>
  );

  // La línea de contexto, por piezas: las series de la sesión anterior o, si su
  // texto no se deja leer como series, el texto tal cual.
  const getReferenceParts = (): string[] => {
    if (previousSets.length) return setListParts(previousSets, isTimeBased);
    if (previousLog?.rawInput?.trim() && previousLog.rawInput !== '-') {
      return [previousLog.rawInput];
    }
    return [];
  };

  // La serie de la vez anterior con la que se compite ahora (la que toca o la
  // que se corrige), contando solo las del plan. −1 si no hay con quién.
  const rivalSetIndex = (() => {
    if (!showInputs || previousSets.length < 2 || editingSet?.extra) return -1;
    if (isMaxSetsReached && !isEditing) return -1;
    const position =
      editingIndex !== null && isEditing
        ? countPlanSets(addedSets.slice(0, editingIndex))
        : planSetCount;
    let seen = 0;
    return previousSets.findIndex((s) => !s.extra && seen++ === position);
  })();

  const renderImprovementBadge = () => {
    // En descarga no hay porcentaje ni comparación con la semana anterior.
    if (deload) return null;
    if (!improvement || !isMaxSetsReached || addedSets.length === 0)
      return null;
    // El indicador es `TrendDelta` (el mismo que Inicio y Cardio); la píldora
    // solo aporta el fondo tintado y la animación de entrada/salida. Solo lleva
    // cifra lo que sube: igual o por debajo es "Sin mejora", sin porcentaje.
    const tint = getImprovementColor(improvement.isImproved ? 'up' : 'neutral');
    return (
      <Animated.View
        entering={fadeIn}
        exiting={fadeOut}
        layout={layoutTransition}
        style={[styles.improvementBadge, { backgroundColor: tint + '22' }]}
      >
        {improvement.isImproved ? (
          <TrendDelta value={improvement.percent} improved />
        ) : (
          <Text style={[styles.noImprovementText, { color: tint }]}>
            {t('Sin mejora')}
          </Text>
        )}
      </Animated.View>
    );
  };

  // Las burbujas de las series metidas: tocarla (su lápiz) la corrige y su × la
  // borra. La extra, con contorno discontinuo y "+": está apuntada pero no
  // puntúa.
  const renderSeriesRow = () => {
    if (!hasAddedSets) return null;
    return (
      <View style={styles.seriesRow}>
        {addedSets.map((set, idx) => {
          const isRecord = !!recordSetIndexes?.has(idx);
          const isExtraSet = !!set.extra && !isRecord;
          const setText = formatParsedSet(set, isTimeBased);
          const ink = isRecord ? theme.colors.background : cardInk;
          return (
            <Animated.View
              key={idx}
              entering={bubblePop}
              exiting={fadeOut}
              layout={layoutTransition}
              style={styles.serieTagWrap}
            >
              <Pressable
                onPress={() =>
                  idx === editingIndex ? endEdit() : startEdit(idx)
                }
                style={({ pressed }) => [
                  styles.serieTag,
                  // Récord en blanco (tinta invertida), no en dorado: el
                  // dorado es el botón de añadir, justo encima.
                  isExtraSet
                    ? [
                        styles.serieTagExtra,
                        { borderColor: theme.colors.textMuted },
                      ]
                    : {
                        backgroundColor: isRecord
                          ? theme.colors.white
                          : isMaxSetsReached
                          ? theme.colors.successMuted
                          : theme.colors.surfaceAlt,
                      },
                  idx === editingIndex && styles.serieTagEditing,
                  pressed && styles.buttonPressed,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: idx === editingIndex }}
                accessibilityLabel={
                  isSkippedSet(set)
                    ? t('Serie saltada')
                    : isRecord
                    ? `${setText}. ${t('Récord personal')}`
                    : isExtraSet
                    ? `${setText}. ${t('Serie extra')}`
                    : setText
                }
                accessibilityHint={t('Corregir la serie')}
              >
                <MaterialCommunityIcons name="pencil" size={11} color={ink} />
                {isRecord && (
                  <MaterialCommunityIcons name="trophy" size={13} color={ink} />
                )}
                <Text style={[styles.serieTagText, { color: ink }]}>
                  {isExtraSet ? `+${setText}` : setText}
                </Text>
              </Pressable>
              {/* Borrado por registro: la × quita ESA serie. Va DENTRO de la
                burbuja, en su esquina superior derecha (el dato se lee de
                izquierda a derecha, así que la acción cierra por el final y no
                tapa el número). */}
              <Pressable
                style={({ pressed }) => [
                  styles.serieTagRemove,
                  pressed && styles.buttonPressed,
                ]}
                onPress={() => {
                  haptics.removeSet();
                  // Los índices cambian: corrigiendo una, se deja de corregir.
                  if (isEditing) endEdit();
                  // Las casillas pasan a la borrada (`removedSet`); una saltada
                  // no tiene valores y no toca lo tecleado.
                  if (!isSkippedSet(set)) {
                    setWeightValue(null);
                    setRepsValue(null);
                  }
                  onRemoveSet(idx);
                }}
                // Hacia el número, menos: tocarlo corrige la serie.
                hitSlop={{ top: 10, right: 10, bottom: 12, left: 5 }}
                accessibilityRole="button"
                accessibilityLabel={t('Borrar serie {n}', { n: idx + 1 })}
              >
                {/* Disco lleno con la × recortada (transparente), no un aro con
                  la × dibujada: sobre la burbuja de color la marca se lee de
                  lejos y no compite con el número. */}
                <MaterialCommunityIcons
                  name="close-circle"
                  size={SERIE_REMOVE_SIZE}
                  color={
                    isRecord
                      ? theme.colors.background
                      : isExtraSet
                      ? cardInk
                      : theme.colors.white
                  }
                />
              </Pressable>
            </Animated.View>
          );
        })}
        {renderImprovementBadge()}
      </View>
    );
  };

  const weightLabel = bodyweight ? t('Lastre · kg') : t('Peso · kg');

  // Acciones del ejercicio (saltar, nota, cronómetro). En la cabecera y no
  // bajo el CTA: son raras.
  const actionsButton = (
    <Pressable
      ref={actionsButtonRef}
      style={({ pressed }) => [
        styles.headerAction,
        pressed && styles.buttonPressed,
      ]}
      onPress={() => setShowActions(true)}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={t('Más acciones')}
    >
      <MaterialCommunityIcons
        name="dots-horizontal"
        size={20}
        color={theme.colors.textSecondary}
      />
    </Pressable>
  );

  // Lo hecho otras veces, a un toque: se mira entre serie y serie.
  const historyButton = onOpenHistory ? (
    <Pressable
      style={({ pressed }) => [
        styles.headerAction,
        pressed && styles.buttonPressed,
      ]}
      onPress={onOpenHistory}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 3 }}
      accessibilityRole="button"
      accessibilityLabel={t('Ver el historial del ejercicio')}
    >
      <MaterialCommunityIcons
        name="clipboard-text-clock-outline"
        size={18}
        color={theme.colors.textSecondary}
      />
    </Pressable>
  ) : null;

  // Contexto: la vez anterior (o el aviso de descarga), como una línea de texto
  // junto al ⋯, sin caja propia: es contexto, no una pieza que se toca. El
  // objetivo no va aquí: las series las dicen la casilla y el botón, y el rango
  // de repeticiones va en el rótulo de su campo.
  const referenceParts = getReferenceParts();
  const hasReference = referenceParts.length > 0;
  const contextBlock = (
    <Animated.View
      entering={fadeIn}
      exiting={fadeOut}
      layout={layoutTransition}
      style={styles.contextBlock}
    >
      {/* En descarga se sustituye la vez anterior (comparación) por el aviso
          de que el peso propuesto es una bajada respecto a la semana previa. */}
      {deload ? (
        <View style={styles.contextItem}>
          <MaterialCommunityIcons
            name="sleep"
            size={15}
            color={theme.colors.emoji_blue}
          />
          <Text style={[styles.contextLabel, styles.contextLabelDeload]}>
            {t('Descarga')}
          </Text>
          <Text style={styles.contextValue} numberOfLines={1}>
            {t('Peso sugerido más ligero')}
          </Text>
        </View>
      ) : hasReference ? (
        // Sin rótulo "Anterior": lo dice el reloj, y el ancho es para las series.
        <View
          style={styles.contextItem}
          accessible
          accessibilityLabel={`${t('Anterior')}: ${referenceParts.join(', ')}`}
        >
          <MaterialCommunityIcons
            name="history"
            size={15}
            color={theme.colors.textSecondary}
          />
          {/* Con muchas series o pesos con decimales no cabe en una línea:
              pasa a dos y, solo si ni así, encoge la letra. La serie con la que
              se compite ahora, en tinta fuerte; las demás se apartan. */}
          <Text
            style={[
              styles.contextValue,
              rivalSetIndex >= 0 && styles.contextValueQuiet,
            ]}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {referenceParts.map((part, i) => (
              <React.Fragment key={i}>
                {i > 0 ? SET_SEPARATOR : ''}
                {/* Con estilo SIEMPRE, también la que se aparta: Android no le
                    quita el color a un texto anidado que se queda sin él. */}
                <Text
                  style={
                    rivalSetIndex < 0 || i === rivalSetIndex
                      ? styles.contextValueCurrent
                      : styles.contextValueQuiet
                  }
                >
                  {part}
                </Text>
              </React.Fragment>
            ))}
          </Text>
        </View>
      ) : (
        // Nada previo de este ejercicio: se dice como lo que es, el día que
        // se marca la referencia, y no se deja un hueco.
        <View style={styles.contextItem}>
          <MaterialCommunityIcons
            name="flag-variant-outline"
            size={15}
            color={theme.colors.primary}
          />
          <Text style={styles.contextFirstTime} numberOfLines={2}>
            {t('Sin datos previos: hoy marcas la referencia')}
          </Text>
        </View>
      )}
      {/* Por qué las casillas proponen más peso que la vez anterior. */}
      {progressionShown ? (
        <View style={styles.referenceSource}>
          <MaterialCommunityIcons
            name="arrow-up-bold"
            size={13}
            color={theme.colors.success}
          />
          <Text
            style={[styles.referenceSourceText, styles.progressionText]}
            numberOfLines={1}
          >
            {t('Sube: llegaste al tope de reps')}
          </Text>
        </View>
      ) : null}
      {/* Referencia de otra rutina u otro día: se dice de cuál, para que no
          se lea como la vez anterior de este día. */}
      {!deload && hasReference && referenceSource ? (
        <View style={styles.referenceSource}>
          <MaterialCommunityIcons
            name="swap-horizontal"
            size={13}
            color={theme.colors.textMuted}
          />
          <Text style={styles.referenceSourceText} numberOfLines={1}>
            {t('De {source}', { source: referenceSource })}
          </Text>
        </View>
      ) : null}
    </Animated.View>
  );

  // El pie de un campo: − | +, dentro de su mismo contorno. Un toque da un
  // paso y mantener lo repite.
  const stepper = (
    onStep: (dir: 1 | -1) => void,
    downLabel: string,
    upLabel: string
  ) => (
    <View style={styles.stepperRow}>
      <StepButton
        icon="minus"
        label={downLabel}
        accent={accent}
        onStep={() => onStep(-1)}
        onHoldStart={startHold}
        onHoldStop={stopHold}
      />
      <View style={styles.stepperDivider} />
      <StepButton
        icon="plus"
        label={upLabel}
        accent={accent}
        onStep={() => onStep(1)}
        onHoldStart={startHold}
        onHoldStop={stopHold}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <CardTint accent={cardAccent} />

      {/* Todo el contenido en una pieza, para animar su entrada de una vez
          (`contentEntering`); sus bloques no hacen su propio fundido al
          montarse (`skipEntering`), solo al aparecer después. */}
      <Animated.View entering={contentEntering}>
        <LayoutAnimationConfig skipEntering>
          {/* Ni GIF ni título: los dice ya su casilla elegida (justo encima), que es además donde se reproduce el
              GIF. La cabecera se queda en la vez anterior y el ⋯. */}
          <View style={styles.header}>
            <View style={styles.headerContext}>{contextBlock}</View>
            <View style={styles.headerActions}>
              {historyButton}
              {actionsButton}
            </View>
          </View>

          {/* Nota del ejercicio: se escribe aquí mismo y se autoguarda, como la
              de la sesión. Borrarla es vaciarla: vacía y sin foco, el campo se
              recoge. */}
          {showNoteField && (
            <Animated.View
              entering={fadeIn}
              exiting={fadeOut}
              layout={layoutTransition}
              style={styles.noteOwnBlock}
            >
              {/* Chincheta, no la hoja de la nota de la sesión: esta se queda
                  en la rutina y sale cada vez que se entrena el ejercicio. */}
              <MaterialCommunityIcons
                name="pin-outline"
                size={15}
                color={theme.colors.textSecondary}
                style={styles.noteOwnIcon}
              />
              <TextInput
                ref={noteInputRef}
                style={[
                  styles.noteOwnInput,
                  { color: theme.colors.text, height: noteHeight },
                ]}
                value={notes ?? ''}
                onChangeText={onNotesChange}
                onContentSizeChange={(e) =>
                  setNoteHeight(
                    Math.max(
                      NOTE_LINE_HEIGHT,
                      Math.ceil(e.nativeEvent.contentSize.height)
                    )
                  )
                }
                onFocus={() => setNoteFocused(true)}
                onBlur={() => {
                  setNoteFocused(false);
                  if (!notes?.trim()) setNoteOpen(false);
                }}
                // Vacía, dice para qué sirve: sin pista era una línea invisible.
                placeholder={t('Ej: banco a 30°, agarre ancho…')}
                placeholderTextColor={theme.colors.textMuted}
                accessibilityLabel={t('Nota del ejercicio')}
                multiline
                textAlignVertical="top"
                maxLength={EXERCISE_NOTE_MAX_LENGTH}
              />
              {/* Borrar (con texto) y terminar (escribiendo), a la derecha. */}
              {hasNote && (
                <Pressable
                  onPress={deleteNote}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.noteAction,
                    pressed && styles.noteActionPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={t('Borrar nota')}
                >
                  <MaterialCommunityIcons
                    name="trash-can-outline"
                    size={18}
                    color={theme.colors.textSecondary}
                  />
                </Pressable>
              )}
              {noteFocused && (
                <Pressable
                  onPress={() => noteInputRef.current?.blur()}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.noteAction,
                    styles.noteActionDone,
                    pressed && styles.noteActionPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={t('Terminar nota')}
                >
                  <MaterialCommunityIcons
                    name="check"
                    size={16}
                    color={theme.colors.onGold}
                  />
                </Pressable>
              )}
            </Animated.View>
          )}

          {/* En curso (o pidiendo una serie extra): las cajas de peso × reps */}
          {showInputs && (
            <Animated.View
              entering={fadeIn}
              exiting={fadeOut}
              layout={layoutTransition}
              style={styles.inputBlock}
            >
              {/* Peso y reps: cada campo es UNA pieza, la cifra arriba y − | +
                  en su pie, dentro del mismo contorno. La cifra llega rellena
                  con lo sugerido (en tinta normal: es lo que se guardará) y
                  tocarla la selecciona entera, así que teclear la sustituye. */}
              <View style={styles.inputRow}>
                <View style={styles.inputField}>
                  <Text
                    style={styles.inputLabel}
                    maxFontSizeMultiplier={INPUT_LABEL_MAX_FONT_SCALE}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                  >
                    {weightLabel}
                  </Text>
                  <View style={styles.fieldBox}>
                    <TextInput
                      style={styles.bigInput}
                      // La cifra ya es grande y vive en una caja fija: con la
                      // letra del sistema al máximo se cortaba.
                      maxFontSizeMultiplier={1.2}
                      value={shownWeight()}
                      placeholder="0"
                      placeholderTextColor={theme.colors.textMuted}
                      onChangeText={(txt) =>
                        setWeightValue(sanitizeDecimalInput(txt))
                      }
                      selectTextOnFocus
                      keyboardType="decimal-pad"
                      returnKeyType="next"
                      blurOnSubmit={false}
                      onSubmitEditing={() => repsInputRef.current?.focus()}
                      maxLength={6}
                      inputAccessoryViewID={keyboardAccessory}
                      accessibilityLabel={weightLabel}
                    />
                    {stepper(stepWeight, t('Bajar peso'), t('Subir peso'))}
                  </View>
                </View>

                <Text style={styles.timesGlyph}>×</Text>

                <View style={styles.inputField}>
                  {/* El rango objetivo, junto al número que se teclea. Rótulo
                      corto ("REPS") para que quepa a la misma letra que el del
                      peso; si aun así no cabe (un rango largo), encoge. */}
                  <Text
                    style={styles.inputLabel}
                    maxFontSizeMultiplier={INPUT_LABEL_MAX_FONT_SCALE}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                  >
                    {isTimeBased ? t('Segundos') : t('Reps')}
                    {targetReps ? ` · ${targetReps}` : ''}
                  </Text>
                  <View style={styles.fieldBox}>
                    <TextInput
                      ref={repsInputRef}
                      style={styles.bigInput}
                      // La cifra ya es grande y vive en una caja fija: con la
                      // letra del sistema al máximo se cortaba.
                      maxFontSizeMultiplier={1.2}
                      value={shownReps()}
                      placeholder="0"
                      placeholderTextColor={theme.colors.textMuted}
                      onChangeText={(txt) =>
                        setRepsValue(sanitizeIntInput(txt))
                      }
                      selectTextOnFocus
                      keyboardType="number-pad"
                      returnKeyType="done"
                      maxLength={4}
                      inputAccessoryViewID={keyboardAccessory}
                      accessibilityLabel={
                        isTimeBased ? t('Segundos') : t('Repeticiones')
                      }
                    />
                    {stepper(
                      stepReps,
                      isTimeBased
                        ? t('Bajar segundos')
                        : t('Bajar repeticiones'),
                      isTimeBased
                        ? t('Subir segundos')
                        : t('Subir repeticiones')
                    )}
                  </View>
                </View>
              </View>

              {platesLine ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.platesRow,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={onEditBar}
                  hitSlop={{ top: 8, bottom: 6, left: 12, right: 12 }}
                  accessibilityRole="button"
                  accessibilityLabel={platesLine}
                  accessibilityHint={t('Cambiar el peso de la barra')}
                >
                  <Text style={styles.platesText} numberOfLines={1}>
                    {platesLine}
                  </Text>
                  <MaterialCommunityIcons
                    name="pencil"
                    size={13}
                    color={theme.colors.primary}
                  />
                </Pressable>
              ) : null}

              {/* Botón principal: añadir serie. Ancho, fijo bajo las casillas y
                  el MISMO en todas las series: es la acción más repetida de la
                  app y se pulsa sin mirar, con una mano. Dice la serie que entra
                  ("Añadir 3.ª serie"); el dato ya está en las casillas. */}
              {addButton}
              {/* La serie extra y la corrección se abren a mano: que también se
                  puedan cerrar sin guardar nada. */}
              {(isMaxSetsReached || isEditing) && (
                <Pressable
                  style={({ pressed }) => [
                    styles.extraSetButton,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={() => {
                    if (isEditing) {
                      endEdit();
                      return;
                    }
                    setExtraSetOpen(false);
                    setWeightValue(null);
                    setRepsValue(null);
                    Keyboard.dismiss();
                  }}
                  hitSlop={4}
                  accessibilityRole="button"
                >
                  <Text style={styles.extraSetText}>{t('Cancelar')}</Text>
                </Pressable>
              )}
              {!!keyboardAccessory && (
                <InputAccessoryView nativeID={keyboardAccessory}>
                  <View style={styles.keyboardBar}>{addButton}</View>
                </InputAccessoryView>
              )}
            </Animated.View>
          )}

          {/* Series insertadas (peso × reps), justo BAJO las cajas: lo que acabas
              de meter aparece donde ya estás mirando al teclear. */}
          {hasAddedSets && (
            <Animated.View
              entering={fadeIn}
              exiting={fadeOut}
              layout={layoutTransition}
              style={styles.resultsBlock}
            >
              {renderSeriesRow()}
            </Animated.View>
          )}

          {/* Objetivo cumplido: las casillas se van, y una serie de más se pide
              aquí. Enlace secundario: completar sigue pasando solo al
              siguiente ejercicio. */}
          {!showInputs && (
            <Animated.View
              entering={fadeIn}
              exiting={fadeOut}
              layout={layoutTransition}
              style={styles.extraSetBlock}
            >
              <Pressable
                style={({ pressed }) => [
                  styles.extraSetButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={() => setExtraSetOpen(true)}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={t('Serie extra')}
              >
                <MaterialCommunityIcons
                  name="plus"
                  size={16}
                  color={theme.colors.primary}
                />
                <Text style={styles.extraSetText}>{t('Serie extra')}</Text>
              </Pressable>
            </Animated.View>
          )}

          {/* Cronómetro del ejercicio, bajo las series. */}
          {showInputs && stopwatchVisible && (
            <Animated.View
              entering={fadeIn}
              exiting={fadeOut}
              layout={layoutTransition}
              style={styles.afterSeriesBlock}
            >
              {/* Sin caja ni rótulo: DÍGITOS sueltos bajo las casillas, con un
                  botón redondo de arrancar/parar. El descanso entre series es un
                  BLOQUE que se rellena de izquierda a derecha, flotando al pie;
                  este es texto liso dentro de la tarjeta, y cuenta hacia
                  arriba: se distinguen sin tener que leer. */}
              <View style={styles.stopwatchRow}>
                <Pressable
                  style={({ pressed }) => [
                    styles.stopwatchToggle,
                    timerRunning
                      ? styles.stopwatchToggleStop
                      : styles.stopwatchToggleStart,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={timerRunning ? stopTimer : startTimer}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    timerRunning ? t('Parar') : t('Cronometrar el ejercicio')
                  }
                >
                  <MaterialCommunityIcons
                    name={timerRunning ? 'stop' : 'play'}
                    size={18}
                    color={theme.colors.onDanger}
                  />
                </Pressable>
                <Text
                  style={[
                    styles.stopwatchDisplay,
                    timerTargetReached && styles.stopwatchDisplayReached,
                  ]}
                >
                  {formatTimerDisplay(timerSeconds)}
                </Text>
                {/* Hasta cuándo aguantar: el objetivo, junto a la cuenta. */}
                {timerTarget > 0 && (
                  <Text style={styles.stopwatchTarget}>
                    {t('hasta {n} s', { n: timerTarget })}
                  </Text>
                )}
                {/* Por tiempo no hace falta: parar ya lo apunta. */}
                {!isTimeBased && timerSeconds > 0 && !timerRunning && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.stopwatchUse,
                      pressed && styles.buttonPressed,
                    ]}
                    onPress={useTimerAsReps}
                    accessibilityRole="button"
                    accessibilityLabel={t('Usar {n}s', { n: timerSeconds })}
                  >
                    <MaterialCommunityIcons
                      name="check"
                      size={16}
                      color={theme.colors.onGold}
                    />
                    <Text style={styles.stopwatchUseText}>
                      {t('Usar {n}s', { n: timerSeconds })}
                    </Text>
                  </Pressable>
                )}
              </View>
            </Animated.View>
          )}

          {/* Acciones raras del ejercicio (nota, cronómetro, saltar): menú
              desplegable anclado al ⋯ de la cabecera, con el mismo dibujo que
              el de la barra superior. */}
          <AnchorMenu
            visible={showActions}
            onClose={() => setShowActions(false)}
            anchorRef={actionsButtonRef}
            items={[
              {
                icon: 'pin-outline',
                label: hasNote
                  ? t('Editar nota del ejercicio')
                  : t('Añadir nota del ejercicio'),
                onPress: openNote,
              },
              // Cronómetro en cualquier ejercicio (no solo si el objetivo lleva
              // escrita una unidad de tiempo). Ya a la vista, no se ofrece.
              ...(!stopwatchVisible
                ? [
                    {
                      icon: 'timer-outline',
                      label: t('Cronometrar el ejercicio'),
                      onPress: () => setShowStopwatch(true),
                    } as AnchorMenuItem,
                  ]
                : []),
              // Cierra el ejercicio rellenando con guiones (series omitidas) las
              // que falten hasta el objetivo. Ya completado no hay nada que
              // saltar, así que no se ofrece.
              ...(!isMaxSetsReached
                ? [
                    {
                      icon: 'skip-forward',
                      label: hasAddedSets
                        ? t('Saltar resto')
                        : t('Saltar ejercicio'),
                      onPress: onFinishExercise,
                    } as AnchorMenuItem,
                  ]
                : []),
            ]}
          />
        </LayoutAnimationConfig>
      </Animated.View>
      {extra && <View pointerEvents="none" style={styles.extraRing} />}
    </View>
  );
}

// Ordinal de la serie para el botón de añadir: "3.ª" / "3rd".
function ordinal(n: number): string {
  if (language !== 'en') return `${n}.ª`;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

// Flecha +/- de un stepper: un toque da un paso y mantener pulsado lo repite
// (acelerando). Nada se aplica al APOYAR el dedo: antes el primer paso iba en
// `onPressIn`, y arrastrar para hacer scroll empezando sobre la flecha subía
// el peso. `onPress` y `onLongPress` no llegan si el scroll se queda el gesto.
function StepButton({
  icon,
  label,
  accent,
  onStep,
  onHoldStart,
  onHoldStop,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  accent: string;
  onStep: () => void;
  onHoldStart: (fn: () => void) => void;
  onHoldStop: () => void;
}) {
  // Cada paso lleva su roce del vibrador, también los que repite el mantener.
  const step = () => {
    haptics.step();
    onStep();
  };
  return (
    <Pressable
      onPress={step}
      onLongPress={() => onHoldStart(step)}
      delayLongPress={320}
      onPressOut={onHoldStop}
      // Solo hacia abajo: hacia arriba está la cifra.
      hitSlop={{ bottom: 6 }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.stepBtn,
        pressed && styles.stepBtnPressed,
      ]}
    >
      <MaterialCommunityIcons name={icon} size={26} color={theme.colors.text} />
    </Pressable>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    container: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.lg,
      marginTop: 8,
      marginBottom: 8,
      padding: 16,
      overflow: 'hidden',
      ...theme.shadow.soft,
    },
    // Anillo azul del adicional, por dentro del borde de oro.
    extraRing: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderWidth: 3,
      borderColor: theme.colors.emoji_blue,
      borderRadius: theme.borderRadius.lg,
    },

    // Cabecera: la vez anterior a la izquierda y el ⋯ a la derecha, arriba los
    // dos (la nota anterior puede alargar el contexto).
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 12,
      marginBottom: 6,
    },
    headerContext: {
      flex: 1,
      minWidth: 0,
    },
    headerActions: {
      flexDirection: 'row',
      gap: 8,
    },
    headerAction: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: theme.colors.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
    },

    // Resultados insertados (bloque único, bajo las cajas de peso × reps).
    // Solo margen superior: la separación con lo que venga debajo la pone ese
    // bloque, porque en React Native los márgenes no se colapsan.
    resultsBlock: {
      marginTop: 16,
    },
    seriesRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 6,
    },
    // Envoltorio de cada burbuja: solo da el marco de posición a la ×, que va
    // absoluta DENTRO de sus límites (fuera, con offsets negativos, Android la
    // recorta).
    serieTagWrap: {
      position: 'relative',
    },
    // × de borrar la serie, en la esquina superior derecha de su burbuja. Sin
    // borde ni fondo propios: la forma la pone el icono `close-circle`. El área
    // de toque real la agranda su `hitSlop`.
    serieTagRemove: {
      position: 'absolute',
      top: 2,
      right: 2,
      width: SERIE_REMOVE_SIZE,
      height: SERIE_REMOVE_SIZE,
      alignItems: 'center',
      justifyContent: 'center',
    },
    // Lápiz, trofeo (si es récord) y dato, en fila. Con la × dentro, el dato se
    // aparta de ella por la derecha.
    serieTag: {
      flexDirection: 'row',
      gap: 5,
      paddingLeft: 11,
      paddingRight: 22,
      paddingVertical: 10,
      borderRadius: theme.borderRadius.sm,
      minWidth: 56,
      alignItems: 'center',
      justifyContent: 'center',
    },
    // La que se está corrigiendo: con el contorno de lo elegido.
    serieTagEditing: {
      borderWidth: 2,
      borderStyle: 'solid',
      borderColor: theme.colors.primaryLine,
      paddingLeft: 9,
      paddingRight: 20,
      paddingVertical: 8,
    },
    // Serie extra: sin relleno y con contorno discontinuo del acento (el
    // `borderColor` lo pone quien la pinta): apuntada, pero aparte del plan.
    // El padding cede lo que gana el borde para medir lo mismo que las demás.
    serieTagExtra: {
      borderWidth: 1.5,
      borderStyle: 'dashed',
      paddingLeft: 9.5,
      paddingRight: 20.5,
      paddingVertical: 8.5,
    },
    serieTagText: {
      fontWeight: '700',
      fontSize: 15,
      letterSpacing: 0.2,
    },
    improvementBadge: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: theme.borderRadius.pill,
      alignSelf: 'center',
    },
    noImprovementText: {
      fontSize: 15,
      fontWeight: '700',
      lineHeight: 18,
    },

    // Contexto (anterior o aviso de descarga): texto suelto, sin caja. Alto
    // mínimo el del ⋯ para que la línea quede centrada con él.
    contextBlock: {
      minHeight: 38,
      justifyContent: 'center',
      gap: 3,
    },
    contextItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    contextLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.textSecondary,
    },
    contextLabelDeload: {
      color: theme.colors.emoji_blue,
    },
    contextValue: {
      fontSize: 14,
      color: theme.colors.text,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
      flex: 1,
    },
    contextValueQuiet: {
      color: theme.colors.textSecondary,
    },
    contextValueCurrent: {
      color: theme.colors.text,
    },
    // Primera vez con el ejercicio: frase, no rótulo + dato.
    contextFirstTime: {
      flex: 1,
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.textSecondary,
    },
    // Origen de la referencia: bajo el dato, alineado con el rótulo.
    referenceSource: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingLeft: 21,
    },
    referenceSourceText: {
      flex: 1,
      fontSize: 12,
      fontWeight: '500',
      color: theme.colors.textMuted,
    },
    // Nota propia
    noteOwnBlock: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      backgroundColor: theme.colors.inputBg,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    // Todo se alinea a la PRIMERA línea, centrada en la altura de los botones
    // redondos (26): con una línea la nota queda centrada en su caja, y con
    // varias el icono y la papelera se quedan arriba, junto a esa primera.
    noteOwnIcon: {
      marginTop: (NOTE_ACTION_SIZE - 15) / 2,
    },
    noteOwnInput: {
      flex: 1,
      padding: 0,
      marginVertical: (NOTE_ACTION_SIZE - NOTE_LINE_HEIGHT) / 2,
      fontSize: 13,
      lineHeight: NOTE_LINE_HEIGHT,
    },
    // Borrar / terminar la nota: botones redondos pequeños a la derecha.
    noteAction: {
      width: NOTE_ACTION_SIZE,
      height: NOTE_ACTION_SIZE,
      borderRadius: NOTE_ACTION_SIZE / 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    noteActionDone: {
      backgroundColor: theme.colors.primaryFill,
    },
    noteActionPressed: {
      opacity: 0.6,
    },

    // Bloque de inputs: se separa él mismo del contexto (o de la nota).
    inputBlock: {
      gap: 12,
      marginTop: 12,
    },
    // Cronómetro, bajo las series.
    afterSeriesBlock: {
      gap: 16,
      marginTop: 16,
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
    },
    // Discos por lado: dato de apoyo bajo las casillas, centrado. El lápiz dice
    // que se toca (cambia el peso de la barra).
    platesRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
      gap: 6,
      marginTop: 8,
    },
    platesText: {
      flexShrink: 1,
      fontSize: 12,
      fontWeight: '600',
      color: theme.colors.textSecondary,
      textAlign: 'center',
      fontVariant: ['tabular-nums'],
    },
    progressionText: {
      color: theme.colors.success,
      fontWeight: '600',
    },
    inputField: {
      flex: 1,
      gap: INPUT_FIELD_GAP,
    },
    inputLabel: {
      fontSize: 13,
      // Alto fijo: si el rótulo encoge para caber, la casilla no sube.
      lineHeight: INPUT_LABEL_LINE,
      height: INPUT_LABEL_HEIGHT,
      fontWeight: '600',
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    // Un campo = una pieza: un solo contorno redondeado con la cifra arriba y
    // − | + en el pie. Antes eran tres cajas sueltas con su borde cada una.
    fieldBox: {
      borderRadius: theme.borderRadius.md,
      borderWidth: 1.5,
      borderColor: theme.colors.cardBorder,
      backgroundColor: theme.colors.inputBg,
      overflow: 'hidden',
    },
    // La cifra, lo más grande de la pantalla: se lee con el móvil en el banco.
    // Sin borde propio (lo pone `fieldBox`).
    bigInput: {
      height: INPUT_HEIGHT,
      paddingVertical: 0,
      paddingHorizontal: 8,
      fontSize: 38,
      lineHeight: 48,
      fontFamily: theme.fonts.display,
      textAlign: 'center',
      textAlignVertical: 'center',
      color: theme.colors.text,
    },
    // Pie del campo: − | + a partes iguales (~60 × 44, 50 de alto contando
    // el `hitSlop`), separados de la cifra y entre sí por un filete.
    stepperRow: {
      flexDirection: 'row',
      height: 46,
    },
    stepperDivider: {
      width: 1,
      backgroundColor: theme.colors.inputBg,
    },
    stepBtn: {
      flex: 1,
      backgroundColor: theme.colors.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepBtnPressed: {
      backgroundColor: theme.colors.border,
    },
    // Centrado en vertical con las cifras (no con las flechas); el 1,5 es el
    // borde de `fieldBox`.
    timesGlyph: {
      fontSize: 22,
      lineHeight: TIMES_GLYPH_LINE,
      fontWeight: '700',
      color: theme.colors.textMuted,
      marginTop:
        INPUT_LABEL_HEIGHT +
        INPUT_FIELD_GAP +
        1.5 +
        (INPUT_HEIGHT - TIMES_GLYPH_LINE) / 2,
    },

    // Botón principal añadir
    addButton: {
      minHeight: 58,
      borderRadius: theme.borderRadius.pill,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      ...theme.shadow.soft,
    },
    keyboardBar: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: theme.colors.surface,
    },
    addButtonPressed: {
      opacity: 0.9,
      transform: [{ scale: 0.99 }],
    },
    addButtonText: {
      color: theme.colors.onGold,
      fontWeight: '700',
      fontSize: 17,
    },

    buttonPressed: {
      opacity: 0.75,
    },

    // "Serie extra": enlace secundario (superficie y borde neutros, tinta de
    // oro), para que no compita con nada del ejercicio ya hecho.
    extraSetBlock: {
      marginTop: 12,
      alignItems: 'flex-start',
    },
    extraSetButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minHeight: 40,
      paddingHorizontal: 14,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      backgroundColor: theme.colors.surfaceAlt,
    },
    extraSetText: {
      color: theme.colors.primary,
      fontWeight: '700',
      fontSize: 14,
    },

    // Cronómetro del ejercicio: una fila lisa, sin caja.
    stopwatchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    stopwatchToggle: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stopwatchToggleStart: { backgroundColor: theme.colors.success },
    stopwatchToggleStop: { backgroundColor: theme.colors.error },
    // Tinta de texto, NO el oro: el oro es del descanso.
    stopwatchDisplay: {
      fontSize: 30,
      fontWeight: '700',
      color: theme.colors.text,
      letterSpacing: 2,
      fontVariant: ['tabular-nums'],
    },
    stopwatchDisplayReached: {
      color: theme.colors.success,
    },
    stopwatchTarget: {
      flexShrink: 1,
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    stopwatchUse: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginLeft: 'auto',
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: theme.borderRadius.sm,
      backgroundColor: theme.colors.primaryFill,
    },
    stopwatchUseText: {
      color: theme.colors.onGold,
      fontWeight: '700',
      fontSize: 14,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
