import { subscribeTheme } from '@lib/themeStore';
import React, {
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AppState,
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { Text } from './AppText';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import { getCatalogExercise, thumbUrl } from '@data/exerciseCatalog';
import { buildTargetReps, ExerciseForm } from '@lib/exerciseForm';
import { ConfirmModal } from './ConfirmModal';
import { ExerciseGifButton, GifCornerBadge } from './ExerciseGifButton';
import { FitText } from './FitText';
import { SortableGrid } from './SortableGrid';
import { TrendDelta } from './TrendDelta';

// Misma retícula que el menú del perfil (ProfileScreen): tres casillas por
// fila con el mismo hueco entre ellas. Ya no son cuadradas (ver `tile`): el
// GIF entero pide más alto que ancho.
const COLUMNS = 3;
const GAP = 12;
// Registro (`selection`): ruleta horizontal (ver `ExerciseWheel`). Todas las
// tarjetas se maquetan a WHEEL_BIG y se ESCALAN: a tamaño completo en el centro
// y a WHEEL_SMALL fuera (textos incluidos).
const WHEEL_BIG = 158;
const WHEEL_SMALL = 104;
const WHEEL_GAP = 10;
const WHEEL_SMALL_SCALE = WHEEL_SMALL / WHEEL_BIG;
// Medidas verticales de la tarjeta. Van fijas (no medidas) porque sus dos caras
// se superponen y tienen que coincidir al píxel.
const WHEEL_PADDING = 8;
const WHEEL_PLATE_HEIGHT = 104;
const WHEEL_PLATE_GAP = 6;
const WHEEL_NAME_LINES = 2;
const WHEEL_NAME_FONT_SIZE = 14;
const WHEEL_NAME_LINE_HEIGHT = 17;
const WHEEL_SEGMENT_HEIGHT = 6;
const WHEEL_FOOT_HEIGHT = 22;
const WHEEL_FACE_GAP = 6;
// Con más series que estas los tramos quedan en puntos: solo el recuento.
const WHEEL_MAX_SEGMENTS = 8;
// El abanico: lo que se inclina y lo que baja una tarjeta por cada paso que se
// aleja del centro (hasta WHEEL_FAN_STEPS, que más allá ya no se ve).
const WHEEL_TILT = 3.5;
const WHEEL_DROP = 10;
const WHEEL_FAN_STEPS = 2;
// Distancia al centro (en pasos) entre la que la tarjeta pasa de oro a neutra.
// Tramo corto: con las dos caras a medias, las dos tintas se anulan y el nombre
// no se lee.
const WHEEL_GOLD_RANGE = [0.38, 0.62];
// Paso del encaje: lo que separa dos casillas pequeñas.
const WHEEL_STEP = WHEEL_SMALL + WHEEL_GAP;
// Lo que se apartan las vecinas cuando la del centro está grande.
const WHEEL_PUSH = (WHEEL_BIG - WHEEL_SMALL) / 2;
const WHEEL_BIG_HEIGHT =
  WHEEL_PADDING * 2 +
  WHEEL_PLATE_HEIGHT +
  WHEEL_PLATE_GAP +
  WHEEL_NAME_LINES * WHEEL_NAME_LINE_HEIGHT +
  WHEEL_FACE_GAP +
  WHEEL_SEGMENT_HEIGHT +
  WHEEL_FACE_GAP / 2 +
  WHEEL_FOOT_HEIGHT;
// Un respiro para que el ScrollView no recorte el canto de la tarjeta.
const WHEEL_ROOM = 2;
const WHEEL_HEIGHT = WHEEL_BIG_HEIGHT + WHEEL_ROOM * 2;
// Soltar sin inercia: espera antes de elegir (ver `endDrag`).
const SETTLE_FALLBACK_MS = 150;
// Al volver a la app: espera a que la ventana recupere su tamaño antes de
// recolocar la ruleta en la elegida.
const WHEEL_RESUME_SETTLE_MS = 300;
// Lo que hay que arrastrar la ruleta para que gire (~30% del paso entre
// casillas). Android, con `snapToInterval`, salta a la casilla siguiente con
// CUALQUIER impulso al soltar, por pequeño que sea el arrastre: un roce sin
// querer cambiaba de ejercicio. Por debajo de esto, la ruleta vuelve a su
// casilla (y se nota como una pequeña resistencia).
const WHEEL_DRAG_THRESHOLD = WHEEL_STEP * 0.3;
// Pista del día bajo la ruleta: el tramo se ve fino, pero se toca en
// TRACK_HIT_HEIGHT de alto (de pie y con prisa). Desde dos ejercicios.
const TRACK_HEIGHT = 5;
const TRACK_SELECTED_HEIGHT = 10;
const TRACK_HIT_HEIGHT = 40;
const TRACK_MIN = 2;
// Líneas que reserva el nombre (centrado en ese hueco si ocupa menos).
const NAME_LINES = 3;
const NAME_FONT_SIZE = 11;
const NAME_LINE_HEIGHT = 14;
// Alto de la fila de lápiz y papelera en edición (y del hueco que la iguala
// en la casilla de añadir).
const ACTIONS_HEIGHT = 32;
// Alto de la franja del asa (ver `SortableGrid`).
const HANDLE_HEIGHT = 22;

export interface ExerciseTile {
  id: string;
  name: string;
  catalogId?: string;
  targetSets?: number | string;
  targetReps?: number | string;
  /** Ejercicio adicional del registro (no es del día): marca azul. */
  extra?: boolean;
}

/** Filas del editor → casillas, con el plan escrito como en lectura. */
export function exerciseTilesFromForms(rows: ExerciseForm[]): ExerciseTile[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    catalogId: row.catalogId,
    targetSets: row.sets,
    targetReps: buildTargetReps(row),
  }));
}

/** Lo que hace falta para editar los ejercicios en la propia cuadrícula. */
export interface ExerciseTileEditing {
  onEdit: (id: string) => void;
  /** Ya confirmado: la cuadrícula pregunta antes de llamarlo. */
  onRemove: (id: string) => void;
  onMove: (from: number, to: number) => void;
  onAdd: () => void;
  /** Un día guardado no puede quedarse sin ejercicios. */
  canRemove: boolean;
}

/** Cómo va un ejercicio en el registro (pie de su casilla). */
export interface ExerciseTileProgress {
  /** Series hechas de verdad (las saltadas no cuentan). */
  done: number;
  /** Objetivo de series (0: sin objetivo). */
  target: number;
  completed: boolean;
  /** Lleva nota escrita: marca en la miniatura. */
  hasNote?: boolean;
  /** Mejora frente a la vez anterior, si ya hay con qué comparar. */
  trend?: { percent: number; isImproved: boolean } | null;
}

/** El registro: una tarjeta elegida (la de oro) cuyo panel va debajo. */
export interface ExerciseTileSelection {
  selectedId: string | null;
  onSelect: (id: string) => void;
  progressOf: (id: string) => ExerciseTileProgress;
  /** Fija un GIF del catálogo al ejercicio (desde la lupa de la elegida). */
  onAssignGif?: (id: string, catalogId: string) => void;
  /** "+" al final de la ruleta: añadir un ejercicio adicional a la sesión. */
  onAdd?: () => void;
  /**
   * Padding lateral de la pantalla: la tira sangra hasta el borde (las
   * casillas se deslizan por debajo) y arranca alineada con el resto.
   */
  inset?: number;
}

interface ExerciseTileGridProps {
  exercises: ExerciseTile[];
  /** Si llega, la cuadrícula está en edición (ver `ExerciseTileEditing`). */
  editing?: ExerciseTileEditing;
  /** Si llega, cada casilla se elige con un toque (ver `ExerciseTileSelection`). */
  selection?: ExerciseTileSelection;
  /**
   * Solo en lectura: abre la evolución de un ejercicio (Progreso por
   * ejercicio). Nombre y pie de la casilla pasan a enlace, con el icono de la
   * gráfica, si `hasEvolution` dice que ya hay historial con el que dibujarla.
   */
  evolution?: ExerciseTileEvolution;
}

/** Acceso desde cada casilla a la evolución de su ejercicio. */
export interface ExerciseTileEvolution {
  hasEvolution: (exercise: ExerciseTile) => boolean;
  onOpen: (exercise: ExerciseTile) => void;
}

/**
 * Los ejercicios de un día como cuadrícula de casillas (el mismo dibujo que
 * la ruleta del registro): la placa blanca con el GIF entero arriba y debajo el
 * nombre y series x reps, en gris y pequeño. Lo usan la ficha de la rutina propia, la de
 * una rutina de la comunidad y "Nueva rutina", para que un día se vea igual en
 * todas.
 *
 * En edición la cuadrícula NO cambia de forma: cada casilla gana una barrita
 * arriba para arrastrarla a cualquier hueco, y lápiz (abre el editor) y
 * papelera (pide confirmación) abajo; al final, una casilla "+" para añadir.
 * Antes editar cambiaba a una lista vertical de nombres sin GIF: otra
 * pantalla distinta para el mismo día.
 *
 * El GIF no se recorta (`fitMode="contain"`): se ve el movimiento entero, y
 * la casilla crece en alto lo que haga falta.
 *
 * En el registro (`selection`) son otra cosa: una ruleta de tarjetas en la que
 * la elegida se rellena de oro y dice las series hechas (`ExerciseWheel`). El
 * panel para meterlas lo pinta el registro debajo.
 *
 * En lectura, con `evolution`, el nombre y el pie de cada ejercicio ya
 * entrenado llevan a su gráfica y sus récords (el GIF sigue reproduciéndose
 * con su propio toque).
 */
export function ExerciseTileGrid({
  exercises,
  editing,
  selection,
  evolution,
}: ExerciseTileGridProps) {
  const [toRemove, setToRemove] = useState<ExerciseTile | null>(null);

  if (editing) {
    const removeName = toRemove?.name.trim();
    return (
      <>
        <SortableGrid
          items={exercises}
          keyOf={(exercise) => exercise.id}
          columns={COLUMNS}
          gap={GAP}
          onMove={editing.onMove}
          renderItem={(exercise, handle) => (
            <EditableTile
              exercise={exercise}
              handle={handle}
              canRemove={editing.canRemove}
              onEdit={() => editing.onEdit(exercise.id)}
              onRemove={() => setToRemove(exercise)}
            />
          )}
          trailing={<AddTile onPress={editing.onAdd} />}
        />
        <ConfirmModal
          visible={!!toRemove}
          icon="trash-can-outline"
          title={t('¿Quitar el ejercicio?')}
          message={
            removeName
              ? t('"{name}" desaparecerá de este día de la rutina.', {
                  name: removeName,
                })
              : t('El ejercicio desaparecerá de este día de la rutina.')
          }
          confirmLabel={t('Quitar')}
          onConfirm={() => {
            if (toRemove) editing.onRemove(toRemove.id);
            setToRemove(null);
          }}
          onCancel={() => setToRemove(null)}
        />
      </>
    );
  }

  if (selection) {
    return <ExerciseWheel exercises={exercises} selection={selection} />;
  }

  const columns = COLUMNS;
  const rows: ExerciseTile[][] = [];
  for (let i = 0; i < exercises.length; i += columns) {
    rows.push(exercises.slice(i, i + columns));
  }

  return (
    <View style={styles.grid}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((exercise) => {
            const openEvolution =
              evolution && evolution.hasEvolution(exercise)
                ? () => evolution.onOpen(exercise)
                : undefined;
            return (
              <View key={exercise.id} style={[styles.tile, styles.tileFlex]}>
                {exercise.catalogId ? (
                  <View style={styles.gifWrap}>
                    <ExerciseGifButton
                      name={exercise.name}
                      catalogId={exercise.catalogId}
                      fitMode="contain"
                      style={styles.gif}
                    />
                  </View>
                ) : (
                  <GifPlaceholder />
                )}
                {openEvolution ? (
                  <EvolutionLink name={exercise.name} onPress={openEvolution}>
                    <TileName name={exercise.name} />
                  </EvolutionLink>
                ) : (
                  <TileName name={exercise.name} />
                )}
                {openEvolution ? (
                  <EvolutionLink
                    name={exercise.name}
                    onPress={openEvolution}
                    style={styles.setsLink}
                  >
                    <TileSets exercise={exercise} />
                    <MaterialCommunityIcons
                      name="chart-line"
                      size={13}
                      color={theme.colors.primary}
                    />
                  </EvolutionLink>
                ) : (
                  <TileSets exercise={exercise} />
                )}
              </View>
            );
          })}
          {/* Huecos vacíos en la última fila para que las casillas que sí hay
              no se estiren y midan lo mismo que las demás. */}
          {row.length < columns &&
            Array.from({ length: columns - row.length }).map((_, i) => (
              <View key={`spacer-${i}`} style={styles.spacer} />
            ))}
        </View>
      ))}
    </View>
  );
}

// Hueco fijo de tres líneas con el nombre centrado en
// vertical: así todos los GIF de una fila quedan a la misma altura tenga el
// nombre una línea o tres. El que no cabe baja de letra, nunca se corta.
function TileName({ name }: { name: string }) {
  const trimmed = name.trim();
  return (
    <View style={styles.nameBox}>
      <FitText
        key={trimmed}
        style={[styles.name, !trimmed && styles.nameEmpty]}
        maxHeight={NAME_LINES * NAME_LINE_HEIGHT}
        fontSize={NAME_FONT_SIZE}
        lineHeight={NAME_LINE_HEIGHT}
      >
        {trimmed || t('Sin nombre')}
      </FitText>
    </View>
  );
}

// Nombre o pie de una casilla que llevan a la evolución del ejercicio: el
// mismo acceso que "Ver evolución" en el Detalle de una sesión.
function EvolutionLink({
  name,
  onPress,
  style,
  children,
}: {
  name: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.evolutionLink,
        style,
        pressed && styles.evolutionLinkPressed,
      ]}
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={t('Ver evolución de {name}', {
        name: name.trim() || t('Sin nombre'),
      })}
    >
      {children}
    </Pressable>
  );
}

function TileSets({ exercise }: { exercise: ExerciseTile }) {
  return (
    <Text style={styles.sets} numberOfLines={1}>
      {exercise.targetSets || '-'}×{exercise.targetReps || '-'}
    </Text>
  );
}

// Sin GIF asignado: la misma placa blanca con una mancuerna tenue, como en la
// ruleta, para que los nombres queden a la misma altura.
function GifPlaceholder() {
  return (
    <View style={styles.gifPlaceholder}>
      <MaterialCommunityIcons
        name="dumbbell"
        size={30}
        color={theme.colors.onGold}
        style={styles.placeholderIcon}
      />
    </View>
  );
}

// Miniatura quieta del catálogo: en edición la casilla se pulsa para otra cosa,
// no para ver el GIF.
function TileThumb({ catalogId }: { catalogId?: string }) {
  const catalogExercise = getCatalogExercise(catalogId);
  if (!catalogExercise) return <GifPlaceholder />;
  return (
    <View style={styles.gifWrap}>
      <Image
        source={{ uri: thumbUrl(catalogExercise) }}
        style={styles.thumb}
        resizeMode="contain"
      />
    </View>
  );
}

/**
 * Registro: los ejercicios como una ruleta horizontal de tarjetas en abanico. Se
 * arrastra la fila y la que queda en el centro es la elegida: se rellena de ORO
 * (el mismo lenguaje que la hero de Inicio) y su panel sale debajo. Al soltar,
 * la más cercana se encaja sola (`snapToInterval`). Tamaño, inclinación y oro
 * siguen al dedo: el oro pasa de una tarjeta a otra según se acercan al centro
 * (`WheelSlot`, `WheelCard`).
 *
 * Tocar una tarjeta la lleva al centro; y si la elegida cambia desde fuera
 * (al completar un ejercicio se pasa al siguiente), la ruleta gira sola.
 */
function ExerciseWheel({
  exercises,
  selection,
}: {
  exercises: ExerciseTile[];
  selection: ExerciseTileSelection;
}) {
  const { selectedId, inset = 0 } = selection;
  const scrollRef = useRef<Animated.ScrollView>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const selectedIndex = exercises.findIndex((e) => e.id === selectedId);
  const scrollX = useSharedValue(Math.max(0, selectedIndex) * WHEEL_STEP);
  // Primera colocación sin animación: al entrar, la ruleta ya está en su sitio.
  const placedRef = useRef(false);
  const draggingRef = useRef(false);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Dónde estaba la ruleta al empezar a arrastrar, y si un roce la está
  // devolviendo a su casilla (entonces el asentamiento no elige nada).
  const dragStartXRef = useRef(0);
  const returningRef = useRef(false);

  // Lo último que llegó por props, para los avisos del gesto (que llegan del
  // hilo de UI a funciones estables).
  const latestRef = useRef({
    exercises,
    selectedId,
    onSelect: selection.onSelect,
  });
  latestRef.current = { exercises, selectedId, onSelect: selection.onSelect };

  const cancelSettle = useCallback(() => {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = null;
  }, []);

  // La ruleta se ha parado en `x`: elige el ejercicio del centro.
  const settle = useCallback(
    (x: number) => {
      cancelSettle();
      // Vuelta de un roce: la elegida no cambia.
      if (returningRef.current) {
        returningRef.current = false;
        return;
      }
      const {
        exercises: list,
        selectedId: current,
        onSelect,
      } = latestRef.current;
      const index = Math.min(
        list.length - 1,
        Math.max(0, Math.round(x / WHEEL_STEP))
      );
      const id = list[index]?.id;
      if (id && id !== current) {
        onSelect(id);
        return;
      }
      // Misma casilla pero parada fuera de su sitio (la vuelta a la app cortó
      // el encaje a medias): se recoloca, que si no se quedaba entre dos.
      const home = index * WHEEL_STEP;
      if (Math.abs(x - home) > 1) {
        scrollRef.current?.scrollTo({ x: home, animated: true });
      }
    },
    [cancelSettle]
  );

  const beginDrag = useCallback(
    (x: number) => {
      draggingRef.current = true;
      returningRef.current = false;
      dragStartXRef.current = x;
      cancelSettle();
    },
    [cancelSettle]
  );

  // Al soltar casi siempre sigue un encaje con inercia (y su fin elige). Por
  // si no llega —soltar justo en su sitio—, se elige igual tras un momento.
  // Si el arrastre no llegó al umbral es un roce: la ruleta vuelve a su
  // casilla. El `scrollTo` cancela el salto nativo ya lanzado (el comando
  // aborta la inercia en curso antes de mover).
  const endDrag = useCallback(
    (x: number) => {
      draggingRef.current = false;
      cancelSettle();
      if (Math.abs(x - dragStartXRef.current) < WHEEL_DRAG_THRESHOLD) {
        const home =
          Math.round(dragStartXRef.current / WHEEL_STEP) * WHEEL_STEP;
        returningRef.current = true;
        scrollRef.current?.scrollTo({ x: home, animated: true });
        // Por si la vuelta no dispara fin de inercia: se da por asentada.
        settleTimerRef.current = setTimeout(
          () => settle(home),
          SETTLE_FALLBACK_MS * 3
        );
        return;
      }
      settleTimerRef.current = setTimeout(() => settle(x), SETTLE_FALLBACK_MS);
    },
    [cancelSettle, settle]
  );

  useEffect(() => cancelSettle, [cancelSettle]);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
    },
    onBeginDrag: (e) => {
      runOnJS(beginDrag)(e.contentOffset.x);
    },
    onEndDrag: (e) => {
      runOnJS(endDrag)(e.contentOffset.x);
    },
    onMomentumBegin: () => {
      runOnJS(cancelSettle)();
    },
    onMomentumEnd: (e) => {
      runOnJS(settle)(e.contentOffset.x);
    },
  });

  useEffect(() => {
    if (!viewportWidth || selectedIndex < 0 || draggingRef.current) return;
    const x = selectedIndex * WHEEL_STEP;
    scrollRef.current?.scrollTo({ x, animated: placedRef.current });
    if (!placedRef.current) scrollX.value = x;
    placedRef.current = true;
  }, [selectedIndex, viewportWidth, scrollX]);

  // Al volver a la app (de la ventanita del descanso o de otra app) la ruleta
  // podía quedarse entre dos casillas: el encaje en curso se corta al salir y
  // Android no lo retoma. Se recoloca en la elegida, sin animar, cuando la
  // vista ya ha recuperado su tamaño.
  const selectedIndexRef = useRef(selectedIndex);
  selectedIndexRef.current = selectedIndex;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        // Saliendo a medio arrastre no llega el fin del gesto: volver es que
        // el dedo ya no está.
        draggingRef.current = false;
        const index = selectedIndexRef.current;
        if (index < 0) return;
        cancelSettle();
        returningRef.current = false;
        const x = index * WHEEL_STEP;
        scrollRef.current?.scrollTo({ x, animated: false });
        scrollX.value = x;
      }, WHEEL_RESUME_SETTLE_MS);
    });
    return () => {
      sub.remove();
      if (timer) clearTimeout(timer);
    };
  }, [cancelSettle, scrollX]);

  // Aire a los lados para que el primero y el último también lleguen al centro.
  const sidePadding = Math.max(0, (viewportWidth - WHEEL_STEP) / 2);

  return (
    <View>
      <View
        style={[styles.wheel, { marginHorizontal: -inset }]}
        onLayout={(e) => setViewportWidth(e.nativeEvent.layout.width)}
      >
        {viewportWidth > 0 && (
          <>
            <Animated.ScrollView
              ref={scrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={WHEEL_STEP}
              decelerationRate="fast"
              onScroll={onScroll}
              scrollEventThrottle={16}
              contentContainerStyle={{ paddingLeft: sidePadding }}
            >
              {exercises.map((exercise, index) => (
                <WheelSlot key={exercise.id} index={index} scrollX={scrollX}>
                  <WheelCard
                    index={index}
                    scrollX={scrollX}
                    exercise={exercise}
                    selected={exercise.id === selectedId}
                    progress={selection.progressOf(exercise.id)}
                    onPress={() => selection.onSelect(exercise.id)}
                    onAssignGif={
                      selection.onAssignGif
                        ? (catalogId) =>
                            selection.onAssignGif?.(exercise.id, catalogId)
                        : undefined
                    }
                  />
                </WheelSlot>
              ))}
              {/* Aire de la derecha (el mismo que el padding izquierdo): con él
              el último llega al centro y no más allá. El "+" vive DENTRO de
              ese aire, en el sitio del siguiente: se ve junto al último pero
              la ruleta no puede encajarlo en el centro. */}
              <View style={{ width: sidePadding }}>
                {!!selection.onAdd && (
                  <WheelSlot index={exercises.length} scrollX={scrollX}>
                    <WheelAddCard onPress={selection.onAdd} />
                  </WheelSlot>
                )}
              </View>
            </Animated.ScrollView>
          </>
        )}
      </View>
      {exercises.length >= TRACK_MIN && (
        <ExerciseTrack
          exercises={exercises}
          selectedId={selectedId}
          progressOf={selection.progressOf}
          onSelect={selection.onSelect}
        />
      )}
    </View>
  );
}

/**
 * El día entero bajo la ruleta, un tramo por ejercicio (como la semana en la
 * hero de Inicio) que se llena con sus series: verde lo completado, oro lo
 * empezado y azul el adicional; el elegido, más alto. Responde "¿cuánto me
 * queda?" sin deslizar, y tocar un tramo lleva ese ejercicio al centro (saltar
 * a uno lejano es un toque, no un arrastre largo). Todos miden lo mismo de
 * ancho: el elegido no empuja a los demás.
 */
function ExerciseTrack({
  exercises,
  selectedId,
  progressOf,
  onSelect,
}: {
  exercises: ExerciseTile[];
  selectedId: string | null;
  progressOf: (id: string) => ExerciseTileProgress;
  onSelect: (id: string) => void;
}) {
  return (
    <View style={styles.track}>
      {exercises.map((exercise) => {
        const progress = progressOf(exercise.id);
        const { done, target, completed } = progress;
        const selected = exercise.id === selectedId;
        const started = !completed && done > 0;
        const filled = completed
          ? 1
          : target > 0
          ? Math.min(1, done / target)
          : 0;
        const name = exercise.name.trim() || t('Sin nombre');
        const state = completed
          ? t('{name}: hecho', { name })
          : started
          ? t('{name}: a medias', { name })
          : t('{name}: pendiente', { name });
        return (
          <Pressable
            key={exercise.id}
            onPress={() => onSelect(exercise.id)}
            style={styles.trackHit}
            accessibilityRole="button"
            accessibilityLabel={state}
            accessibilityState={{ selected }}
          >
            <View
              style={[
                styles.trackBar,
                exercise.extra && styles.trackBarExtra,
                selected && styles.trackBarSelected,
              ]}
            >
              {selected && (
                <View
                  style={[
                    styles.trackHalo,
                    {
                      backgroundColor: exercise.extra
                        ? theme.colors.emoji_blue
                        : theme.colors.primaryLine,
                    },
                  ]}
                />
              )}
              {filled > 0 && (
                <View
                  style={[
                    styles.trackFill,
                    {
                      width: `${filled * 100}%`,
                      backgroundColor: progressColor(exercise, progress),
                    },
                  ]}
                />
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

// Verde lo completado, azul el adicional y oro lo demás.
function progressColor(
  exercise: ExerciseTile,
  { completed }: ExerciseTileProgress
): string {
  if (completed) return theme.colors.success;
  return exercise.extra ? theme.colors.emoji_blue : theme.colors.primaryLine;
}

/**
 * Hueco de una tarjeta en la ruleta: todos miden lo mismo (el paso del encaje);
 * la tarjeta de dentro se coloca según su distancia al centro. En él, entera y
 * recta; a partir de un paso, pequeña, inclinada y algo caída, como las cartas
 * de un abanico. Se aparta lo que crece la del centro, para que entre tarjeta y
 * tarjeta quede siempre el mismo hueco.
 */
function WheelSlot({
  index,
  scrollX,
  children,
}: {
  index: number;
  scrollX: SharedValue<number>;
  children: ReactNode;
}) {
  const animatedStyle = useAnimatedStyle(() => {
    const offset = index - scrollX.value / WHEEL_STEP;
    const distance = Math.min(Math.abs(offset), 1);
    const fan = Math.max(-WHEEL_FAN_STEPS, Math.min(WHEEL_FAN_STEPS, offset));
    return {
      transform: [
        // Primero el desplazamiento: así no lo encoge la escala.
        { translateX: Math.sign(offset) * WHEEL_PUSH * distance },
        { translateY: Math.abs(fan) * WHEEL_DROP },
        { rotate: `${fan * WHEEL_TILT}deg` },
        { scale: interpolate(distance, [0, 1], [1, WHEEL_SMALL_SCALE]) },
      ],
    };
  });
  return (
    <View style={styles.wheelSlot}>
      <Animated.View style={[styles.wheelCard, animatedStyle]}>
        {children}
      </Animated.View>
    </View>
  );
}

/**
 * "+" de la ruleta: añadir un ejercicio adicional. Una carta más del abanico,
 * detrás de la última; nunca llega al centro (ver el aire de `ExerciseWheel`).
 */
function WheelAddCard({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.wheelFace,
        styles.wheelAdd,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('Añadir ejercicio')}
    >
      <View style={styles.addCircle}>
        <MaterialCommunityIcons
          name="plus"
          size={30}
          color={theme.colors.onGold}
        />
      </View>
      <Text style={styles.wheelAddLabel} numberOfLines={2}>
        {t('Añadir ejercicio')}
      </Text>
    </Pressable>
  );
}

interface WheelCardProps {
  index: number;
  scrollX: SharedValue<number>;
  exercise: ExerciseTile;
  selected: boolean;
  progress: ExerciseTileProgress;
  onPress: () => void;
  onAssignGif?: (catalogId: string) => void;
}

/**
 * Tarjeta de un ejercicio en la ruleta: la placa del GIF arriba, el nombre, un
 * tramo por serie y el recuento. Lleva DOS caras superpuestas, la neutra y la
 * de oro, y la de oro aparece según se acerca al centro: por eso el color pasa
 * de una a otra siguiendo al dedo y no de golpe al soltar. La placa es una sola,
 * encima de las dos.
 *
 * El estado va en insignias sobre la placa (check de completada, "+" azul de
 * adicional, chincheta de nota) y no en contornos.
 *
 * La elegida enseña el GIF EN MOVIMIENTO (solo ella: uno a la vez) con una lupa
 * abajo a la derecha: un toque lo amplía en el visor. Sin GIF asignado, la lupa
 * de buscar uno.
 */
function WheelCard({
  index,
  scrollX,
  exercise,
  selected,
  progress,
  onPress,
  onAssignGif,
}: WheelCardProps) {
  const goldStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      Math.abs(index - scrollX.value / WHEEL_STEP),
      WHEEL_GOLD_RANGE,
      [1, 0],
      Extrapolation.CLAMP
    ),
  }));
  const name = exercise.name.trim() || t('Sin nombre');
  const { done, target, completed, hasNote } = progress;
  return (
    <Pressable
      style={({ pressed }) => [styles.wheelCard, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={
        target > 0
          ? `${name}. ${t('{a} de {b} series hechas', { a: done, b: target })}`
          : name
      }
    >
      <View style={styles.wheelFace}>
        {(completed || exercise.extra) && (
          <View
            style={[
              styles.wheelTint,
              {
                backgroundColor: completed
                  ? theme.colors.successMuted
                  : theme.colors.emoji_blueMuted,
              },
            ]}
          />
        )}
        <WheelFace exercise={exercise} progress={progress} />
      </View>
      <Animated.View
        pointerEvents="none"
        style={[styles.wheelFace, styles.wheelFaceGold, goldStyle]}
        // La misma información que la cara de debajo: leída una vez basta.
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <WheelFace exercise={exercise} progress={progress} gold />
      </Animated.View>
      <WheelPlate catalogId={exercise.catalogId}>
        {selected ? (
          <ExerciseGifButton
            name={exercise.name}
            catalogId={exercise.catalogId}
            onAssign={onAssignGif}
            layer
          />
        ) : (
          // Fuera del centro la lupa solo se ve (el toque lleva la tarjeta al
          // centro, y ahí ya amplía).
          <GifCornerBadge search={!exercise.catalogId} />
        )}
        <View style={styles.wheelBadges} pointerEvents="none">
          {completed && (
            <WheelBadge
              icon="check-bold"
              color={theme.colors.success}
              ink={theme.colors.onDanger}
            />
          )}
          {!!exercise.extra && (
            <WheelBadge
              icon="plus-thick"
              color={theme.colors.emoji_blue}
              ink={theme.colors.onDanger}
            />
          )}
        </View>
        {hasNote && (
          <View
            style={styles.wheelNote}
            pointerEvents="none"
            accessible
            accessibilityLabel={t('Nota del ejercicio')}
          >
            {/* Chincheta, como en el panel: la hoja es la nota de la sesión. */}
            <WheelBadge
              icon="pin"
              color={theme.colors.primaryFill}
              ink={theme.colors.onGold}
            />
          </View>
        )}
      </WheelPlate>
    </Pressable>
  );
}

function WheelBadge({
  icon,
  color,
  ink,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  color: string;
  ink: string;
}) {
  return (
    <View style={[styles.wheelBadge, { backgroundColor: color }]}>
      <MaterialCommunityIcons name={icon} size={14} color={ink} />
    </View>
  );
}

// Placa del GIF. La miniatura fija está SIEMPRE (elegir no la recarga: antes se
// cambiaba por la del botón de GIF y parpadeaba); la elegida gana encima la capa
// con el GIF en movimiento. Blanca en los dos temas, como el fondo de los GIF:
// así llenan la placa sin verse su recuadro. La mancuerna de debajo asoma
// mientras cargan, sin conexión o si no hay GIF.
function WheelPlate({
  catalogId,
  children,
}: {
  catalogId?: string;
  children: ReactNode;
}) {
  const catalogExercise = getCatalogExercise(catalogId);
  return (
    <View style={styles.wheelPlate}>
      <MaterialCommunityIcons
        name="dumbbell"
        size={34}
        color={theme.colors.onGold}
        style={styles.wheelPlateIcon}
      />
      {!!catalogExercise && (
        <Image
          source={{ uri: thumbUrl(catalogExercise) }}
          style={styles.wheelPlateImage}
          resizeMode="contain"
        />
      )}
      {children}
    </View>
  );
}

// Lo escrito de una tarjeta, igual en sus dos caras salvo la tinta: sobre el oro
// todo va en la tinta oscura, como en la hero.
function WheelFace({
  exercise,
  progress,
  gold = false,
}: {
  exercise: ExerciseTile;
  progress: ExerciseTileProgress;
  gold?: boolean;
}) {
  const { done, target, completed, trend } = progress;
  const trimmed = exercise.name.trim();
  // Completado con alguna serie saltada: solo cuántas se hicieron (2/3), sin
  // la mejora.
  const showTrend = completed && !!trend && done >= target;
  const ink = gold ? styles.wheelInk : null;
  const fill = gold ? theme.colors.onGold : progressColor(exercise, progress);
  return (
    <>
      <View style={styles.wheelNameBox}>
        <FitText
          key={trimmed}
          style={[styles.wheelName, ink]}
          maxHeight={WHEEL_NAME_LINES * WHEEL_NAME_LINE_HEIGHT}
          fontSize={WHEEL_NAME_FONT_SIZE}
          lineHeight={WHEEL_NAME_LINE_HEIGHT}
          maxFontSizeMultiplier={1.15}
        >
          {trimmed || t('Sin nombre')}
        </FitText>
      </View>
      <View style={styles.wheelSegments}>
        {target > 0 &&
          target <= WHEEL_MAX_SEGMENTS &&
          Array.from({ length: target }, (_, i) => (
            <View
              key={i}
              style={[
                styles.wheelSegment,
                gold && styles.wheelSegmentGold,
                i < done && { backgroundColor: fill },
              ]}
            />
          ))}
      </View>
      <View style={styles.wheelFoot}>
        {target > 0 ? (
          <Text style={[styles.wheelDone, ink]} maxFontSizeMultiplier={1.15}>
            {done}
            <Text style={[styles.wheelTotal, ink]}>/{target}</Text>
          </Text>
        ) : (
          <Text
            style={[styles.wheelPlan, ink]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.15}
          >
            {`${exercise.targetSets || '-'}×${exercise.targetReps || '-'}`}
          </Text>
        )}
        {showTrend &&
          !!trend &&
          // Solo lleva cifra lo que sube: igual o por debajo, "Sin mejora".
          (trend.isImproved ? (
            <TrendDelta
              value={trend.percent}
              improved
              iconSize={13}
              color={gold ? theme.colors.onGold : undefined}
              textStyle={styles.wheelTrend}
            />
          ) : (
            <Text
              style={[styles.wheelNoTrend, ink]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
            >
              {t('Sin mejora')}
            </Text>
          ))}
      </View>
    </>
  );
}

interface EditableTileProps {
  exercise: ExerciseTile;
  handle: ReactNode;
  canRemove: boolean;
  onEdit: () => void;
  onRemove: () => void;
}

function EditableTile({
  exercise,
  handle,
  canRemove,
  onEdit,
  onRemove,
}: EditableTileProps) {
  const name = exercise.name.trim() || t('Sin nombre');

  return (
    <View style={[styles.tile, styles.tileEditing]}>
      {handle}
      {/* El cuerpo entero también abre el editor: en edición el GIF no se
          reproduce, es la casilla del ejercicio que se está tocando. */}
      <Pressable
        style={({ pressed }) => [styles.tileBody, pressed && styles.pressed]}
        onPress={onEdit}
        accessibilityRole="button"
        accessibilityLabel={t('Editar {name}', { name })}
      >
        <TileThumb catalogId={exercise.catalogId} />
        <TileName name={exercise.name} />
        <TileSets exercise={exercise} />
      </Pressable>
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
          onPress={onEdit}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel={t('Editar {name}', { name })}
        >
          <MaterialCommunityIcons
            name="pencil-outline"
            size={18}
            color={theme.colors.primary}
          />
        </Pressable>
        <View style={styles.actionDivider} />
        <Pressable
          style={({ pressed }) => [
            styles.action,
            !canRemove && styles.disabled,
            pressed && styles.pressed,
          ]}
          onPress={onRemove}
          disabled={!canRemove}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel={t('Quitar ejercicio')}
        >
          <MaterialCommunityIcons
            name="trash-can-outline"
            size={18}
            color={canRemove ? theme.colors.error : theme.colors.textSecondary}
          />
        </Pressable>
      </View>
    </View>
  );
}

// Casilla vacía con un "+": el sitio donde iría el siguiente ejercicio. Mide
// lo mismo que una casilla en edición (asa, nombre, GIF, plan y acciones) para
// no descuadrar la fila.
function AddTile({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.tile,
        styles.tileEditing,
        styles.addTile,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('Añadir ejercicio')}
    >
      <View style={{ height: HANDLE_HEIGHT }} />
      <View style={styles.tileBody}>
        <View style={styles.addPlate}>
          <View style={styles.addCircle}>
            <MaterialCommunityIcons
              name="plus"
              size={28}
              color={theme.colors.onGold}
            />
          </View>
        </View>
        <View style={styles.nameBox}>
          <Text style={styles.addLabel} numberOfLines={NAME_LINES}>
            {t('Añadir ejercicio')}
          </Text>
        </View>
        <Text style={styles.sets}> </Text>
      </View>
      <View style={{ height: ACTIONS_HEIGHT }} />
    </Pressable>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    grid: {
      gap: GAP,
    },
    row: {
      flexDirection: 'row',
      gap: GAP,
    },
    // Sin `aspectRatio`: la altura la marca el GIF cuadrado de dentro más las
    // dos líneas de texto, así la casilla crece lo que haga falta. Por lo
    // demás, copia del `menuTile` del perfil (superficie, borde, sombra suave).
    tile: {
      alignItems: 'center',
      gap: 4,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: 8,
      ...theme.shadow.soft,
    },
    // Rejilla (ficha de rutina, crear rutina): va dentro de una tarjeta, así que
    // la casilla se hunde al tono del lienzo para distinguirse de ella.
    tileFlex: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    // ── Ruleta del registro ─────────────────────────────────────────────────
    wheel: {
      height: WHEEL_HEIGHT,
    },
    wheelSlot: {
      width: WHEEL_STEP,
      height: WHEEL_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
    },
    // Maquetada siempre a tamaño completo (más ancha que su hueco, centrada):
    // la escala de `WheelSlot` la encoge.
    wheelCard: {
      width: WHEEL_BIG,
      height: WHEEL_BIG_HEIGHT,
    },
    wheelFace: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: theme.borderRadius.lg,
      padding: WHEEL_PADDING,
      paddingTop: WHEEL_PADDING + WHEEL_PLATE_HEIGHT + WHEEL_PLATE_GAP,
      backgroundColor: theme.colors.surface,
    },
    wheelFaceGold: {
      backgroundColor: theme.colors.primaryFill,
    },
    // Estado de la cara neutra (completada, adicional): tiñe, no contornea.
    wheelTint: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: theme.borderRadius.lg,
    },
    wheelInk: {
      color: theme.colors.onGold,
    },
    wheelPlate: {
      position: 'absolute',
      top: WHEEL_PADDING,
      left: WHEEL_PADDING,
      right: WHEEL_PADDING,
      height: WHEEL_PLATE_HEIGHT,
      borderRadius: theme.borderRadius.lg - WHEEL_PADDING,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.gifPlate,
    },
    wheelPlateIcon: {
      opacity: 0.25,
    },
    wheelPlateImage: {
      ...StyleSheet.absoluteFillObject,
    },
    wheelBadges: {
      position: 'absolute',
      top: 6,
      left: 6,
      flexDirection: 'row',
      gap: 4,
    },
    wheelNote: {
      position: 'absolute',
      top: 6,
      right: 6,
    },
    wheelBadge: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },
    wheelNameBox: {
      height: WHEEL_NAME_LINES * WHEEL_NAME_LINE_HEIGHT,
      paddingHorizontal: 4,
      justifyContent: 'center',
    },
    wheelName: {
      fontWeight: '700',
      color: theme.colors.text,
    },
    wheelSegments: {
      flexDirection: 'row',
      gap: 4,
      height: WHEEL_SEGMENT_HEIGHT,
      marginTop: WHEEL_FACE_GAP,
      marginHorizontal: 4,
    },
    wheelSegment: {
      flex: 1,
      borderRadius: WHEEL_SEGMENT_HEIGHT / 2,
      backgroundColor: theme.colors.accentLine,
    },
    wheelSegmentGold: {
      backgroundColor: theme.colors.onGoldVeil,
    },
    wheelFoot: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: WHEEL_FOOT_HEIGHT,
      marginTop: WHEEL_FACE_GAP / 2,
      paddingHorizontal: 4,
    },
    wheelDone: {
      fontFamily: theme.fonts.display,
      fontSize: 18,
      // El alto de WHEEL_FOOT_HEIGHT (en cifra: lo comprueba un test).
      lineHeight: 22,
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    wheelTotal: {
      fontWeight: '600',
      fontSize: 13,
      color: theme.colors.textSecondary,
    },
    wheelPlan: {
      fontSize: 13,
      fontWeight: '700',
      lineHeight: WHEEL_FOOT_HEIGHT,
      color: theme.colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    wheelTrend: {
      fontSize: 13,
      lineHeight: WHEEL_FOOT_HEIGHT,
    },
    wheelNoTrend: {
      flexShrink: 1,
      fontSize: 13,
      fontWeight: '700',
      lineHeight: WHEEL_FOOT_HEIGHT,
      color: theme.colors.warning,
    },
    // La carta de añadir: hundida, que se lea como un hueco y no como otro
    // ejercicio.
    wheelAdd: {
      paddingTop: WHEEL_PADDING,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      backgroundColor: theme.colors.primaryMuted,
    },
    wheelAddLabel: {
      fontSize: 16,
      fontWeight: '700',
      lineHeight: 20,
      color: theme.colors.primary,
      textAlign: 'center',
    },
    track: {
      flexDirection: 'row',
      gap: 5,
    },
    trackHit: {
      flex: 1,
      height: TRACK_HIT_HEIGHT,
      justifyContent: 'center',
    },
    trackBar: {
      height: TRACK_HEIGHT,
      borderRadius: TRACK_SELECTED_HEIGHT / 2,
      overflow: 'hidden',
      backgroundColor: theme.colors.accentLine,
    },
    trackBarSelected: {
      height: TRACK_SELECTED_HEIGHT,
    },
    // La elegida se distingue aunque no lleve ninguna serie: su color a media
    // tinta, y encima el relleno.
    trackHalo: {
      ...StyleSheet.absoluteFillObject,
      opacity: 0.45,
    },
    trackBarExtra: {
      backgroundColor: theme.colors.emoji_blueMuted,
    },
    trackFill: {
      height: '100%',
      borderRadius: TRACK_SELECTED_HEIGHT / 2,
    },
    // En edición el asa y las acciones van a ras de los bordes de la casilla.
    tileEditing: {
      backgroundColor: theme.colors.background,
      paddingTop: 0,
      paddingBottom: 0,
      gap: 0,
      overflow: 'hidden',
    },
    tileBody: {
      width: '100%',
      alignItems: 'center',
      gap: 4,
      paddingBottom: 6,
    },
    // Misma caja que una casilla (borde y padding, invisibles) para que Yoga
    // reparta el ancho igual en las filas incompletas.
    spacer: {
      flex: 1,
      borderWidth: 1,
      borderColor: 'transparent',
      padding: 8,
    },
    // Contenedor del GIF: cuadrado a todo el ancho (los GIF del catálogo son
    // cuadrados: así `contain` lo llena entero sin bandas).
    gifWrap: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: theme.borderRadius.sm,
      overflow: 'hidden',
      backgroundColor: theme.colors.gifPlate,
    },
    // Sobrescribe el cuadro fijo de 34 px del botón: aquí llena `gifWrap`
    // entero. `width`/`height` explícitos: el botón trae 34 x 34 fijos y en
    // Yoga un ancho fijo gana a `left`+`right`, así que `absoluteFill` a secas
    // lo dejaba en 34 px en la esquina.
    gif: {
      width: '100%',
      height: '100%',
      borderWidth: 0,
      borderRadius: 0,
    },
    thumb: {
      width: '100%',
      height: '100%',
    },
    gifPlaceholder: {
      width: '100%',
      aspectRatio: 1,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.borderRadius.sm,
      backgroundColor: theme.colors.gifPlate,
    },
    addPlate: {
      width: '100%',
      aspectRatio: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    placeholderIcon: {
      opacity: 0.25,
    },
    nameBox: {
      width: '100%',
      height: NAME_LINES * NAME_LINE_HEIGHT,
      justifyContent: 'center',
    },
    name: {
      fontSize: NAME_FONT_SIZE,
      fontWeight: '700',
      lineHeight: NAME_LINE_HEIGHT,
      color: theme.colors.text,
      textAlign: 'center',
    },
    evolutionLink: {
      alignSelf: 'stretch',
    },
    evolutionLinkPressed: {
      opacity: 0.7,
    },
    setsLink: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
    },
    nameEmpty: {
      color: theme.colors.textSecondary,
      fontWeight: '500',
    },
    sets: {
      fontSize: 11,
      fontWeight: '600',
      lineHeight: 13,
      color: theme.colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    // Lápiz y papelera a partes iguales, separados por una raya: la fila es
    // el pie de la casilla, a ras de sus bordes.
    actions: {
      alignSelf: 'stretch',
      marginHorizontal: -8,
      height: ACTIONS_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    action: {
      flex: 1,
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionDivider: {
      width: 1,
      height: '60%',
      backgroundColor: theme.colors.border,
    },
    addTile: {
      backgroundColor: theme.colors.primaryMuted,
      shadowOpacity: 0,
      elevation: 0,
    },
    addLabel: {
      fontSize: NAME_FONT_SIZE,
      fontWeight: '700',
      lineHeight: NAME_LINE_HEIGHT,
      color: theme.colors.primary,
      textAlign: 'center',
    },
    addCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.colors.primaryFill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      opacity: 0.8,
    },
    disabled: {
      opacity: 0.4,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
