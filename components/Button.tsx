import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import {
  Pressable,
  View,
  StyleSheet,
  GestureResponderEvent,
  ViewStyle,
} from 'react-native';
import { Text } from './AppText';
import { theme } from '@lib/theme';

interface ButtonProps {
  title: string;
  onPress: (event: GestureResponderEvent) => void;
  /**
   * Encima de una tarjeta de oro: `ink` es el principal y `veil` el secundario.
   */
  variant?: 'primary' | 'secondary' | 'danger' | 'ink' | 'veil';
  disabled?: boolean;
  style?: ViewStyle;
  /** Color del `primary`: oro, o lavanda en lo que es de cardio. */
  tone?: 'strength' | 'cardio';
  size?: 'small' | 'medium' | 'large';
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
  tone = 'strength',
  size = 'medium',
}: ButtonProps) {
  const onGold = variant === 'ink' || variant === 'veil';

  const getBackgroundColor = () => {
    if (variant === 'veil' || (onGold && disabled))
      return theme.colors.onGoldVeil;
    if (disabled) return theme.colors.surfaceAlt;
    if (variant === 'secondary') return theme.colors.surfaceAlt;
    if (variant === 'danger') return theme.colors.error;
    if (variant === 'ink') return theme.colors.onGold;
    if (tone === 'cardio') return theme.colors.cardioFill;
    return theme.colors.primaryFill;
  };

  const getTextColor = () => {
    if (variant === 'veil' || (onGold && disabled)) return theme.colors.onGold;
    if (disabled) return theme.colors.textMuted;
    if (variant === 'secondary') return theme.colors.text;
    // Cada relleno tiene su tinta (ver theme.ts).
    if (variant === 'danger') return theme.colors.onDanger;
    if (variant === 'ink') return theme.colors.primaryFill;
    if (tone === 'cardio') return theme.colors.onCardio;
    return theme.colors.onGold;
  };

  const getPadding = () => {
    switch (size) {
      case 'small':
        return { paddingVertical: 9, paddingHorizontal: 14 };
      case 'large':
        return { paddingVertical: 16, paddingHorizontal: 24 };
      default:
        // Horizontal contenido (12, no 16): en filas de 3 botones dentro de un
        // modal cada botón se reparte 1/3 del ancho y una etiqueta larga como
        // "Cancelar" se quedaba sin sitio y saltaba a dos líneas ("Cancela\nr").
        return { paddingVertical: 14, paddingHorizontal: 12 };
    }
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        pressed && !disabled && styles.pressed,
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
      // Para TalkBack: qué es y si se puede tocar (todos los popups lo usan).
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
    >
      <View
        style={[
          styles.inner,
          getPadding(),
          { backgroundColor: getBackgroundColor() },
        ]}
      >
        <Text
          // La etiqueta de un botón es SIEMPRE de una línea: nunca debe partirse
          // en dos (como el "Cancela / r" de las notas). Si aun así no cupiera,
          // que la reduzca un poco antes de recortar con puntos suspensivos.
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          style={[
            styles.text,
            {
              color: getTextColor(),
              fontSize: size === 'small' ? 13 : size === 'large' ? 17 : 15,
              lineHeight: size === 'small' ? 18 : size === 'large' ? 24 : 20,
            },
          ]}
        >
          {title}
        </Text>
      </View>
    </Pressable>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    button: {
      borderRadius: theme.borderRadius.pill,
    },
    inner: {
      borderRadius: theme.borderRadius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    text: {
      fontWeight: '700',
      // Si el rótulo se encoge para caber, su caja sigue midiendo lo de antes.
      textAlign: 'center',
    },
    pressed: {
      opacity: 0.9,
      transform: [{ scale: 0.98 }],
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
