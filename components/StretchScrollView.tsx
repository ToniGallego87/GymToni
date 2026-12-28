import { subscribeTheme } from '@lib/themeStore';
import React, {
  forwardRef,
  ReactNode,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Keyboard,
  LayoutChangeEvent,
  Platform,
  ScrollView,
  ScrollViewProps,
  StyleSheet,
  View,
  TextInput,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollViewOffset,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

// Efecto de estiramiento (rubber-band) al hacer scroll más allá del límite,
// arriba o abajo. El contenido sigue al dedo con resistencia y vuelve con un
// muelle suave. Funciona igual en iOS y Android (no depende del bounce nativo).
//
// Solo afecta al contenido scrolleable: las barras flotantes (título / navegación)
// se montan como hermanas fuera de este componente, así que quedan fijas.

const RESISTANCE = 0.2; // cuánto sigue el contenido al dedo (menor = más rígido)
const MAX_STRETCH = 45; // desplazamiento máximo en px
const SPRING = { damping: 20, stiffness: 220, mass: 0.45 };
// Estiramiento por abajo a partir del cual cuenta como "tirar para cargar más"
// (de los MAX_STRETCH posibles): hace falta un tirón deliberado, no un roce.
const PULL_TRIGGER = 30;
// Margen para dar por alcanzado el borde: Android redondea el desplazamiento a
// píxeles físicos y la altura del contenido puede llevar decimales, así que la
// igualdad exacta fallaba (tras crecer la lista ya no dejaba estirar por abajo).
const EDGE_TOLERANCE = 2;
// Aire entre el campo con el foco y el teclado.
const KEYBOARD_GAP = 16;

export interface StretchScrollViewProps extends ScrollViewProps {
  children?: ReactNode;
  /**
   * Se llama cuando el usuario estira la lista hacia arriba más allá de su
   * final (el "tirar para cargar más"). Una vez por gesto.
   */
  onPullPastEnd?: () => void;
  /**
   * Android: lo que debe verse por debajo del campo con el foco al abrir el
   * teclado. El registro pide más, para que asome "Añadir serie".
   */
  keyboardGap?: number;
}

export const StretchScrollView = forwardRef<
  Animated.ScrollView,
  StretchScrollViewProps
>(function StretchScrollView(
  {
    children,
    onLayout,
    onContentSizeChange,
    contentContainerStyle,
    onPullPastEnd,
    keyboardGap = KEYBOARD_GAP,
    style,
    ...props
  },
  ref
) {
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  // El `ref` de fuera llega al scroll de dentro: quien lo usa puede desplazar
  // la lista (`scrollTo`), p. ej. el registro al pasar al ejercicio siguiente.
  useImperativeHandle(ref, () => scrollRef.current as Animated.ScrollView, [
    scrollRef,
  ]);
  const scrollOffset = useScrollViewOffset(scrollRef);
  const stretch = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const containerHeight = useSharedValue(0);
  // Ya se avisó del tirón en este gesto (se rearma al soltar).
  const pullFired = useSharedValue(false);
  // El gesto llama siempre a la versión ACTUAL del callback: sin el ref, el
  // worklet podía quedarse con el de un render anterior.
  const pullRef = useRef(onPullPastEnd);
  pullRef.current = onPullPastEnd;
  const firePullPastEnd = useCallback(() => pullRef.current?.(), []);
  const listensPull = !!onPullPastEnd;

  // Android va a pantalla completa y ahí el sistema ya NO encoge la ventana al
  // abrir el teclado (`adjustResize` no hace nada): tapaba la nota de la sesión
  // o los comentarios y se escribía a ciegas. La lista que tiene el campo se
  // queda sin el trozo tapado y lo sube a la vista.
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const keyboardOpen = useRef(false);

  // Dónde está el campo con el foco dentro de ESTA lista (si es de otra
  // pantalla o de un modal, no se llama).
  const measureFocused = useCallback(
    (onBottom: (bottom: number) => void) => {
      const scroll = scrollRef.current as unknown as ScrollView | null;
      const input = TextInput.State.currentlyFocusedInput();
      if (!scroll || !input) return;
      input.measureLayout(
        scroll.getInnerViewNode(),
        (_x, y, _width, height) => onBottom(y + height),
        () => {}
      );
    },
    [scrollRef]
  );

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const shown = Keyboard.addListener('keyboardDidShow', (event) => {
      const keyboardTop = event.endCoordinates.screenY;
      measureFocused(() => {
        (scrollRef.current as unknown as View | null)?.measure(
          (_x, _y, _width, height, _pageX, pageY) => {
            keyboardOpen.current = true;
            setKeyboardOverlap(Math.max(0, pageY + height - keyboardTop));
          }
        );
      });
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      keyboardOpen.current = false;
      setKeyboardOverlap(0);
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [measureFocused, scrollRef]);

  const revealFocused = (viewport: number) => {
    measureFocused((bottom) => {
      const target = bottom + keyboardGap - viewport;
      if (target > scrollOffset.value) {
        scrollRef.current?.scrollTo({ y: target, animated: true });
      }
    });
  };

  // Gesto nativo del propio scroll: se compone como simultáneo para que el
  // scroll normal siga funcionando mientras leemos el desplazamiento del dedo.
  const nativeGesture = Gesture.Native();

  const panGesture = Gesture.Pan()
    // Solo vertical: se activa con movimiento en Y y CEDE el horizontal. Así el
    // arrastre horizontal llega al pager nativo (react-native-pager-view) en vez
    // de que este gesto lo capture y bloquee el cambio de pestaña.
    .activeOffsetY([-10, 10])
    .failOffsetX([-12, 12])
    .onChange((e) => {
      'worklet';
      const maxOffset = Math.max(
        contentHeight.value - containerHeight.value,
        0
      );
      const atTop = scrollOffset.value <= EDGE_TOLERANCE;
      const atBottom = scrollOffset.value >= maxOffset - EDGE_TOLERANCE;

      let next = stretch.value;
      if (atTop) {
        // Límite superior: solo se permite estirar hacia abajo (positivo).
        next = Math.max(0, stretch.value + e.changeY * RESISTANCE);
      } else if (atBottom) {
        // Límite inferior: solo se permite estirar hacia arriba (negativo).
        next = Math.min(0, stretch.value + e.changeY * RESISTANCE);
      } else {
        next = 0;
      }

      // Tope duro para que el estiramiento sea siempre leve.
      stretch.value = Math.max(-MAX_STRETCH, Math.min(MAX_STRETCH, next));

      if (listensPull && !pullFired.value && stretch.value <= -PULL_TRIGGER) {
        pullFired.value = true;
        runOnJS(firePullPastEnd)();
      }
    })
    .onFinalize(() => {
      'worklet';
      stretch.value = withSpring(0, SPRING);
      pullFired.value = false;
    });

  const composedGesture = Gesture.Simultaneous(nativeGesture, panGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: stretch.value }],
  }));

  // El estilo del contenedor (padding, gap, flexGrow…) se aplica al wrapper
  // interno para que el gap separe los hijos reales y no quede inutilizado por
  // el nivel extra que añade el wrapper del estiramiento.
  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.grow}
        scrollEventThrottle={16}
        // iOS: con el teclado abierto, el contenido gana su alto por debajo y
        // la casilla con el foco sube a la vista (en Android la prop no existe:
        // lo hace `keyboardOverlap`). Sin esto el teclado tapaba el login, los
        // comentarios, el peso y las casillas del registro.
        automaticallyAdjustKeyboardInsets
        style={[
          style,
          keyboardOverlap > 0 && { marginBottom: keyboardOverlap },
        ]}
        onLayout={(e: LayoutChangeEvent) => {
          const { height } = e.nativeEvent.layout;
          containerHeight.value = height;
          if (keyboardOpen.current) revealFocused(height);
          onLayout?.(e);
        }}
        onContentSizeChange={(w: number, h: number) => {
          contentHeight.value = h;
          onContentSizeChange?.(w, h);
        }}
        {...props}
      >
        <Animated.View
          style={[styles.grow, contentContainerStyle, animatedStyle]}
        >
          {children}
        </Animated.View>
      </Animated.ScrollView>
    </GestureDetector>
  );
});

const makeStyles = () =>
  StyleSheet.create({
    grow: {
      flexGrow: 1,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
