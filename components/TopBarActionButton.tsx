import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';

interface TopBarActionButtonProps {
  label: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  onPress: () => void;
  /** Relleno de oro: el modo que el botón activa está en marcha ("Hecho"). */
  active?: boolean;
  /** Solo el icono (el `label` queda como etiqueta de accesibilidad). */
  iconOnly?: boolean;
  /** Color de la acción: oro, o lavanda en lo que es de cardio. */
  tone?: 'strength' | 'cardio';
}

/**
 * La acción principal de una pantalla de CONSULTA, rotulada y a la vista en la
 * barra superior (`rightElement` de `GlassTopBar`): "Editar" en el Detalle de
 * una sesión y en la ficha de una rutina (que además la alterna con "Hecho" y,
 * en una rutina ajena, ofrece "Hacer copia"). Lo raro queda en el ⋮. Antes cada
 * pantalla lo resolvía a su manera: la ficha con este botón y el Detalle con
 * "Editar" como primera entrada de un menú de cinco.
 */
export function TopBarActionButton({
  label,
  icon,
  onPress,
  active = false,
  iconOnly = false,
  tone = 'strength',
}: TopBarActionButtonProps) {
  const ink = active
    ? theme.colors.onGold
    : tone === 'cardio'
    ? theme.colors.cardio
    : theme.colors.primary;
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        iconOnly && styles.buttonIconOnly,
        active && styles.buttonActive,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <MaterialCommunityIcons
        name={icon}
        size={iconOnly ? 18 : 16}
        color={ink}
      />
      {!iconOnly && <Text style={[styles.text, { color: ink }]}>{label}</Text>}
    </Pressable>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    // Lectura = superficie con tinta dorada; activo = oro de relleno
    // con tinta oscura.
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 12,
      height: 40,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: theme.colors.surfaceAlt,
    },
    // Redondo: mismo alto que el rotulado, sin texto.
    buttonIconOnly: {
      width: 40,
      paddingHorizontal: 0,
      justifyContent: 'center',
    },
    buttonActive: {
      backgroundColor: theme.colors.primaryFill,
    },
    pressed: {
      opacity: 0.8,
    },
    text: {
      fontSize: 13,
      fontWeight: '700',
      lineHeight: 16,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
