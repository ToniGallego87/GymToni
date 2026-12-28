import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { theme } from '@lib/theme';
import { DayAccentIcon } from './DayAccentIcon';

interface DayIconTileProps {
  emoji?: string;
  name?: string;
  /**
   * 'next': el día que toca (relleno de oro). 'muted': un hueco o un día que no
   * se puede tocar. Sin él, neutro.
   */
  state?: 'next' | 'muted';
  style?: StyleProp<ViewStyle>;
}

/**
 * La silueta de un día de rutina en su ficha: la misma pieza en el historial de
 * Inicio, Elige la sesión y las fichas de rutina, para que el icono empiece y
 * mida lo mismo en todas las listas de días.
 */
export function DayIconTile({ emoji, name, state, style }: DayIconTileProps) {
  return (
    <View style={[styles.tile, state === 'next' && styles.tileNext, style]}>
      <DayAccentIcon
        emoji={emoji}
        name={name}
        size={34}
        color={
          state === 'next'
            ? theme.colors.onGold
            : state === 'muted'
            ? theme.colors.textMuted
            : undefined
        }
      />
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    tile: {
      width: 52,
      height: 52,
      marginRight: 12,
      borderRadius: theme.borderRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceAlt,
    },
    tileNext: {
      backgroundColor: theme.colors.primaryFill,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
