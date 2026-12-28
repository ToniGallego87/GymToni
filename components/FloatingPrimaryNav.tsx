import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import { Avatar } from './Avatar';
import { FloatingGlassBar } from './FloatingGlassBar';

// Diámetro de la foto en la barra: ocupa lo mismo que el icono al que sustituye.
const NAV_AVATAR_SIZE = 26;
const ICON_SIZE = 24;
const ITEM_HEIGHT = 50;
// Lo que tarda la píldora en pasar de una pestaña a otra: corto, para que el
// cambio no se lea como lento.
const MOVE_MS = 200;

type FloatingPrimaryNavKey =
  | 'home'
  | 'cardio'
  | 'calendar'
  | 'community'
  | 'profile';

interface FloatingPrimaryNavProps {
  bottom: number;
  activeTab: FloatingPrimaryNavKey;
  /**
   * Foto del perfil público. Si la hay, la pestaña de Perfil la pinta en lugar
   * del icono genérico: la cara propia se reconoce antes que una silueta, y de
   * paso la barra dice de un vistazo con qué cuenta estás.
   */
  profileAvatarUri?: string | null;
  /** Avisos pendientes en Comunidad: punto dorado sobre su icono. */
  communityNews?: boolean;
  /** El Calendario está enseñando el cardio: su píldora, en lavanda. */
  calendarCardio?: boolean;
  onPressHome?: () => void;
  onPressCardio?: () => void;
  onPressCalendar?: () => void;
  onPressCommunity?: () => void;
  onPressProfile?: () => void;
}

type NavItem = {
  key: FloatingPrimaryNavKey;
  label: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  onPress?: () => void;
};

/**
 * Barra de pestañas: cinco iconos y, en la que estás, una píldora de color con
 * su nombre. La píldora lleva el color de la sección (oro, o lavanda en
 * Cardio y en el Calendario de cardio), así que la barra dice dónde estás sin
 * leerla.
 */
export function FloatingPrimaryNav({
  bottom,
  activeTab,
  profileAvatarUri,
  communityNews,
  calendarCardio,
  onPressHome,
  onPressCardio,
  onPressCalendar,
  onPressCommunity,
  onPressProfile,
}: FloatingPrimaryNavProps) {
  const items: NavItem[] = [
    {
      // "Inicio", no "Fuerza": es como se llama la pantalla en su propia barra
      // superior, en la documentación y en el resto del código. El icono de
      // mancuerna ya dice que es la vista de fuerza.
      key: 'home',
      label: t('Inicio'),
      icon: 'dumbbell',
      onPress: onPressHome,
    },
    {
      key: 'cardio',
      label: t('Cardio'),
      icon: 'run-fast',
      onPress: onPressCardio,
    },
    {
      key: 'calendar',
      label: t('Calendario'),
      icon: 'calendar-blank',
      onPress: onPressCalendar,
    },
    {
      key: 'community',
      label: t('Comunidad'),
      icon: 'account-group',
      onPress: onPressCommunity,
    },
    {
      key: 'profile',
      label: t('Perfil'),
      icon: 'account',
      onPress: onPressProfile,
    },
  ];

  return (
    <FloatingGlassBar bottom={bottom}>
      {items.map((item) => {
        const isActive = item.key === activeTab;
        const showsDot = item.key === 'community' && !!communityNews;

        const isCardio =
          item.key === 'cardio' ||
          (item.key === 'calendar' && !!calendarCardio);
        const ink = !isActive
          ? theme.colors.textSecondary
          : isCardio
          ? theme.colors.onCardio
          : theme.colors.onGold;

        return (
          <Animated.View
            key={item.key}
            layout={LinearTransition.duration(MOVE_MS)}
            style={[
              styles.item,
              isActive && styles.itemActive,
              isActive && isCardio && styles.itemActiveCardio,
            ]}
          >
            <Pressable
              style={({ pressed }) => [
                styles.touch,
                pressed && !isActive && styles.pressed,
              ]}
              onPress={item.onPress}
              // La pestaña activa sigue siendo pulsable (no hace nada nuevo, pero
              // un toque en la pestaña en la que ya estás no debe parecer roto).
              disabled={!item.onPress}
              accessibilityRole="tab"
              accessibilityLabel={
                showsDot ? `${item.label}. ${t('Tienes avisos')}` : item.label
              }
              accessibilityState={{ selected: isActive }}
            >
              {item.key === 'profile' && profileAvatarUri ? (
                <Avatar uri={profileAvatarUri} size={NAV_AVATAR_SIZE} />
              ) : (
                <View>
                  <MaterialCommunityIcons
                    name={item.icon}
                    size={ICON_SIZE}
                    color={ink}
                  />
                  {showsDot && !isActive && <View style={styles.dot} />}
                </View>
              )}
              {isActive && (
                <Animated.View
                  entering={FadeIn.duration(MOVE_MS)}
                  style={styles.labelWrap}
                >
                  <Text
                    style={[styles.label, { color: ink }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                    maxFontSizeMultiplier={1.1}
                  >
                    {item.label}
                  </Text>
                </Animated.View>
              )}
            </Pressable>
          </Animated.View>
        );
      })}
    </FloatingGlassBar>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    item: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
      height: ITEM_HEIGHT,
      borderRadius: theme.borderRadius.pill,
      overflow: 'hidden',
    },
    // Ancho para el icono y el nombre más largo ("Calendario", "Comunidad").
    itemActive: {
      flexGrow: 2.7,
      backgroundColor: theme.colors.primaryFill,
    },
    itemActiveCardio: {
      backgroundColor: theme.colors.cardioFill,
    },
    touch: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
      paddingHorizontal: 6,
    },
    pressed: {
      opacity: 0.6,
    },
    dot: {
      position: 'absolute',
      top: -2,
      right: -5,
      width: 11,
      height: 11,
      borderRadius: 6,
      borderWidth: 2,
      borderColor: theme.colors.surfaceAlt,
      backgroundColor: theme.colors.primaryFill,
    },
    labelWrap: {
      flexShrink: 1,
    },
    label: {
      fontSize: 15,
      fontWeight: '700',
      lineHeight: 20,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
