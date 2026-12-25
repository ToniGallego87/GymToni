import { subscribeTheme } from '@lib/themeStore';
import React, { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
  const centered = align === 'center';
  const CardWrapper = onOverlayPress ? Pressable : View;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onRequestClose}
    >
      {/* iOS: la tarjeta sube por encima del teclado (nombre de un día, un
          ejercicio, un reporte…). En Android ya lo hace `adjustResize`. */}
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior="padding"
        enabled={Platform.OS === 'ios'}
      >
        <Pressable
          style={styles.overlay}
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

            {!!message && (
              <Text
                style={[styles.message, centered && styles.messageCentered]}
              >
                {message}
              </Text>
            )}

            {children}

            {!!footer && <View style={styles.footer}>{footer}</View>}
          </CardWrapper>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    keyboard: {
      flex: 1,
    },
    overlay: {
      flex: 1,
      backgroundColor: theme.colors.overlay,
      justifyContent: 'center',
      alignItems: 'center',
      padding: theme.spacing.md,
    },
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.lg,
      padding: theme.spacing.lg,
      width: '100%',
      maxWidth: 340,
      borderWidth: 1,
      borderColor: theme.colors.border,
      ...theme.shadow.card,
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
      fontSize: 18,
      fontWeight: '800',
      color: theme.colors.text,
      lineHeight: 24,
    },
    titleCentered: {
      textAlign: 'center',
    },
    message: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      lineHeight: 19,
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
