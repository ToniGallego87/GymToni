import { subscribeTheme } from '@lib/themeStore';
import React, { ReactNode, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';

interface AppModalProps {
  visible: boolean;
  onRequestClose: () => void;
  title: string;
  /**
   * Cabecera propia en lugar del título de texto (el editor de ejercicio pone
   * ahí el nombre editable con su GIF).
   */
  header?: ReactNode;
  /** Icono MaterialCommunityIcons junto al título. */
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  /** Texto explicativo bajo el título. */
  message?: string;
  /**
   * `center` (por defecto) para diálogos cortos —confirmaciones, avisos—, y
   * `left` cuando el cuerpo es un formulario y el título encabeza campos.
   */
  align?: 'center' | 'left';
  /** Cuerpo: campos, rejilla de iconos, QR… */
  children?: ReactNode;
  /**
   * Botones de acción al pie. Se apilan con separación; para ponerlos en fila
   * hay que envolverlos en una `View` propia (los modales tienen de una a tres
   * acciones y no todos las reparten igual). La coherencia la da usar `Button`
   * en todos, no el contenedor.
   */
  footer?: ReactNode;
  /**
   * Si se pasa, tocar fuera de la tarjeta (el overlay) ejecuta esta acción. Por
   * defecto el overlay no responde: la mayoría de modales solo se cierran con
   * sus botones. Lo usa el modal de cardio, que no tiene botón "Guardar" y se
   * confirma al tocar fuera (además del ✓ del teclado).
   */
  onOverlayPress?: () => void;
}

/**
 * Carpintería común de TODOS los modales de la app: overlay, tarjeta, título
 * con icono, mensaje y pie de botones. Antes cada pantalla repetía su propio
 * `Modal` + overlay + tarjeta con medidas y colores ligeramente distintos.
 *
 * No impone el contenido: el cuerpo y los botones los pone quien lo usa (con
 * `Button`, para que las acciones también se vean igual en todos).
 * `ConfirmModal` es la especialización para confirmar/cancelar.
 */
export function AppModal({
  visible,
  onRequestClose,
  title,
  header,
  icon,
  message,
  align = 'center',
  children,
  footer,
  onOverlayPress,
}: AppModalProps) {
  const insets = useSafeAreaInsets();
  const centered = align === 'center';
  const CardWrapper = onOverlayPress ? Pressable : View;
  const cardRef = useRef<View>(null);

  // Android: `autoFocus` da el foco antes de que exista la ventana del modal y
  // el teclado no salía (había que tocar el campo). Se le vuelve a dar ya
  // abierto, y solo si el campo es de este modal.
  const openKeyboard = () => {
    const input = TextInput.State.currentlyFocusedInput();
    if (Platform.OS !== 'android' || !input || !cardRef.current) return;
    input.measureLayout(
      cardRef.current,
      () => {
        input.blur();
        setTimeout(() => input.focus(), 50);
      },
      () => {}
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onRequestClose}
      onShow={openKeyboard}
    >
      {/* La tarjeta sube por encima del teclado (nombre de un día, un
          ejercicio, un reporte…). También en Android: a pantalla completa el
          sistema ya no encoge la ventana y tapaba los botones del pie. */}
      <KeyboardAvoidingView style={styles.keyboard} behavior="padding">
        <Pressable
          style={[
            styles.overlay,
            // Uno largo llena el alto: que no se meta bajo la barra de estado
            // ni bajo la de gestos.
            {
              paddingTop: Math.max(insets.top, theme.spacing.md),
              paddingBottom: Math.max(insets.bottom, theme.spacing.md),
            },
          ]}
          onPress={onOverlayPress}
          // Sin `onOverlayPress` el overlay no debe capturar toques (los modales
          // normales solo se cierran con botones): se desactiva el press.
          disabled={!onOverlayPress}
        >
          {/* Solo cuando el overlay cierra al tocar fuera, la tarjeta consume el
            toque para que pulsar dentro no dispare ese cierre. Si no, es una
            `View` normal: un `Pressable` aquí le robaría el gesto de arrastre a
            un `ScrollView` del cuerpo (rompía el scroll del popup de novedades). */}
          <CardWrapper
            ref={cardRef}
            style={styles.card}
            {...(onOverlayPress ? { onPress: () => {} } : {})}
          >
            {/* Android nombra la ventana con el texto de más arriba, que era
                el glifo del icono. Copia invisible del título, solo para eso:
                el lector no se para en ella. */}
            {!header && !!icon && Platform.OS === 'android' && (
              <Text
                style={styles.windowTitle}
                importantForAccessibility="no"
                numberOfLines={1}
              >
                {title}
              </Text>
            )}
            {header ?? (
              <View
                style={[styles.titleRow, centered && styles.titleRowCentered]}
              >
                {!!icon && (
                  <MaterialCommunityIcons
                    name={icon}
                    size={18}
                    color={theme.colors.text}
                    // Es un glifo: el lector lo leería dentro del texto.
                    importantForAccessibility="no"
                    accessibilityElementsHidden
                  />
                )}
                <Text style={[styles.title, centered && styles.titleCentered]}>
                  {title}
                </Text>
              </View>
            )}

            {/* El cuerpo hace scroll solo si no cabe (letra del sistema grande,
                teclado abierto): el título y los botones del pie se ven siempre.
                Antes la tarjeta crecía fuera de la pantalla con ellos dentro. */}
            <ScrollView
              style={styles.body}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              bounces={false}
            >
              {!!message && (
                <Text
                  style={[styles.message, centered && styles.messageCentered]}
                >
                  {message}
                </Text>
              )}

              {children}
            </ScrollView>

            {!!footer && <View style={styles.footer}>{footer}</View>}
          </CardWrapper>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    // El velo va aquí y no en `overlay`: con el teclado subiendo, `overlay`
    // se encoge y la franja de debajo se quedaba sin oscurecer.
    keyboard: {
      flex: 1,
      backgroundColor: theme.colors.overlay,
    },
    overlay: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: theme.spacing.md,
    },
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.xl,
      padding: theme.spacing.lg,
      width: '100%',
      maxWidth: 340,
      // Nunca más alta que la pantalla: lo que sobra lo desplaza el cuerpo.
      flexShrink: 1,
      ...theme.shadow.floating,
    },
    body: {
      flexGrow: 0,
      flexShrink: 1,
    },
    windowTitle: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 1,
      opacity: 0,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 10,
    },
    titleRowCentered: {
      justifyContent: 'center',
    },
    title: {
      flexShrink: 1,
      fontSize: 21,
      fontWeight: '700',
      letterSpacing: -0.3,
      color: theme.colors.text,
      lineHeight: 27,
    },
    titleCentered: {
      textAlign: 'center',
    },
    message: {
      fontSize: 15,
      color: theme.colors.textSecondary,
      lineHeight: 21,
    },
    messageCentered: {
      textAlign: 'center',
    },
    footer: {
      gap: 10,
      marginTop: 18,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
