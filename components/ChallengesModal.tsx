import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import {
  Challenge,
  challengeProgressLabel,
  daysLeftInWeek,
} from '@lib/challenges';
import { XP_PER_CHALLENGE } from '@lib/level';
import { AppModal } from './AppModal';
import { Button } from './Button';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface ChallengesModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  challenges: Challenge[];
  /** Oro en Inicio, lavanda en Cardio (como la tira que lo abre). */
  tone?: 'strength' | 'cardio';
}

/**
 * Popup con los retos de la semana (fila: icono, nombre + ventana, condición y
 * barra de progreso). Lo abre la tira de retos de Inicio y de Cardio, cada una
 * con los suyos, y Logros con todos. Superado = verde, como en la tira.
 */
export function ChallengesModal({
  visible,
  onClose,
  title,
  challenges,
  tone = 'strength',
}: ChallengesModalProps) {
  const cardio = tone === 'cardio';
  const daysLeft = daysLeftInWeek();

  // Ventana de cada reto, en una palabra: solo los de cardio la tienen (lo
  // que queda hasta el domingo). Los de fuerza van con la semana de la
  // rutina, sin fecha de cierre, así que no se dice nada.
  const periodLabel = (c: Challenge): string | null => {
    if (c.period === 'calendar-week') {
      return daysLeft === 1 ? t('Último día') : t('{n} días', { n: daysLeft });
    }
    return null;
  };

  return (
    <AppModal
      visible={visible}
      onRequestClose={onClose}
      onOverlayPress={onClose}
      title={title}
      icon="flag-checkered"
      footer={
        <Button title={t('Volver')} variant="secondary" onPress={onClose} />
      }
    >
      <View style={styles.list}>
        {challenges.map((c) => (
          <View
            key={c.id}
            style={[styles.challengeRow, c.done && styles.challengeRowDone]}
          >
            <View
              style={[styles.challengeIcon, c.done && styles.challengeIconDone]}
            >
              <MaterialCommunityIcons
                name={(c.done ? 'check-bold' : c.icon) as IconName}
                size={22}
                color={
                  c.done ? theme.colors.onDanger : theme.colors.textSecondary
                }
              />
            </View>
            <View style={styles.challengeBody}>
              <View style={styles.challengeTitleRow}>
                <Text style={styles.challengeName}>{c.name}</Text>
                {!!periodLabel(c) && (
                  <Text style={styles.challengePeriod}>{periodLabel(c)}</Text>
                )}
                {/* Lo que vale: la regla de puntos, junto a cada reto. */}
                <Text
                  style={[
                    styles.challengeXp,
                    cardio && styles.challengeXpCardio,
                    c.done && styles.challengeXpDone,
                  ]}
                >
                  +{XP_PER_CHALLENGE}
                </Text>
              </View>
              <Text style={styles.challengeDescription}>{c.description}</Text>
              {/* La barra, sola en su renglón: con el recuento al lado, cada
                  una medía según lo largo de su texto y no se comparaban. */}
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    cardio && styles.progressFillCardio,
                    c.done && styles.progressFillDone,
                    {
                      width: `${Math.round(
                        (c.target > 0 ? c.current / c.target : 0) * 100
                      )}%`,
                    },
                  ]}
                />
              </View>
              <Text style={styles.challengeProgress}>
                {challengeProgressLabel(c)}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </AppModal>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    list: { gap: 10, alignSelf: 'stretch' },
    // `alignItems: center`: el icono va centrado con el bloque de texto (nombre
    // + condición + barra), no pegado arriba.
    challengeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.borderRadius.md,
      padding: 12,
    },
    challengeRowDone: {
      backgroundColor: theme.colors.successMuted,
    },
    challengeIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surface,
    },
    challengeIconDone: {
      backgroundColor: theme.colors.success,
    },
    challengeBody: { flex: 1, minWidth: 0, gap: 3 },
    challengeTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    challengeName: {
      flex: 1,
      fontSize: 15,
      fontWeight: '700',
      color: theme.colors.text,
      lineHeight: 20,
    },
    challengePeriod: {
      fontSize: 11,
      fontWeight: '600',
      color: theme.colors.textSecondary,
    },
    challengeXp: {
      fontSize: 11,
      fontWeight: '700',
      color: theme.colors.primary,
      backgroundColor: theme.colors.primaryMuted,
      borderRadius: theme.borderRadius.pill,
      paddingHorizontal: 6,
      paddingVertical: 1,
      fontVariant: ['tabular-nums'],
    },
    challengeXpCardio: {
      color: theme.colors.cardio,
      backgroundColor: theme.colors.cardioMuted,
    },
    challengeXpDone: {
      color: theme.colors.success,
      backgroundColor: theme.colors.successMuted,
    },
    challengeDescription: {
      fontSize: 13,
      lineHeight: 17,
      color: theme.colors.textSecondary,
    },
    challengeProgress: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    progressTrack: {
      height: 8,
      marginTop: 4,
      borderRadius: 4,
      backgroundColor: theme.colors.accentLine,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: 4,
      backgroundColor: theme.colors.primaryLine,
    },
    progressFillCardio: {
      backgroundColor: theme.colors.cardioFill,
    },
    progressFillDone: {
      backgroundColor: theme.colors.success,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
