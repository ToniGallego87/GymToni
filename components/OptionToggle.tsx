import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { Text } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';

export interface OptionToggleOption<T extends string | number | boolean> {
  value: T;
  label: string;
  /** Icono MaterialCommunityIcons a la izquierda de la etiqueta (opcional). */
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  /** Color al estar elegida: oro, o lavanda si la opción es de cardio. */
  tone?: 'strength' | 'cardio';
}

interface OptionToggleProps<T extends string | number | boolean> {
  options: OptionToggleOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Segmentado binario de dos (o más) opciones, una activa. Único componente para
 * los toggles de dos botones repartidos por la app (tema e idioma en
 * Configuración, backup automático en Datos): antes cada pantalla lo montaba a
 * mano con medidas casi iguales pero distinto token de estado activo (de ahí que
 * el de backup pintara oro sólido sobre oro y quedara ilegible en oscuro).
 *
 * Un raíl con las opciones dentro y la activa rellena de oro, igual que
 * `SegmentedFilter`: elegir se ve siempre igual en toda la app. Para el segmentado de iconos de
 * las gráficas, ver `SegmentedFilter`.
 */
export function OptionToggle<T extends string | number | boolean>({
  options,
  value,
  onChange,
  style,
}: OptionToggleProps<T>) {
  return (
    <View style={[styles.row, style]}>
      {options.map((option) => {
        const active = value === option.value;
        const cardio = option.tone === 'cardio';
        const activeInk = cardio ? theme.colors.onCardio : theme.colors.onGold;
        return (
          <Pressable
            key={String(option.value)}
            style={({ pressed }) => [
              styles.option,
              options.length > 2 && styles.optionStacked,
              active && styles.optionActive,
              active && cardio && styles.optionActiveCardio,
              pressed && styles.pressed,
            ]}
            onPress={() => {
              if (!active) onChange(option.value);
            }}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: active }}
          >
            {!!option.icon && (
              <MaterialCommunityIcons
                name={option.icon}
                size={22}
                color={active ? activeInk : theme.colors.textSecondary}
              />
            )}
            <Text
              style={[
                styles.label,
                options.length > 2 && styles.labelStacked,
                active && { color: activeInk },
              ]}
              numberOfLines={1}
              // Con tres opciones, el mismo tope para todas: si solo encoge la
              // que no cabe, "Automático" salía más pequeño que "Claro".
              maxFontSizeMultiplier={options.length > 2 ? 1.15 : undefined}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: 4,
      padding: 4,
      borderRadius: theme.borderRadius.md,
      backgroundColor: theme.colors.inputBg,
    },
    option: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 46,
      paddingVertical: 10,
      borderRadius: theme.borderRadius.md - 4,
    },
    // Con tres o más, el icono encima: al lado no cabe el rótulo.
    optionStacked: {
      flexDirection: 'column',
      gap: 4,
      paddingVertical: 10,
      paddingHorizontal: 4,
    },
    labelStacked: {
      fontSize: 14,
    },
    optionActive: {
      backgroundColor: theme.colors.primaryFill,
    },
    optionActiveCardio: {
      backgroundColor: theme.colors.cardioFill,
    },
    label: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.colors.textSecondary,
    },
    pressed: {
      opacity: 0.85,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
