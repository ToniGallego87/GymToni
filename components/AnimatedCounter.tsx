import React, { useEffect, useRef, useState } from 'react';
import { TextStyle, StyleProp } from 'react-native';
import { Text } from './AppText';
import { localizeDecimals } from '@lib/i18n';

interface AnimatedCounterProps {
  value: number;
  decimals?: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  style?: StyleProp<TextStyle>;
  /** Una sola línea que encoge la letra si no cabe en el ancho disponible. */
  shrinkToFit?: boolean;
  /** Tope a la letra del sistema, donde el número vive en un hueco fijo. */
  maxFontSizeMultiplier?: number;
  /** Lo que dice el lector de pantalla en vez del número a medio contar. */
  accessibilityLabel?: string;
}

// Cuenta desde 0 hasta `value` con easing, re-renderizando el número cada frame.
// Pensado para porcentajes destacados; usar con moderación (1 rAF por instancia).
export function AnimatedCounter({
  value,
  decimals = 1,
  duration = 700,
  prefix = '',
  suffix = '',
  style,
  shrinkToFit = false,
  maxFontSizeMultiplier,
  accessibilityLabel,
}: AnimatedCounterProps) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const start = Date.now();
    const tick = () => {
      const t = Math.min((Date.now() - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
      setDisplay(value * eased);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration]);

  return (
    <Text
      style={style}
      accessibilityLabel={accessibilityLabel}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      numberOfLines={shrinkToFit ? 1 : undefined}
      adjustsFontSizeToFit={shrinkToFit}
    >
      {prefix}
      {localizeDecimals(display.toFixed(decimals))}
      {suffix}
    </Text>
  );
}
