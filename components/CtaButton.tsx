import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { theme } from '@lib/theme';
import { Text } from './AppText';
import { PressScale } from './PressScale';

interface CtaButtonProps {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  onPress: () => void;
  /** Trabajando: no se puede pulsar y lo dice el lector de pantalla. */
  busy?: boolean;
  /** Teñido en vez de relleno: cuando la vista ya tiene una tarjeta de oro. */
  quiet?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** La acción principal de una pantalla ("Crear rutina"): píldora de oro a todo
 * el ancho, de la misma familia que la hero de Inicio. */
export function CtaButton({
  icon,
  title,
  onPress,
  busy,
  quiet = false,
  style,
}: CtaButtonProps) {
  const ink = quiet ? theme.colors.primary : theme.colors.onGold;
  return (
    <PressScale
      style={[styles.button, quiet && styles.buttonQuiet, style]}
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!busy, busy }}
    >
      <MaterialCommunityIcons name={icon} size={22} color={ink} />
      <Text style={[styles.text, { color: ink }]}>{title}</Text>
    </PressScale>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 60,
      paddingVertical: 14,
      paddingHorizontal: 24,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: theme.colors.primaryFill,
    },
    buttonQuiet: {
      backgroundColor: theme.colors.primaryMuted,
    },
    text: {
      fontSize: 18,
      fontWeight: '700',
      lineHeight: 24,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
