import { subscribeTheme } from '@lib/themeStore';
import React, { useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { ExerciseSession } from '@lib/exerciseProgress';
import { getEstimatedOneRepMax } from '@lib/progress';
import { animateLayout } from '@lib/layoutAnimation';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import { longDate } from '@lib/utils';
import { formatParsedSet, SET_SEPARATOR } from '@lib/parsers';
import { ParsedSet } from '../types';
import { LoadMoreButton } from './LoadMoreButton';

// Sesiones por página: pintar un historial largo de golpe se nota.
const PAGE_SIZE = 10;

interface ExerciseHistoryListProps {
  /** De la más reciente a la más antigua. */
  sessions: ExerciseSession[];
  /** Se mide en segundos: "30 s" y no "30 reps". */
  timeBased: boolean;
  /** Abre el entreno de una sesión; sin él (o si no da nada), solo se lee. */
  openSession?: (logId: string) => (() => void) | undefined;
}

/**
 * Las sesiones de un ejercicio con su fecha y sus series tal cual ("40×10 ·
 * 45×10 · 45×8"). La mejor serie de cada una (por 1RM estimado) va en oro. La
 * pintan la ficha de Progreso por ejercicio y el popup del registro
 * (`ExerciseHistoryModal`).
 */
export function ExerciseHistoryList({
  sessions,
  timeBased,
  openSession,
}: ExerciseHistoryListProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const visible = sessions.slice(0, visibleCount);

  return (
    <View style={styles.list}>
      {visible.map((session, index) => {
        const bestIndex = session.sets.reduce(
          (best, s, i) => (isBetterSet(s, session.sets[best]) ? i : best),
          0
        );
        const open = openSession?.(session.logId);
        return (
          <Pressable
            key={session.logId}
            style={({ pressed }) => [
              styles.row,
              index > 0 && styles.rowDivider,
              pressed && styles.pressed,
            ]}
            onPress={open}
            disabled={!open}
            accessibilityRole={open ? 'button' : undefined}
            accessibilityHint={open ? t('Abre ese entreno') : undefined}
          >
            <View style={styles.header}>
              <Text style={styles.date}>{longDate(session.date)}</Text>
              {session.isDeload && (
                <View style={styles.deload}>
                  <MaterialCommunityIcons
                    name="sleep"
                    size={12}
                    color={theme.colors.emoji_blue}
                  />
                  <Text style={styles.deloadText}>{t('Descarga')}</Text>
                </View>
              )}
              {!!open && (
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={18}
                  color={theme.colors.textMuted}
                  style={styles.chevron}
                />
              )}
            </View>
            <Text style={styles.sets}>
              {session.sets.map((s, i) => (
                <Text key={i}>
                  {i > 0 ? SET_SEPARATOR : ''}
                  <Text
                    style={
                      i === bestIndex && session.sets.length > 1
                        ? styles.bestSet
                        : undefined
                    }
                  >
                    {s.extra ? '+' : ''}
                    {formatParsedSet(s, timeBased)}
                  </Text>
                </Text>
              ))}
            </Text>
          </Pressable>
        );
      })}

      {visibleCount < sessions.length && (
        <LoadMoreButton
          step={Math.min(PAGE_SIZE, sessions.length - visibleCount)}
          onPress={() => {
            animateLayout();
            setVisibleCount((count) => count + PAGE_SIZE);
          }}
        />
      )}
    </View>
  );
}

// ¿Mejor serie? Por 1RM estimado y, a igualdad (sin peso todas valen 0), por
// repeticiones: en unas dominadas salía siempre en oro la primera.
const isBetterSet = (set: ParsedSet, best: ParsedSet): boolean => {
  const score = getEstimatedOneRepMax(set.weight, set.reps);
  const bestScore = getEstimatedOneRepMax(best.weight, best.reps);
  return score > bestScore || (score === bestScore && set.reps > best.reps);
};

const makeStyles = () =>
  StyleSheet.create({
    list: {
      gap: 10,
    },
    row: {
      gap: 2,
    },
    rowDivider: {
      paddingTop: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    date: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.colors.text,
      lineHeight: 20,
    },
    // Al borde derecho: dice que la fila se abre.
    chevron: {
      marginLeft: 'auto',
    },
    deload: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    deloadText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.colors.emoji_blue,
    },
    sets: {
      fontSize: 15,
      fontWeight: '500',
      color: theme.colors.textSecondary,
      lineHeight: 21,
    },
    bestSet: {
      color: theme.colors.primary,
      fontWeight: '700',
    },
    pressed: {
      opacity: 0.8,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
