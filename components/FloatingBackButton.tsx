import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import { GLASS_FLOATING_BG } from './glassTokens';
import { GlassBlur } from './GlassBlur';
import {
  FLOATING_GLASS_BAR_HEIGHT,
  getFloatingPrimaryNavMetrics,
} from './FloatingGlassBar';

// La misma línea que la barra de pestañas (alto y distancia al canto): al ir de
// una pestaña a una subpantalla, "Volver" sale donde ya estaba el pulgar.
export const FLOATING_BACK_BUTTON_HEIGHT = FLOATING_GLASS_BAR_HEIGHT;
const PILL_HEIGHT = 56;

/**
 * Posición del botón "Volver" y padding inferior que necesita el scroll de la
 * pantalla que lo lleva. Son las de la barra de pestañas
 * (`getFloatingPrimaryNavMetrics`) para las pantallas que NO son pestaña.
 */
export function getFloatingBackButtonMetrics(bottomInset: number) {
  return getFloatingPrimaryNavMetrics(bottomInset);
}

interface FloatingBackButtonProps {
  onPress: () => void;
  bottom: number;
  label?: string;
}

export function FloatingBackButton({
  onPress,
  bottom,
  label = t('Volver'),
}: FloatingBackButtonProps) {
  // Una píldora a su medida y no una barra a todo el ancho: a los lados se ve la
  // lista que sigue por debajo. El contenedor deja pasar los toques.
  return (
    <View
      style={[
        styles.row,
        {
          bottom,
          height: FLOATING_BACK_BUTTON_HEIGHT,
        },
      ]}
      pointerEvents="box-none"
    >
      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        onPress={onPress}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <GlassBlur tint={GLASS_FLOATING_BG} style={styles.blur} />
        <MaterialCommunityIcons
          name="arrow-left"
          size={22}
          color={theme.colors.text}
        />
        <Text style={styles.text} numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {label}
        </Text>
      </Pressable>
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    row: {
      position: 'absolute',
      left: 0,
      right: 0,
      zIndex: 30,
      alignItems: 'center',
      justifyContent: 'center',
    },
    button: {
      height: PILL_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingLeft: 20,
      paddingRight: 26,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: GLASS_FLOATING_BG,
      overflow: 'hidden',
      ...theme.shadow.floating,
    },
    blur: {
      ...StyleSheet.absoluteFillObject,
    },
    pressed: {
      opacity: 0.75,
    },
    text: {
      color: theme.colors.text,
      fontWeight: '700',
      fontSize: 16,
      lineHeight: 21,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
