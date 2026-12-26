import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { fmtNum, t } from '@lib/i18n';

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

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Peso vigente en la pantalla Peso; al pulsarla se edita. Comparte marco (oro y
 * márgenes) con HeroCard, de la que es hermana, pero se ajusta a su contenido:
 * la evolución con fechas va debajo, en su propia gráfica.
 */
export function HeroWeightCard({
  weight,
  history,
  onPress,
  footer,
}: HeroWeightCardProps) {
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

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
    <AnimatedPressable
      style={[styles.wrapper, pressStyle]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('Tu peso')}. ${
        weight != null ? `${fmtNum(weight)} kg. ` : ''
      }${subline}`}
      onPressIn={() => {
        scale.value = withSpring(0.97, { damping: 18, stiffness: 320 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 14, stiffness: 260 });
      }}
    >
      <LinearGradient
        colors={theme.gradients.primary}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <LinearGradient
          colors={theme.gradients.sheen}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.sheen}
          pointerEvents="none"
        />

        <View>
          <Text style={styles.kicker}>{t('Tu peso')}</Text>
          <View style={styles.mainRow}>
            <MaterialCommunityIcons
              name="scale-bathroom"
              size={26}
              color={theme.colors.onGold}
            />
            <Text style={styles.mainValue}>
              {weight != null ? fmtNum(weight) : '—'}
            </Text>
            <Text style={styles.mainUnit}>kg</Text>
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
      </LinearGradient>
    </AnimatedPressable>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    wrapper: {
      borderRadius: theme.borderRadius.lg,
      ...theme.shadow.card,
    },
    gradient: {
      borderRadius: theme.borderRadius.lg,
      paddingHorizontal: 20,
      paddingVertical: 12,
      justifyContent: 'center',
      overflow: 'hidden',
    },
    footerRow: {
      marginTop: 8,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: theme.colors.onGoldVeil,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },
    footerMuted: { opacity: 0.75 },
    footerText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.colors.onGold,
      opacity: 0.8,
    },
    // Dos semanas o más sin tocarlo: se marca, porque a partir de ahí las kcal
    // del cardio empiezan a mentir.
    footerWarning: {
      opacity: 1,
      fontWeight: '800',
    },
    sheen: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: '55%',
    },
    kicker: {
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      textAlign: 'center',
      color: theme.colors.onGold,
      opacity: 0.75,
      marginBottom: 2,
    },
    mainRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    mainValue: {
      fontFamily: theme.fonts.display,
      fontSize: 34,
      // Display de dígitos: lineHeight corto con su compensación, verificado a
      // ojo (ver la excepción en lib/__tests__/antonLineHeight.test.ts).
      lineHeight: 44,
      includeFontPadding: false,
      transform: [{ translateY: 4 }],
      color: theme.colors.onGold,
    },
    mainUnit: {
      fontSize: 16,
      fontWeight: '800',
      color: theme.colors.onGold,
      opacity: 0.8,
      alignSelf: 'flex-end',
      marginBottom: 4,
    },
    subline: {
      marginTop: 2,
      fontSize: 13,
      fontWeight: '700',
      textAlign: 'center',
      color: theme.colors.onGold,
      opacity: 0.85,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
