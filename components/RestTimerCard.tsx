import { subscribeTheme } from '@lib/themeStore';
import React, { useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import Animated, { FadeIn } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaFrame } from 'react-native-safe-area-context';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import {
  dismissFinishedRest,
  extendRestTimer,
  stopRestTimer,
  useRestSecondsLeft,
} from '@lib/restTimerStore';
import { useRestFillStyle } from '@lib/restFill';
import { formatRestTime } from '@lib/utils';
import { GLASS_NOTICE_BG, GLASS_NOTICE_TEXT } from './glassTokens';
import { GlassBlur } from './GlassBlur';

// Dibujo de la × que salta el descanso (el botón mide 44): se pulsa con el
// pulgar y con las manos ocupadas, y es la única forma de quitarse el bloque.
const CLOSE_SIZE = 30;
const DONE_ICON_SIZE = 30;
// Cuánto puede subir el bloque desde su sitio (pegado a "Volver") arrastrándolo:
// hasta el borde inferior de la barra de título, nunca por encima. El tope real
// se calcula con la altura medida del bloque; esto es solo el aire que se le
// deja a la barra.
const DRAG_TOP_GAP = 10;
// Desplazamiento mínimo para que un arrastre sea un arrastre y no un toque en
// el "+30s" o en la ×.
const DRAG_SLOP = 6;

interface RestTimerCardProps {
  /** Ya ha llegado a cero: en vez de la cuenta atrás, "Descanso finalizado". */
  done: boolean;
  /**
   * Qué se espera (la siguiente serie o el siguiente ejercicio) o, terminado,
   * con cuál se sigue.
   */
  caption: string;
  /** Su sitio: distancia al borde inferior (justo encima de "Volver"). */
  bottom: number;
  /** Alto de la barra de título: el tope al subirlo. */
  topBarHeight: number;
  /**
   * Lo que se ha apartado hacia arriba, en manos de quien lo pinta: el bloque
   * se desmonta entre descansos y el siguiente sale donde se dejó este.
   */
  liftRef: React.MutableRefObject<number>;
}

/**
 * El descanso en curso dentro del registro, flotando sobre la lista. Componente
 * aparte para que la cuenta atrás repinte SOLO este bloque: en la pantalla,
 * cada segundo repintaba el registro entero.
 *
 * Al llegar a cero no se quita: se pone en oro y lo dice, unos segundos
 * (`useFinishedRest`).
 *
 * Fuera del registro lo releva `RestTimerBar`, en el mismo sitio.
 */
export function RestTimerCard({
  done,
  caption,
  bottom,
  topBarHeight,
  liftRef,
}: RestTimerCardProps) {
  const seconds = useRestSecondsLeft();
  // Relleno del bloque: lo YA consumido del descanso, de izquierda a derecha.
  // La mecánica vive en `lib/restFill`, compartida con la barra flotante y la
  // ventanita PiP: el mismo descanso se rellena igual en las tres caras.
  const fillStyle = useRestFillStyle();
  // Alto de la ventana desde el marco del área segura, no `useWindowDimensions`:
  // ese marco es el que `FullSizeLayoutLock` congela mientras la app está en la
  // ventanita del descanso, así que el tope no salta al volver.
  const { height: windowHeight } = useSafeAreaFrame();

  // ── Subir y bajar el bloque ───────────────────────────────────────────────
  //
  // El descanso se posa encima de la lista y tapa justo el ejercicio que estás
  // metiendo. Se puede apartar arrastrándolo en vertical, pero solo dentro del
  // hueco libre: nunca por debajo de su sitio (encima de "Volver") ni por
  // encima del borde inferior de la barra de título. Se recorta en cada render
  // porque el tope depende de la altura medida, que se conoce después del
  // primer pintado.
  const [rawLift, setRawLift] = useState(liftRef.current);
  const [height, setHeight] = useState(0);
  const maxLift = Math.max(
    0,
    windowHeight - topBarHeight - DRAG_TOP_GAP - height - bottom
  );
  const lift = Math.min(rawLift, maxLift);
  const dragRef = useRef({ lift, maxLift, start: 0 });
  dragRef.current.lift = lift;
  dragRef.current.maxLift = maxLift;
  // PanResponder (RN de serie) y no `react-native-gesture-handler`: el pan
  // casero con RNGH ya se colgó en MIUI (ver CONVENTIONS.md) y aquí no hay que
  // competir con ningún scroll horizontal. Solo se queda el gesto si el dedo
  // se mueve en vertical más que el umbral, así que la × y el "+30s" siguen
  // recibiendo sus toques.
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        Math.abs(gesture.dy) > DRAG_SLOP &&
        Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderGrant: () => {
        dragRef.current.start = dragRef.current.lift;
      },
      onPanResponderMove: (_evt, gesture) => {
        const next = Math.min(
          dragRef.current.maxLift,
          Math.max(0, dragRef.current.start - gesture.dy)
        );
        liftRef.current = next;
        setRawLift(next);
      },
    })
  ).current;

  const close = done ? dismissFinishedRest : stopRestTimer;
  const ink = done ? theme.colors.onGold : GLASS_NOTICE_TEXT;

  return (
    <View
      style={[styles.card, { bottom: bottom + lift }]}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      {...pan.panHandlers}
    >
      {/* Cristal oscuro como "Volver", pero más denso (ver
          GLASS_NOTICE_BG): deja intuir la lista sin competir con la cuenta
          atrás. */}
      <GlassBlur tint={GLASS_NOTICE_BG} style={styles.blur} />
      {done && (
        <Animated.View
          entering={FadeIn.duration(250)}
          style={[styles.blur, styles.doneFill]}
          pointerEvents="none"
        />
      )}
      {/* El paso del descanso se pinta como un relleno que cruza la tarjeta de
          IZQUIERDA a DERECHA (llena = se acabó): se lee de reojo y no se
          confunde con el cronómetro del ejercicio, que son dígitos lisos dentro
          de la tarjeta. Avanza de forma continua, no a saltos de un segundo. */}
      {!done && (
        <Animated.View style={[styles.fill, fillStyle]} pointerEvents="none" />
      )}
      <View style={styles.content}>
        {/* Asa de arrastre: el bloque se aparta arrastrándolo en vertical, y
            sin ella nada lo decía (AGENTS: nada escondido tras un gesto).
            Barra "grabber" como la de las hojas inferiores. Solo pinta: el
            gesto es de todo el bloque. */}
        <View style={styles.handle} pointerEvents="none">
          <View style={[styles.handleBar, { backgroundColor: ink }]} />
        </View>
        {/* Todo en UNA línea: en dos, el bloque tapaba media tarjeta del
            ejercicio justo cuando se va a mirar la serie siguiente. */}
        <View style={styles.row}>
          {done ? (
            <>
              <MaterialCommunityIcons
                name="timer-check-outline"
                size={DONE_ICON_SIZE}
                color={ink}
              />
              <View
                style={styles.doneText}
                accessible
                accessibilityLiveRegion="polite"
              >
                <Text
                  style={styles.doneTitle}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                >
                  {t('Descanso finalizado')}
                </Text>
                <Text
                  style={styles.doneCaption}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                >
                  {caption}
                </Text>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.time} maxFontSizeMultiplier={1.2}>
                {formatRestTime(seconds)}
              </Text>
              {/* Qué se está esperando: sin él, el bloque era un número suelto. */}
              <Text
                style={styles.caption}
                numberOfLines={2}
                maxFontSizeMultiplier={1.2}
              >
                {caption}
              </Text>
            </>
          )}
          {/* Alargar el descanso. En oro, el color de lo que se pulsa: es el
              único control del bloque con el que se hace algo (la × solo
              cierra). */}
          {!done && (
            <Pressable
              style={({ pressed }) => [
                styles.extendButton,
                pressed && styles.pressed,
              ]}
              onPress={() => extendRestTimer(30)}
              accessibilityRole="button"
              accessibilityLabel={t('Añadir 30 segundos')}
            >
              <MaterialCommunityIcons
                name="plus"
                size={18}
                color={theme.colors.onGold}
              />
              <Text
                style={styles.extendText}
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
              >
                30 s
              </Text>
            </Pressable>
          )}
          {/* Cerrar el descanso, al final de la fila: disco lleno con la ×
              recortada, la misma marca de "quitar esto" que las series
              metidas. */}
          <Pressable
            style={({ pressed }) => [
              styles.closeButton,
              pressed && styles.pressed,
            ]}
            onPress={close}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={done ? t('Cerrar aviso') : t('Saltar descanso')}
          >
            <MaterialCommunityIcons
              name="close-circle"
              size={CLOSE_SIZE}
              color={ink}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    // Cristal translúcido con blur, piel de "Volver" pero más denso
    // (GLASS_NOTICE_BG). Sin `elevation`: un fondo con transparencias y
    // elevación pinta en Android un rectángulo de esquinas vivas dentro del
    // redondeo (ver frontend-design.md).
    card: {
      position: 'absolute',
      left: 16,
      right: 16,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: GLASS_NOTICE_BG,
      overflow: 'hidden',
    },
    blur: {
      ...StyleSheet.absoluteFillObject,
    },
    // Lo consumido del descanso, pegado al borde izquierdo y detrás del
    // contenido.
    fill: {
      position: 'absolute',
      top: 0,
      left: 0,
      bottom: 0,
      // Tinta clara del cristal: en día `accentLine` es gris y no se vería
      // sobre el cristal oscuro.
      backgroundColor: GLASS_NOTICE_TEXT + '3D',
    },
    content: {
      borderRadius: theme.borderRadius.lg,
      // Arriba, hueco para el asa de arrastre.
      paddingTop: 14,
      paddingBottom: 8,
      paddingLeft: 16,
      paddingRight: 8,
      justifyContent: 'center',
    },
    handle: {
      position: 'absolute',
      top: 5,
      left: 0,
      right: 0,
      alignItems: 'center',
    },
    handleBar: {
      width: 40,
      height: 4,
      borderRadius: 2,
      opacity: 0.55,
    },
    // Fila única del descanso: reloj, qué se espera, "+30 s" y la ×.
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'stretch',
      gap: 12,
    },
    // La cuenta atrás es la protagonista del bloque.
    time: {
      fontSize: 30,
      lineHeight: 36,
      fontWeight: '700',
      color: GLASS_NOTICE_TEXT,
      fontVariant: ['tabular-nums'],
    },
    caption: {
      flex: 1,
      fontSize: 13,
      fontWeight: '600',
      color: GLASS_NOTICE_TEXT,
      lineHeight: 17,
    },
    // Terminado: el bloque entero en oro, que se ve de reojo desde el banco.
    doneFill: {
      backgroundColor: theme.colors.primaryFill,
    },
    doneText: {
      flex: 1,
      minWidth: 0,
    },
    doneTitle: {
      fontSize: 17,
      fontWeight: '700',
      lineHeight: 22,
      color: theme.colors.onGold,
    },
    doneCaption: {
      fontSize: 13,
      fontWeight: '600',
      lineHeight: 17,
      color: theme.colors.onGold,
      opacity: 0.75,
    },
    // "+30s" en oro macizo: es lo ÚNICO que se pulsa dentro del bloque (el
    // descanso corre solo), así que lleva el color de las acciones.
    extendButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: theme.colors.primaryFill,
    },
    extendText: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.onGold,
    },
    // Sin borde ni fondo propios (la forma la pone el icono), con el área de
    // toque entera.
    closeButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      opacity: 0.6,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
