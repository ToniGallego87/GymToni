import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';

// A partir de esta letra del sistema las dos cifras ya no caben en un renglón.
const STACK_FONT_SCALE = 1.15;

interface StatsStripProps {
  /** Icono del dato principal ("weight-lifter", "fire"). */
  icon: string;
  /** Color del icono (por defecto el dorado `primary`). */
  iconColor?: string;
  /** Dato principal ("1.240") y su unidad ("kg", "kcal"). */
  value: string;
  unit: string;
  /** Detalle tras el dato principal ("3 entrenos · 12 series"). */
  meta?: string;
}

/**
 * Fila de cifras dentro de la tarjeta de progreso de Inicio (la racha de
 * semanas). Antes era una tarjeta dorada de un carrusel, que rotaba y
 * desaparecía sola: aquí el dato queda fijo junto a la gráfica.
 */
export function StatsStrip({
  icon,
  iconColor,
  value,
  unit,
  meta,
}: StatsStripProps) {
  const { fontScale } = useWindowDimensions();
  // Con letra grande el detalle baja a su propio renglón, entero y sin el
  // punto que lo separaba: en uno solo se cortaba ("17 días ent…").
  const stacked = fontScale > STACK_FONT_SCALE;
  return (
    <View style={styles.strip}>
      <View style={[styles.mainRow, stacked && styles.mainRowStacked]}>
        <View style={styles.mainGroup}>
          <MaterialCommunityIcons
            name={icon as any}
            size={16}
            color={iconColor ?? theme.colors.primary}
          />
          <Text style={styles.mainValue}>{value}</Text>
          <Text style={styles.mainUnit}>{unit}</Text>
        </View>
        {!!meta && (
          <Text style={styles.meta}>{stacked ? meta : `· ${meta}`}</Text>
        )}
      </View>
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    strip: {
      marginTop: 10,
      gap: 8,
    },
    // Centrada: es el único dato de la tira, así que sentarla a la izquierda
    // la dejaba descolgada bajo el título de la tarjeta.
    mainRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'center',
      gap: 5,
    },
    mainRowStacked: {
      flexDirection: 'column',
      alignItems: 'center',
      gap: 0,
    },
    mainGroup: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 5,
    },
    mainValue: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    mainUnit: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.textSecondary,
    },
    meta: {
      flexShrink: 1,
      fontSize: 13,
      fontWeight: '500',
      color: theme.colors.textSecondary,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
