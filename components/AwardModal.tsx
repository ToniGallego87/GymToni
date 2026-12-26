import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import {
  Award,
  AWARDS_SUMMARY_FROM,
  AwardsSummary,
  summarizeAwards,
} from '@lib/awards';
import { AppModal } from './AppModal';
import { Button } from './Button';
import { BadgeMedal } from './BadgeMedal';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface AwardModalProps {
  /** La cola entera: sale el primero o, si son muchos, el resumen de todos. */
  awards: Award[];
  /** Cerrar el popup de un premio. */
  onCloseFirst: (award: Award) => void;
  /** Cerrar el resumen (todos avisados), con los puntos que suman. */
  onCloseAll: (xp: number) => void;
}

/** Premios con nombre en el resumen; el resto se cuenta en una línea. */
const SUMMARY_ROWS = 6;

/**
 * Popup de premio: "¡Reto superado!", "¡Nuevo logro!" o "¡Nivel N!". Icono
 * grande en dorado (el mismo dibujo que el detalle de una insignia en
 * Logros), nombre, condición y los puntos que suma. Lo abre `App.tsx` con la
 * cola de `lib/awards`: al cerrarlo sale el siguiente. Con muchos en cola, uno
 * solo que los resume.
 */
export function AwardModal({
  awards,
  onCloseFirst,
  onCloseAll,
}: AwardModalProps) {
  if (awards.length === 0) return null;
  if (awards.length >= AWARDS_SUMMARY_FROM) {
    const summary = summarizeAwards(awards);
    return (
      <AwardsSummaryModal
        summary={summary}
        onClose={() => onCloseAll(summary.xp)}
      />
    );
  }
  const award = awards[0];
  const onClose = () => onCloseFirst(award);

  const title =
    award.kind === 'challenge'
      ? t('¡Reto superado!')
      : award.kind === 'badge'
      ? t('¡Nuevo logro!')
      : t('¡Has subido de nivel!');
  const icon: IconName =
    award.kind === 'level' ? 'star-four-points' : (award.icon as IconName);
  const name =
    award.kind === 'level' ? t('Nivel {n}', { n: award.level }) : award.name;

  return (
    <AppModal
      visible
      onRequestClose={onClose}
      onOverlayPress={onClose}
      title={title}
      icon={award.kind === 'level' ? 'arrow-up-bold-circle' : 'trophy'}
      footer={<Button title={t('¡Genial!')} onPress={onClose} />}
    >
      <View style={styles.body}>
        {/* La misma medalla de oro que en Logros. */}
        <BadgeMedal icon={icon} unlocked size={76} />
        <Text style={styles.name}>{name}</Text>
        {award.kind !== 'level' && (
          <Text style={styles.description}>{award.description}</Text>
        )}
        <Text style={styles.xp}>
          {award.kind === 'level'
            ? t('Cada reto y logro te acerca al siguiente')
            : t('+{n} puntos', { n: award.xp })}
        </Text>
      </View>
    </AppModal>
  );
}

function AwardsSummaryModal({
  summary: { level, items, xp },
  onClose,
}: {
  summary: AwardsSummary;
  onClose: () => void;
}) {
  const shown = items.slice(0, SUMMARY_ROWS);
  const rest = items.length - shown.length;

  return (
    <AppModal
      visible
      onRequestClose={onClose}
      onOverlayPress={onClose}
      title={t('¡{n} premios nuevos!', { n: items.length })}
      icon="trophy"
      footer={<Button title={t('¡Genial!')} onPress={onClose} />}
    >
      {level !== null && (
        <Text style={styles.name}>{t('Nivel {n}', { n: level })}</Text>
      )}
      <View style={styles.summaryList}>
        {shown.map((item, index) => (
          <View
            key={`${item.name}-${index}`}
            style={styles.summaryRow}
            accessible
            accessibilityLabel={`${item.name}. ${t('+{n} puntos', {
              n: item.xp,
            })}`}
          >
            <MaterialCommunityIcons
              name={item.icon as IconName}
              size={18}
              color={theme.colors.primary}
            />
            <Text style={styles.summaryName}>{item.name}</Text>
            <Text style={styles.summaryXp}>+{item.xp}</Text>
          </View>
        ))}
        {rest > 0 && (
          <Text style={styles.description}>{t('y {n} más', { n: rest })}</Text>
        )}
      </View>
      <Text style={styles.xp}>{t('+{n} puntos', { n: xp })}</Text>
    </AppModal>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    body: { alignItems: 'center', gap: 6 },
    summaryList: { gap: 10, marginTop: 6, marginBottom: 6 },
    summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    summaryName: {
      flex: 1,
      fontSize: 15,
      fontWeight: '700',
      color: theme.colors.text,
      lineHeight: 20,
    },
    summaryXp: {
      fontSize: 14,
      fontWeight: '800',
      color: theme.colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    // A todo el ancho y no a la medida del texto: Android mide corto Anton con
    // `letterSpacing` y, ajustada a esa medida, la última palabra saltaba a
    // otra línea ("Dos / cardios").
    name: {
      alignSelf: 'stretch',
      fontSize: 22,
      fontFamily: theme.fonts.display,
      letterSpacing: 0.4,
      color: theme.colors.text,
      lineHeight: 30,
      textAlign: 'center',
    },
    description: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      lineHeight: 19,
      textAlign: 'center',
    },
    xp: {
      marginTop: 6,
      fontSize: 15,
      fontWeight: '800',
      color: theme.colors.primary,
      textAlign: 'center',
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
