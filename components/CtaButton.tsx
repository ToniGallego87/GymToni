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
  style?: StyleProp<ViewStyle>;
}

/** La acción principal de una pantalla ("Crear rutina"): píldora de oro a todo
 * el ancho, de la misma familia que la hero de Inicio. */
export function CtaButton({
  icon,
  title,
  onPress,
  busy,
  style,
}: CtaButtonProps) {
  return (
    <PressScale
      style={[styles.button, style]}
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!busy, busy }}
    >
      <MaterialCommunityIcons
        name={icon}
        size={22}
        color={theme.colors.onGold}
      />
      <Text style={styles.text}>{title}</Text>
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
    text: {
      color: theme.colors.onGold,
      fontSize: 18,
      fontWeight: '700',
      lineHeight: 24,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
