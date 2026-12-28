import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { fmtNum, t } from '@lib/i18n';
import { PressScale } from './PressScale';

interface HeroWeightCardProps {
  /** Peso vigente (kg) o null si aún no se ha indicado ninguno. */
  weight: number | null;
  /** Histórico de pesos en kg, del más antiguo al más reciente. */
  history: number[];
  /** Abre la edición del peso. */
  onPress: () => void;
  /** Línea al pie ("Actualizado hace 3 días"); en ámbar si `warning`. */
  footer?: { icon: string; text: string; warning?: boolean };
}

/**
 * Peso vigente en la pantalla Peso; al pulsarla se edita. Comparte marco (oro
 * plano) con HeroCard, de la que es hermana, pero se ajusta a su contenido:
 * la evolución con fechas va debajo, en su propia gráfica.
 */
export function HeroWeightCard({
  weight,
  history,
  onPress,
  footer,
}: HeroWeightCardProps) {
  // Bajo el peso: la diferencia con el anterior del histórico (o la invitación a
  // indicarlo si aún no hay ninguno).
  const prev = history.length >= 2 ? history[history.length - 2] : null;
  const delta = weight != null && prev != null ? weight - prev : null;
  const subline =
    weight == null
      ? t('Pulsa para indicar tu peso')
      : delta == null || Math.abs(delta) < 0.05
      ? t('Pulsa para actualizarlo')
      : t('{d} kg desde el anterior', {
          d: `${delta > 0 ? '+' : '−'}${fmtNum(Math.abs(delta))}`,
        });

  return (
    <PressScale
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('Tu peso')}. ${
        weight != null ? `${fmtNum(weight)} kg. ` : ''
      }${subline}`}
    >
      <View>
        <Text style={styles.kicker}>{t('Tu peso')}</Text>
        <View style={styles.mainRow}>
          <Text style={[styles.mainValue, weight == null && styles.mainEmpty]}>
            {weight != null ? fmtNum(weight) : t('Sin anotar')}
          </Text>
          {weight != null && <Text style={styles.mainUnit}>kg</Text>}
        </View>
        <Text style={styles.subline}>{subline}</Text>

        {!!footer && (
          <View style={styles.footerRow}>
            <MaterialCommunityIcons
              name={
                footer.icon as React.ComponentProps<
                  typeof MaterialCommunityIcons
                >['name']
              }
              size={14}
              color={theme.colors.onGold}
              style={footer.warning ? undefined : styles.footerMuted}
            />
            <Text
              style={[
                styles.footerText,
                footer.warning && styles.footerWarning,
              ]}
            >
              {footer.text}
            </Text>
          </View>
        )}
      </View>
    </PressScale>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    card: {
      padding: 20,
      borderRadius: theme.borderRadius.xl,
      backgroundColor: theme.colors.primaryFill,
      overflow: 'hidden',
    },
    footerRow: {
      marginTop: 14,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: theme.colors.onGoldVeil,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    footerMuted: { opacity: 0.75 },
    footerText: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.colors.onGold,
      opacity: 0.8,
    },
    // Dos semanas o más sin tocarlo: se marca, porque a partir de ahí las kcal
    // del cardio empiezan a mentir.
    footerWarning: {
      opacity: 1,
      fontWeight: '700',
    },
    kicker: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.colors.onGold,
      opacity: 0.75,
      marginBottom: 2,
    },
    // Aún sin peso: palabras, no cifra.
    mainEmpty: {
      fontSize: 34,
      lineHeight: 42,
    },
    mainRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 6,
    },
    mainValue: {
      fontFamily: theme.fonts.display,
      fontSize: 52,
      lineHeight: 59,
      letterSpacing: -1.5,
      color: theme.colors.onGold,
    },
    mainUnit: {
      fontSize: 20,
      fontWeight: '700',
      color: theme.colors.onGold,
      opacity: 0.8,
    },
    subline: {
      marginTop: 2,
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.onGold,
      opacity: 0.85,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
