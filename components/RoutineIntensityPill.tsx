import { subscribeTheme } from '@lib/themeStore';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { Text } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import {
  intensityLabel,
  intensityRange,
  RoutineIntensity,
} from '@lib/routines';
import { AppModal } from './AppModal';
import { Button } from './Button';

/**
 * Color del tramo. Verde/ámbar/rojo son los colores de estado del tema: aquí no
 * significan bien/mal, solo cuánta caña lleva la semana.
 */
export const intensityColor = (level: RoutineIntensity): string =>
  level === 'soft'
    ? theme.colors.success
    : level === 'medium'
    ? theme.colors.warning
    : theme.colors.error;

const LEVELS: RoutineIntensity[] = ['soft', 'medium', 'hard'];

/**
 * Distintivo de intensidad de una rutina (rayo + tramo).
 *
 * Fuente ÚNICA: lo pintan el tablón de Comunidad, la consulta de una rutina
 * pública y la lista de tus propias rutinas. Antes cada pantalla se montaba su
 * píldora y su tabla de colores, así que el mismo dato se veía distinto según
 * dónde lo miraras.
 *
 * Tocarlo abre una chuleta con los tres tramos: el color solo no dice de qué
 * depende, y los cortes en series/semana solo vivían en el código.
 */
export function RoutineIntensityPill({
  level,
  onGold = false,
  style,
}: {
  level: RoutineIntensity;
  /** Dentro de una tarjeta de oro: velo y tinta (el color no se leería). */
  onGold?: boolean;
  style?: ViewStyle;
}) {
  const color = onGold ? theme.colors.onGold : intensityColor(level);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        style={({ pressed }) => [
          styles.pill,
          {
            backgroundColor: onGold ? theme.colors.onGoldVeil : color + '24',
          },
          pressed && styles.pressed,
          style,
        ]}
        onPress={() => setOpen(true)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={t('Qué significa la intensidad')}
      >
        <MaterialCommunityIcons name="lightning-bolt" size={14} color={color} />
        <Text style={[styles.text, { color }]}>{intensityLabel(level)}</Text>
      </Pressable>

      <AppModal
        visible={open}
        onRequestClose={() => setOpen(false)}
        onOverlayPress={() => setOpen(false)}
        icon="lightning-bolt"
        title={t('Intensidad de la rutina')}
        message={t('Según las series planificadas en toda la semana.')}
        align="left"
        footer={
          <Button
            title={t('Entendido')}
            variant="secondary"
            onPress={() => setOpen(false)}
          />
        }
      >
        <View style={styles.rows}>
          {LEVELS.map((item) => {
            const c = intensityColor(item);
            const current = item === level;
            return (
              <View
                key={item}
                style={[styles.row, current && styles.rowCurrent]}
              >
                <MaterialCommunityIcons
                  name="lightning-bolt"
                  size={16}
                  color={c}
                />
                <Text style={[styles.rowLabel, { color: c }]}>
                  {intensityLabel(item)}
                </Text>
                <Text style={styles.rowRange}>{intensityRange(item)}</Text>
              </View>
            );
          })}
        </View>
      </AppModal>
    </>
  );
}

/**
 * Hueco de la píldora mientras no se sabe la intensidad (el tablón la calcula
 * con una consulta posterior al primer pintado). Ocupa el mismo sitio para que
 * el nombre de la rutina no cambie de ancho —y con él el ALTO de la tarjeta—
 * cuando el dato llega tarde.
 */
export function RoutineIntensityPillSkeleton({ style }: { style?: ViewStyle }) {
  return (
    <View
      style={[styles.pill, styles.pillSkeleton, style]}
      pointerEvents="none"
    />
  );
}

const makeStyles = () =>
  StyleSheet.create({
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      alignSelf: 'flex-start',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: theme.borderRadius.pill,
    },
    pressed: { opacity: 0.7 },
    // Ancho del tramo más largo ("Intensa"), para que el hueco y la píldora
    // definitiva ocupen lo mismo.
    pillSkeleton: {
      width: 84,
      height: 24,
      borderColor: theme.colors.cardBorder,
      backgroundColor: theme.colors.surfaceAlt,
      opacity: 0.5,
    },
    text: { fontSize: 12, fontWeight: '700' },
    rows: { gap: 6, marginTop: 14 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    rowCurrent: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.cardBorder,
    },
    rowLabel: { width: 64, fontSize: 14, fontWeight: '700' },
    rowRange: { flex: 1, color: theme.colors.textSecondary, fontSize: 13 },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
