import { subscribeTheme } from '@lib/themeStore';
import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Pressable,
  StyleSheet,
  LayoutChangeEvent,
  TextStyle,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { Text } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme, getModeBackgroundColor } from '@lib/theme';
import { requestThemeReveal } from '@lib/themeTransition';
import { t } from '@lib/i18n';
import { openAchievements } from '@lib/achievementsLink';
import { useAccountLevel } from '@hooks/useAccountLevel';
import { useBackIntercept } from '@hooks/useBackIntercept';
import { LevelPill } from './LevelPill';
import { GlassBlur } from './GlassBlur';
import { GLASS_TOP_BAR_BG } from './glassTokens';

// Piezas de una barra ESTÁNDAR (una línea de título y una de subtítulo, que es
// lo que llevan todas), con los mismos números que sus estilos de más abajo.
const TOP_BAR_PADDING_TOP = 8;
// `iconTitle`.lineHeight. Un `titleElement` más bajo reserva el mismo renglón: el
// subtítulo empieza a la misma altura en todas las pantallas.
const TOP_BAR_TITLE_LINE = 28;
const TOP_BAR_TITLE_MAX_SCALE = 1.3;
const TOP_BAR_SUBTITLE_GAP = 1; // `subtitle`.marginTop
const TOP_BAR_SUBTITLE_LINE = 19; // `subtitle`.lineHeight
const TOP_BAR_PADDING_BOTTOM = theme.spacing.sm;

/**
 * Alto de la barra (sin el inset) mientras no se ha MEDIDO la de verdad: la suma
 * de las piezas de arriba, no una cifra redonda.
 *
 * Que sea exacta importa más de lo que parece. La pantalla pinta su contenido a
 * `topBarHeight + GLASS_TOP_BAR_CONTENT_GAP`, así que si la estimación se queda
 * corta el contenido aparece en su sitio y, en cuanto llega la medida real por
 * `onLayout`, DA UN SALTO hacia abajo. Con 50 se quedaba corta por 13 px en
 * todas las pantallas, y se notaba al entrar en cualquiera que no naciera tapada
 * por el splash (el registro, sin ir más lejos).
 */
export const GLASS_TOP_BAR_BASE_HEIGHT =
  TOP_BAR_PADDING_TOP +
  TOP_BAR_TITLE_LINE +
  TOP_BAR_SUBTITLE_GAP +
  TOP_BAR_SUBTITLE_LINE +
  TOP_BAR_PADDING_BOTTOM;

/**
 * Aire entre el borde inferior de la barra y el PRIMER elemento de la pantalla.
 * Único sitio donde se decide: toda pantalla con `GlassTopBar` lo suma al alto
 * medido de la barra (`topBarHeight + GLASS_TOP_BAR_CONTENT_GAP`) en su
 * `paddingTop`. Antes cada pantalla llevaba el número a mano (28) repetido
 * veinte veces, así que no había forma de ajustar el aire de una sola vez.
 */
export const GLASS_TOP_BAR_CONTENT_GAP = 14;

/**
 * Alto real de la barra y el `onLayout` que lo mide. TODA pantalla con
 * `GlassTopBar` usa esto para separar su contenido de la barra, que va flotando
 * (position: absolute) y no empuja nada.
 *
 * Hace falta MEDIRLA porque la barra CRECE con su contenido: `minHeight` es
 * `GLASS_TOP_BAR_BASE_HEIGHT + topInset`, pero un subtítulo —y más si ocupa dos
 * líneas, como "Selecciona el día que vas a registrar"— la deja bastante más
 * alta. Cada pantalla sumaba el hueco sobre la constante, así que el aire entre
 * la barra y el primer elemento se comía justo lo que el subtítulo hubiera
 * crecido: en las de subtítulo largo desaparecía del todo. Con la altura medida,
 * la separación (`GLASS_TOP_BAR_CONTENT_GAP`) es la misma en todas.
 */
export function useGlassTopBarHeight(topInset: number): {
  topBarHeight: number;
  onTopBarLayout: (event: LayoutChangeEvent) => void;
} {
  const [measured, setMeasured] = useState<number | null>(null);
  const onTopBarLayout = useCallback((event: LayoutChangeEvent) => {
    const next = Math.round(event.nativeEvent.layout.height);
    setMeasured((prev) => (prev === next ? prev : next));
  }, []);
  // Hasta la primera medida, la estimación calculada (exacta para la barra
  // estándar; solo la corrige un título o un subtítulo de dos líneas).
  return {
    topBarHeight: measured ?? GLASS_TOP_BAR_BASE_HEIGHT + topInset,
    onTopBarLayout,
  };
}

interface GlassTopBarProps {
  title: string;
  /**
   * Icono MaterialCommunityIcons junto al título. Es la forma estándar de
   * titular una pantalla (icono 18px + texto 20/800); usar `titleElement`
   * solo para casos especiales (logo de Inicio, icono de día).
   */
  icon?: string;
  /** Icono propio (la silueta del día) en la ficha, en vez de `icon`. */
  iconElement?: React.ReactNode;
  /** Color de la ficha: oro, o lavanda en las pantallas de cardio. */
  tone?: 'strength' | 'cardio';
  titleElement?: React.ReactNode;
  subtitle?: string;
  /**
   * Si se pasa, el subtítulo se vuelve pulsable (con un icono de lápiz-calendario
   * que lo delata como tocable) y ejecuta esto al pulsarlo. Se usa en el registro
   * para editar la fecha directamente desde el subtítulo.
   */
  onSubtitlePress?: () => void;
  /**
   * Icono del subtítulo pulsable: 'calendar-edit' (cambiar la fecha, por
   * defecto) o 'chevron-right' cuando lleva a otra pantalla (Inicio → ficha de
   * la rutina).
   */
  subtitleIcon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  topInset: number;
  rightElement?: React.ReactNode;
  /**
   * Menú de tres puntos (cambio de tema) al final de la barra. Activo por
   * defecto: es el marco compartido para que las opciones globales aparezcan
   * en TODAS las pantallas, no solo en Inicio. Pasar `false` para ocultarlo.
   */
  showMenu?: boolean;
  /**
   * Píldora de nivel (→ Logros) junto al menú. Activa por defecto; Logros la
   * oculta porque llevaría a la misma pantalla.
   */
  showLevelPill?: boolean;
  /**
   * Opciones propias de la pantalla que se añaden ARRIBA del cambio de tema en
   * el mismo menú de tres puntos (p. ej. "Temporizador de descanso" en el
   * registro). Cada una cierra el menú al pulsarse.
   */
  menuItems?: {
    icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
    label: string;
    onPress: () => void;
  }[];
  titleNumberOfLines?: number;
  subtitleNumberOfLines?: number;
  /**
   * Medida de la barra (`useGlassTopBarHeight`): la pantalla necesita su alto
   * REAL para separar el contenido, porque la barra flota y crece con el
   * subtítulo.
   */
  onLayout?: (event: LayoutChangeEvent) => void;
  containerStyle?: ViewStyle;
  titleStyle?: TextStyle;
}

export function GlassTopBar({
  title,
  icon,
  iconElement,
  tone = 'strength',
  titleElement,
  subtitle,
  onSubtitlePress,
  subtitleIcon = 'calendar-edit',
  topInset,
  rightElement,
  showMenu = true,
  showLevelPill = true,
  menuItems,
  titleNumberOfLines = 1,
  subtitleNumberOfLines = 2,
  onLayout,
  containerStyle,
  titleStyle,
}: GlassTopBarProps) {
  const topBarHeight = GLASS_TOP_BAR_BASE_HEIGHT + topInset;
  const topBarPaddingTop = topInset + TOP_BAR_PADDING_TOP;
  const { fontScale } = useWindowDimensions();
  const titleLine =
    TOP_BAR_TITLE_LINE * Math.min(fontScale, TOP_BAR_TITLE_MAX_SCALE);

  // Menú de tres puntos compartido: el botón va en la fila de la barra, pero el
  // desplegable y su fondo se pintan como HERMANOS de la barra (fuera de su
  // overflow:hidden, que si no los recortaría). El estado vive aquí para que
  // las opciones globales estén en el mismo sitio en TODAS las pantallas.
  const [menuOpen, setMenuOpen] = useState(false);
  // Con el menú abierto, el "atrás" lo cierra: antes salía de la pantalla.
  useBackIntercept(menuOpen, () => setMenuOpen(false));
  const { level } = useAccountLevel();
  const menuButtonRef = useRef<View>(null);

  // La opción ofrece siempre el modo contrario al activo.
  const nextMode = theme.mode === 'dark' ? 'light' : 'dark';
  const nextThemeIcon =
    nextMode === 'light' ? 'white-balance-sunny' : 'weather-night';
  const nextThemeLabel =
    nextMode === 'light' ? t('Modo claro') : t('Modo oscuro');

  // Dispara el revelado del cambio de tema desde el centro del BOTÓN de tres
  // puntos (measureInWindow da su posición en pantalla); el overlay de la raíz
  // lo pinta. El menú se cierra ANTES y se espera un frame: el overlay captura
  // la pantalla y el menú abierto no debe salir en el pantallazo.
  const handleSelectNextTheme = () => {
    setMenuOpen(false);
    const fire = (x: number, y: number) => {
      requestAnimationFrame(() =>
        requestThemeReveal({
          x,
          y,
          mode: nextMode,
          color: getModeBackgroundColor(nextMode),
        })
      );
    };
    const node = menuButtonRef.current;
    if (node && typeof node.measureInWindow === 'function') {
      node.measureInWindow((x, y, w, h) => fire(x + w / 2, y + h / 2));
    } else {
      fire(0, topBarHeight);
    }
  };

  // La barra crece con el contenido (minHeight) para que títulos de 2 líneas no
  // empujen el subtítulo contra el borde inferior; el paddingBottom garantiza aire.
  return (
    <>
      <View
        onLayout={onLayout}
        style={[
          styles.topBarBackground,
          { minHeight: topBarHeight, paddingTop: topBarPaddingTop },
          containerStyle,
        ]}
      >
        {/* Cristal esmerilado (modules/glass-blur): una captura por frame
            compartida con las demás barras. */}
        <GlassBlur tint={GLASS_TOP_BAR_BG} style={styles.topBarBlur} />
        <View style={styles.topBarContent}>
          <View style={styles.topBarRow}>
            {(!!icon || !!iconElement) && (
              <View
                style={[
                  styles.iconTile,
                  tone === 'cardio' && styles.iconTileCardio,
                ]}
              >
                {iconElement ?? (
                  <MaterialCommunityIcons
                    name={icon as any}
                    size={23}
                    color={
                      tone === 'cardio'
                        ? theme.colors.cardio
                        : theme.colors.primary
                    }
                  />
                )}
              </View>
            )}
            <View style={styles.textWrap}>
              {titleElement ? (
                <View
                  style={[styles.titleElementWrap, { minHeight: titleLine }]}
                >
                  {titleElement}
                </View>
              ) : icon ? (
                <Text
                  style={[styles.iconTitle, titleStyle]}
                  numberOfLines={titleNumberOfLines}
                  maxFontSizeMultiplier={TOP_BAR_TITLE_MAX_SCALE}
                >
                  {title}
                </Text>
              ) : (
                <Text
                  style={[styles.title, titleStyle]}
                  numberOfLines={titleNumberOfLines}
                >
                  {title}
                </Text>
              )}
              {!!subtitle &&
                (onSubtitlePress ? (
                  <Pressable
                    onPress={onSubtitlePress}
                    hitSlop={6}
                    style={({ pressed }) => [
                      styles.subtitleButton,
                      pressed && styles.subtitlePressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={subtitle}
                  >
                    <Text
                      style={styles.subtitleLink}
                      numberOfLines={subtitleNumberOfLines}
                    >
                      {subtitle}
                    </Text>
                    <MaterialCommunityIcons
                      name={subtitleIcon}
                      size={14}
                      color={theme.colors.primary}
                    />
                  </Pressable>
                ) : (
                  <Text
                    style={styles.subtitle}
                    numberOfLines={subtitleNumberOfLines}
                  >
                    {/* El espacio final es holgura: Android mide una línea al
                        ancho justo del texto y alguno ("2 sessions this
                        week") no cabía por décimas, contaba dos y dejaba la
                        barra más alta que las demás. */}
                    {`${subtitle} `}
                  </Text>
                ))}
            </View>
            {rightElement}
            {/* Nivel de la cuenta (solo el número), a la izquierda del menú: el
                acceso permanente a Logros. Cede su sitio al botón propio de la
                pantalla (editar, «Hoy»): con los dos, el título no cabía. */}
            {showMenu && showLevelPill && !rightElement && (
              <LevelPill
                level={level.level}
                compact
                onPress={openAchievements}
              />
            )}
            {showMenu && (
              <Pressable
                ref={menuButtonRef}
                onPress={() => setMenuOpen((o) => !o)}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.topBarMenuButton,
                  pressed && styles.topBarMenuButtonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={t('Opciones')}
              >
                <MaterialCommunityIcons
                  name="dots-vertical"
                  size={22}
                  color={theme.colors.text}
                />
              </Pressable>
            )}
          </View>
        </View>
      </View>
      {showMenu && menuOpen && (
        <Pressable
          style={styles.themeMenuBackdrop}
          onPress={() => setMenuOpen(false)}
          accessibilityRole="button"
          accessibilityLabel={t('Cerrar menú')}
        />
      )}
      {showMenu && menuOpen && (
        <View style={[styles.themeMenu, { top: topBarHeight + 4 }]}>
          {menuItems?.map((item) => (
            <Pressable
              key={item.label}
              onPress={() => {
                setMenuOpen(false);
                item.onPress();
              }}
              style={({ pressed }) => [
                styles.themeMenuItem,
                pressed && styles.themeMenuItemPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={item.label}
            >
              <MaterialCommunityIcons
                name={item.icon}
                size={20}
                color={theme.colors.text}
              />
              <Text style={styles.themeMenuItemText}>{item.label}</Text>
            </Pressable>
          ))}
          {!!menuItems?.length && <View style={styles.themeMenuDivider} />}
          <Pressable
            onPress={handleSelectNextTheme}
            style={({ pressed }) => [
              styles.themeMenuItem,
              pressed && styles.themeMenuItemPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={nextThemeLabel}
          >
            <MaterialCommunityIcons
              name={nextThemeIcon}
              size={20}
              color={theme.colors.text}
            />
            <Text style={styles.themeMenuItemText}>{nextThemeLabel}</Text>
          </Pressable>
        </View>
      )}
    </>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    topBarBackground: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 25,
      justifyContent: 'flex-start',
      backgroundColor: GLASS_TOP_BAR_BG,
      overflow: 'hidden',
    },
    topBarBlur: {
      ...StyleSheet.absoluteFillObject,
    },
    topBarContent: {
      paddingHorizontal: theme.spacing.md,
      // La misma pieza que entra en GLASS_TOP_BAR_BASE_HEIGHT: si cambia una,
      // cambia la otra, o la estimación vuelve a no cuadrar con la medida.
      paddingBottom: TOP_BAR_PADDING_BOTTOM,
    },
    topBarRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    textWrap: {
      flex: 1,
    },
    titleElementWrap: {
      justifyContent: 'center',
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      color: theme.colors.text,
    },
    // El icono de la pantalla, en su ficha: a la izquierda de título y subtítulo.
    iconTile: {
      width: 44,
      height: 44,
      borderRadius: theme.borderRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.primaryMuted,
    },
    iconTileCardio: {
      backgroundColor: theme.colors.cardioMuted,
    },
    iconTitle: {
      fontSize: 23,
      fontWeight: '700',
      letterSpacing: -0.4,
      color: theme.colors.text,
      lineHeight: TOP_BAR_TITLE_LINE,
    },
    subtitle: {
      marginTop: TOP_BAR_SUBTITLE_GAP,
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.textSecondary,
      lineHeight: 19,
    },
    subtitleButton: {
      marginTop: TOP_BAR_SUBTITLE_GAP,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      alignSelf: 'flex-start',
    },
    subtitlePressed: {
      opacity: 0.6,
    },
    // Pulsable: tinta dorada (rol de acción) en vez del gris del subtítulo, para
    // que se lea como algo que se puede tocar.
    subtitleLink: {
      fontSize: 14,
      color: theme.colors.primary,
      fontWeight: '600',
      lineHeight: 19,
    },
    topBarMenuButton: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.borderRadius.pill,
      backgroundColor: theme.colors.surfaceAlt,
    },
    topBarMenuButtonPressed: {
      opacity: 0.6,
    },
    themeMenuBackdrop: {
      ...StyleSheet.absoluteFillObject,
      zIndex: 26,
    },
    themeMenu: {
      position: 'absolute',
      right: theme.spacing.md,
      zIndex: 27,
      minWidth: 176,
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.borderRadius.md,
      paddingVertical: 6,
      overflow: 'hidden',
      ...theme.shadow.floating,
    },
    themeMenuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 12,
      paddingHorizontal: 14,
    },
    themeMenuItemPressed: {
      backgroundColor: theme.colors.surfaceAlt,
    },
    themeMenuDivider: {
      // `border` es casi idéntico a `surface` en oscuro (línea invisible): se usa
      // `textMuted`, un gris medio que contrasta en ambos temas.
      height: 1,
      backgroundColor: theme.colors.textMuted,
      opacity: 0.4,
      marginVertical: 4,
    },
    themeMenuItemText: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.colors.text,
      lineHeight: 20,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
