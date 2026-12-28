import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { theme } from '@lib/theme';
import { GLASS_FLOATING_BG } from './glassTokens';
import { GlassBlur } from './GlassBlur';

export const FLOATING_GLASS_BAR_HEIGHT = 64;
export const FLOATING_GLASS_BAR_MARGIN = 14;
export const FLOATING_PRIMARY_NAV_MIN_INSET = 0;
export const FLOATING_PRIMARY_NAV_SCROLL_EXTRA_PADDING = 28;

export function getFloatingPrimaryNavMetrics(bottomInset: number) {
  const bottom =
    Math.max(bottomInset, FLOATING_PRIMARY_NAV_MIN_INSET) +
    FLOATING_GLASS_BAR_MARGIN;
  const scrollBottomPadding =
    bottom +
    FLOATING_GLASS_BAR_HEIGHT +
    FLOATING_PRIMARY_NAV_SCROLL_EXTRA_PADDING;

  return { bottom, scrollBottomPadding };
}

interface FloatingGlassBarProps {
  bottom: number;
  children: React.ReactNode;
  style?: ViewStyle;
}

export function FloatingGlassBar({
  bottom,
  children,
  style,
}: FloatingGlassBarProps) {
  return (
    <View
      style={[
        styles.container,
        {
          left: FLOATING_GLASS_BAR_MARGIN,
          right: FLOATING_GLASS_BAR_MARGIN,
          bottom,
          minHeight: FLOATING_GLASS_BAR_HEIGHT,
        },
        style,
      ]}
    >
      <GlassBlur tint={GLASS_FLOATING_BG} style={styles.blur} />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    container: {
      position: 'absolute',
      zIndex: 30,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: GLASS_FLOATING_BG,
      overflow: 'hidden',
      justifyContent: 'center',
      ...theme.shadow.floating,
    },
    blur: {
      ...StyleSheet.absoluteFillObject,
    },
    content: {
      paddingHorizontal: 7,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
