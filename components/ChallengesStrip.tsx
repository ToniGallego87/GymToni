import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import type { Challenge } from '@lib/challenges';
import { ProgressRing } from './ProgressRing';

interface ChallengesStripProps {
  challenges: Challenge[];
  /** Abre el detalle de los retos (`ChallengesModal`). */
  onPress: () => void;
  /** Oro en Inicio, lavanda en Cardio. */
  tone?: 'strength' | 'cardio';
}

const RING_SIZE = 30;

/**
 * Tira bajo la hero de Inicio y Cardio: los retos de la semana, SIEMPRE a la
 * vista. Antes eran la segunda tarjeta dorada de un carrusel que, mientras no
 * se había entrenado hoy, se quedaba clavado en la de empezar: justo cuando se
 * decide entrenar, que es para lo que están, no se veían. Es superficie y no oro
 * a propósito: la acción principal es la hero, y esto la acompaña sin competir.
 *
 * Mismo rótulo en las dos pestañas ("Retos de la semana"): cada una enseña los
 * suyos (fuerza o cardio), pero son la misma cosa.
 */
export function ChallengesStrip({
  challenges,
  onPress,
  tone = 'strength',
}: ChallengesStripProps) {
  const cardio = tone === 'cardio';
  const ink = cardio ? theme.colors.cardio : theme.colors.primary;
  const line = cardio ? theme.colors.cardioFill : theme.colors.primaryLine;
  const done = challenges.filter((c) => c.done).length;
  const total = challenges.length;
  const allDone = total > 0 && done === total;
  const title = t('Retos de la semana');

  return (
    <Pressable
      style={({ pressed }) => [styles.strip, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${t('{n} de {total} completados', {
        n: done,
        total,
      })}`}
    >
      {/* Insignia del bloque: bandera en una ficha tenue (verde si ya
          están todos), el mismo lenguaje que los iconos de sección. */}
      <View
        style={[
          styles.badge,
          cardio && styles.badgeCardio,
          allDone && styles.badgeDone,
        ]}
      >
        <MaterialCommunityIcons
          name={allDone ? 'trophy' : 'flag-checkered'}
          size={18}
          color={allDone ? theme.colors.success : ink}
        />
      </View>

      <View style={styles.summary}>
        <Text
          style={styles.eyebrow}
          numberOfLines={2}
          maxFontSizeMultiplier={1.2}
        >
          {title}
        </Text>
        {/* El dato: los superados grandes, el total y la palabra pequeños. */}
        <View style={styles.countRow}>
          <Text
            style={[
              styles.countDone,
              { color: ink },
              allDone && styles.countDoneAll,
            ]}
            maxFontSizeMultiplier={1.2}
          >
            {done}
          </Text>
          <Text style={styles.countTotal} maxFontSizeMultiplier={1.2}>
            /{total}
          </Text>
          <Text
            style={styles.countWord}
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
          >
            {t('completados')}
          </Text>
        </View>
      </View>

      {/* Un anillo por reto, con su icono dentro; superado, un check. */}
      <View style={styles.rings}>
        {challenges.map((c) => (
          <ProgressRing
            key={c.id}
            progress={c.target > 0 ? c.current / c.target : c.done ? 1 : 0}
            size={RING_SIZE}
            strokeWidth={3}
            color={c.done ? theme.colors.success : line}
          >
            <MaterialCommunityIcons
              name={(c.done ? 'check-bold' : c.icon) as any}
              size={14}
              color={c.done ? theme.colors.success : theme.colors.text}
            />
          </ProgressRing>
        ))}
      </View>

      <MaterialCommunityIcons
        name="chevron-right"
        size={22}
        color={theme.colors.textSecondary}
      />
    </Pressable>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    strip: {
      marginHorizontal: theme.spacing.md,
      marginBottom: theme.spacing.md,
      paddingVertical: 12,
      paddingLeft: 12,
      paddingRight: 10,
      minHeight: 64,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      ...theme.shadow.soft,
    },
    pressed: {
      opacity: 0.8,
    },
    badge: {
      width: 44,
      height: 44,
      borderRadius: theme.borderRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.primaryMuted,
    },
    badgeCardio: {
      backgroundColor: theme.colors.cardioMuted,
    },
    badgeDone: {
      backgroundColor: theme.colors.successMuted,
    },
    summary: {
      flex: 1,
      minWidth: 0,
    },
    eyebrow: {
      fontSize: 13,
      fontWeight: '600',
      lineHeight: 17,
      color: theme.colors.textSecondary,
    },
    countRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      marginTop: 1,
    },
    countDone: {
      fontSize: 22,
      fontWeight: '700',
      lineHeight: 27,
      fontVariant: ['tabular-nums'],
    },
    countDoneAll: {
      color: theme.colors.success,
    },
    countTotal: {
      fontSize: 15,
      fontWeight: '700',
      lineHeight: 20,
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    countWord: {
      flexShrink: 1,
      marginLeft: 6,
      fontSize: 12,
      fontWeight: '500',
      lineHeight: 16,
      color: theme.colors.textSecondary,
    },
    rings: {
      flexDirection: 'row',
      gap: 6,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
