import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { Text } from './AppText';
import { PressScale } from './PressScale';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Una referencia de la fila bajo el título (valor + unidad + rótulo). */
export interface HeroCardStat {
  value: string;
  unit?: string;
  label: string;
}

// Un nombre más largo ("Empuje con hombro y tríceps") no cabía en sus dos
// renglones y perdía el final: baja un paso de letra.
const LONG_TITLE = 22;

export interface HeroCardProps {
  /** Oro en Fuerza, lavanda en Cardio. */
  tone?: 'strength' | 'cardio';
  /** Contexto, en la píldora de arriba ("Te toca · Día 4", "Hoy"). */
  eyebrow?: string;
  /** El dato o el día, en grande ("Torso mixto", "211 kcal"). */
  title: string;
  /** Una línea bajo el título, si hace falta explicarlo. */
  subtitle?: string;
  /**
   * Días hechos de la semana, uno por tramo. `current` (0..1): lo que se lleva
   * del día que toca, el primero sin hacer; sin él, hoy no queda ninguno.
   */
  progress?: { done: number; total: number; label: string; current?: number };
  /** Hasta tres referencias (Cardio: hace 7 días, media diaria, mejor día). */
  stats?: HeroCardStat[];
  /** Qué hace tocar la tarjeta. Con forma de botón, pero el toque es de toda ella. */
  cta: { icon: IconName; label: string };
  /**
   * La alternativa ("Cambiar" de día), con su propio toque: es otra acción, no
   * la de la tarjeta.
   */
  secondary?: {
    icon: IconName;
    label: string;
    accessibilityLabel?: string;
    onPress: () => void;
  };
  /** Silueta grande que asoma por la derecha: recibe tamaño y color. */
  art?: (size: number, color: string) => React.ReactNode;
  onPress: () => void;
}

const ART_SIZE = 216;
// Con más días que estos los tramos quedan en puntos: se deja solo el rótulo.
const MAX_SEGMENTS = 10;
const SEGMENT_CURRENT_HEIGHT = 13;

/**
 * Tarjeta principal de Inicio y Cardio: qué toca, en grande, y el botón que lo
 * empieza. Una superficie plana de color a la que se le lee de izquierda a
 * derecha y de arriba abajo: contexto, dato, cómo va la semana y acción. La
 * silueta del día asoma detrás para reconocerlo sin leer.
 */
export function HeroCard({
  tone = 'strength',
  eyebrow,
  title,
  subtitle,
  progress,
  stats,
  cta,
  secondary,
  art,
  onPress,
}: HeroCardProps) {
  const isCardio = tone === 'cardio';
  const fill = isCardio ? theme.colors.cardioFill : theme.colors.primaryFill;
  const ink = isCardio ? theme.colors.onCardio : theme.colors.onGold;
  const tinted = { color: ink };

  return (
    <PressScale
      style={[styles.card, { backgroundColor: fill }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[
        cta.label,
        eyebrow,
        title,
        subtitle,
        progress?.label,
        ...(stats ?? []).map((s) =>
          [s.value, s.unit, s.label].filter(Boolean).join(' ')
        ),
      ]
        .filter(Boolean)
        .join('. ')}
    >
      {!!art && (
        <View
          style={styles.art}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          {art(ART_SIZE, ink)}
        </View>
      )}

      {!!eyebrow && (
        <View style={styles.eyebrow}>
          <Text
            style={[styles.eyebrowText, tinted]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {eyebrow}
          </Text>
        </View>
      )}

      <Text
        style={[
          styles.title,
          title.length > LONG_TITLE && styles.titleLong,
          !!art && styles.titleBesideArt,
          tinted,
        ]}
        numberOfLines={2}
        maxFontSizeMultiplier={1.15}
      >
        {title}
      </Text>
      {!!subtitle && (
        <Text style={[styles.subtitle, tinted]} numberOfLines={2}>
          {subtitle}
        </Text>
      )}

      {!!progress && (
        <View style={styles.progress}>
          {progress.total <= MAX_SEGMENTS && (
            <View style={styles.segments}>
              {Array.from({ length: progress.total }, (_, i) => (
                <React.Fragment key={i}>
                  {i === progress.done && progress.current !== undefined ? (
                    <View style={[styles.segment, styles.segmentCurrent]}>
                      <View
                        style={[
                          styles.segmentCurrentTrack,
                          { backgroundColor: ink },
                        ]}
                      />
                      <View
                        style={[
                          styles.segmentFill,
                          {
                            flexGrow: Math.min(1, progress.current),
                            backgroundColor: ink,
                          },
                        ]}
                      />
                      <View
                        style={{ flexGrow: 1 - Math.min(1, progress.current) }}
                      />
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.segment,
                        i < progress.done && { backgroundColor: ink },
                      ]}
                    />
                  )}
                </React.Fragment>
              ))}
            </View>
          )}
          <Text
            style={[styles.progressLabel, tinted]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {progress.label}
          </Text>
        </View>
      )}

      {!!stats?.length && (
        <View style={styles.stats}>
          {stats.map((stat) => (
            <View key={stat.label} style={styles.stat}>
              <Text
                style={[styles.statValue, tinted]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
              >
                {stat.value}
                {!!stat.unit && (
                  <Text style={styles.statUnit}> {stat.unit}</Text>
                )}
              </Text>
              <Text
                style={[styles.statLabel, tinted]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
              >
                {stat.label}
              </Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.actions}>
        <View
          style={[styles.cta, { backgroundColor: ink }]}
          pointerEvents="none"
        >
          <Text
            style={[styles.ctaText, { color: fill }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
          >
            {cta.label}
          </Text>
          <MaterialCommunityIcons name={cta.icon} size={20} color={fill} />
        </View>
        {!!secondary && (
          <Pressable
            style={({ pressed }) => [
              styles.secondary,
              pressed && styles.secondaryPressed,
            ]}
            onPress={secondary.onPress}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={secondary.accessibilityLabel ?? secondary.label}
          >
            <MaterialCommunityIcons
              name={secondary.icon}
              size={18}
              color={ink}
            />
            <Text
              style={[styles.secondaryText, tinted]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
            >
              {secondary.label}
            </Text>
          </Pressable>
        )}
      </View>
    </PressScale>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    card: {
      marginHorizontal: theme.spacing.md,
      marginBottom: theme.spacing.sm,
      padding: 20,
      borderRadius: theme.borderRadius.xl,
      overflow: 'hidden',
    },
    art: {
      position: 'absolute',
      right: -46,
      top: -14,
      opacity: 0.13,
    },
    eyebrow: {
      alignSelf: 'flex-start',
      maxWidth: '100%',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: theme.colors.onGoldVeil,
    },
    eyebrowText: {
      fontSize: 13,
      fontWeight: '700',
      lineHeight: 17,
    },
    title: {
      marginTop: 12,
      fontFamily: theme.fonts.display,
      fontSize: 38,
      lineHeight: 43,
      letterSpacing: -1,
    },
    titleLong: {
      fontSize: 32,
      lineHeight: 37,
    },
    // El nombre no se monta en la parte densa de la silueta.
    titleBesideArt: {
      paddingRight: 56,
    },
    subtitle: {
      marginTop: 4,
      fontSize: 15,
      fontWeight: '600',
      lineHeight: 20,
      opacity: 0.75,
    },
    progress: {
      marginTop: 16,
      gap: 8,
    },
    // Alto fijo: el tramo del día es más grueso y no puede mover lo de debajo.
    segments: {
      flexDirection: 'row',
      alignItems: 'center',
      height: SEGMENT_CURRENT_HEIGHT,
      gap: 5,
    },
    segment: {
      flex: 1,
      height: 7,
      borderRadius: 4,
      backgroundColor: theme.colors.onGoldVeil,
    },
    // El día que toca: más grueso, como el elegido en la pista del registro. Sin
    // nada hecho queda un punto al principio (el relleno arranca de su alto), que
    // dice "empieza por aquí"; desde él crece con cada serie, la primera incluida.
    segmentCurrent: {
      flexDirection: 'row',
      height: SEGMENT_CURRENT_HEIGHT,
      borderRadius: SEGMENT_CURRENT_HEIGHT / 2,
      overflow: 'hidden',
    },
    // Su pista, más marcada que la de los que faltan.
    segmentCurrentTrack: {
      ...StyleSheet.absoluteFillObject,
      opacity: 0.16,
    },
    segmentFill: {
      flexBasis: SEGMENT_CURRENT_HEIGHT,
      flexShrink: 0,
      borderRadius: SEGMENT_CURRENT_HEIGHT / 2,
    },
    progressLabel: {
      fontSize: 13,
      fontWeight: '600',
      lineHeight: 17,
      opacity: 0.75,
    },
    stats: {
      marginTop: 16,
      flexDirection: 'row',
      gap: 10,
    },
    stat: {
      flex: 1,
      minWidth: 0,
    },
    statValue: {
      fontSize: 19,
      fontWeight: '700',
      lineHeight: 24,
      fontVariant: ['tabular-nums'],
    },
    statUnit: {
      fontSize: 13,
      fontWeight: '600',
    },
    statLabel: {
      fontSize: 12,
      fontWeight: '600',
      lineHeight: 16,
      opacity: 0.7,
    },
    actions: {
      marginTop: 18,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    cta: {
      flexShrink: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 50,
      paddingLeft: 22,
      paddingRight: 18,
      borderRadius: theme.borderRadius.pill,
    },
    ctaText: {
      flexShrink: 1,
      fontSize: 16,
      fontWeight: '700',
      lineHeight: 21,
    },
    secondary: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: 50,
      paddingHorizontal: 16,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: theme.colors.onGoldVeil,
    },
    secondaryPressed: {
      opacity: 0.6,
    },
    secondaryText: {
      fontSize: 15,
      fontWeight: '600',
      lineHeight: 20,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
