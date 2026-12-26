import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import { Avatar } from './Avatar';
import { FloatingGlassBar } from './FloatingGlassBar';
import { GLASS_ACTIVE_ITEM_BG, GLASS_ACTIVE_ITEM_BORDER } from './glassTokens';

// Diámetro de la foto en la barra: ocupa lo mismo que el icono al que sustituye.
const NAV_AVATAR_SIZE = 22;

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

export function FloatingPrimaryNav({
  bottom,
  activeTab,
  profileAvatarUri,
  communityNews,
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
      icon: 'calendar-month-outline',
      onPress: onPressCalendar,
    },
    {
      key: 'community',
      label: t('Comunidad'),
      icon: 'account-group-outline',
      onPress: onPressCommunity,
    },
    {
      key: 'profile',
      label: t('Perfil'),
      icon: 'account-circle-outline',
      onPress: onPressProfile,
    },
  ];

  return (
    <FloatingGlassBar bottom={bottom}>
      {items.map((item) => {
        const isActive = item.key === activeTab;
        const showsDot = item.key === 'community' && !!communityNews;

        return (
          <TouchableOpacity
            key={item.key}
            // Tamaño/posición del contenido constante: el fondo activo es una
            // capa absoluta (no un borde en el propio item), así el icono y el
            // texto no se reajustan al cambiar de pestaña.
            style={styles.item}
            onPress={item.onPress}
            // La pestaña activa sigue siendo pulsable (no hace nada nuevo, pero
            // un toque en la pestaña en la que ya estás no debe parecer roto).
            disabled={!item.onPress}
            activeOpacity={0.88}
            accessibilityRole="tab"
            accessibilityLabel={
              showsDot ? `${item.label}. ${t('Tienes avisos')}` : item.label
            }
            accessibilityState={{ selected: isActive }}
          >
            {isActive && (
              <Animated.View
                // Aparece creciendo desde muy pequeño hasta su tamaño: la barra es
                // una sola (vive en app/App.tsx), y al cambiar de pestaña el fondo
                // activo se monta en la nueva y reproduce esta entrada. Corta (no
                // un muelle): el muelle tardaba medio segundo en asentarse y el
                // cambio de pestaña se leía como lento.
                entering={ZoomIn.duration(140)}
                style={styles.itemActiveBg}
                pointerEvents="none"
              />
            )}
            {item.key === 'profile' && profileAvatarUri ? (
              // La foto sustituye al icono: mismo hueco (22 + su margen) para
              // que la fila no se descuadre. Activa lleva aro, que es como se
              // marca aquí lo seleccionado (el tinte no vale sobre una foto).
              <View
                style={[styles.avatarWrap, isActive && styles.avatarWrapActive]}
              >
                <Avatar uri={profileAvatarUri} size={NAV_AVATAR_SIZE} />
              </View>
            ) : (
              <View>
                <MaterialCommunityIcons
                  name={item.icon}
                  size={22}
                  style={[styles.icon, isActive && styles.iconActive]}
                />
                {showsDot && <View style={styles.dot} />}
              </View>
            )}
            <Text
              style={[styles.label, isActive && styles.labelActive]}
              numberOfLines={1}
              // Con 5 pestañas, etiquetas largas ("Calendario", "Comunidad") se
              // encogen lo justo para caber en su celda en vez de truncarse.
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              // Con la letra del sistema grande no bastaba con encoger y se
              // cortaban ("Calendari"): la celda no puede crecer.
              maxFontSizeMultiplier={1.15}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </FloatingGlassBar>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    item: {
      flex: 1,
      borderRadius: 14,
      minHeight: 50,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 4,
      paddingVertical: 6,
    },
    itemActiveBg: {
      position: 'absolute',
      top: 2,
      left: 2,
      right: 2,
      bottom: 2,
      borderRadius: 14,
      backgroundColor: GLASS_ACTIVE_ITEM_BG,
      borderWidth: 1,
      borderColor: GLASS_ACTIVE_ITEM_BORDER,
    },
    icon: {
      color: theme.colors.textSecondary,
      marginBottom: 3,
    },
    // El aro se pinta por fuera de la foto (borde + padding), así la cara no
    // encoge al pasar a activa ni se recorta contra el borde.
    avatarWrap: {
      marginBottom: 3,
      borderRadius: NAV_AVATAR_SIZE,
      borderWidth: 1.5,
      borderColor: 'transparent',
      opacity: 0.7,
    },
    avatarWrapActive: {
      borderColor: theme.colors.white,
      opacity: 1,
    },
    iconActive: {
      color: theme.colors.white,
    },
    dot: {
      position: 'absolute',
      top: -2,
      right: -5,
      width: 11,
      height: 11,
      borderRadius: 6,
      borderWidth: 1.5,
      borderColor: theme.colors.surface,
      backgroundColor: theme.colors.primary,
    },
    label: {
      color: theme.colors.textSecondary,
      fontSize: 11,
      fontWeight: '700',
      lineHeight: 14,
      letterSpacing: -0.2,
      textAlign: 'center',
    },
    labelActive: {
      color: theme.colors.white,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
