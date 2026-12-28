import React from 'react';
import { StyleSheet, View } from 'react-native';
import { theme } from '@lib/theme';

interface CardTintProps {
  /** Color del estado que marca la tarjeta. El neutro (`accentLine`) no tiñe. */
  accent?: string;
}

/**
 * Tinte de estado de una tarjeta (lo que está en curso, lo hecho, un error):
 * una capa plana del color sobre el fondo OPACO de la tarjeta. Las tarjetas
 * neutras no lo llevan: se separan del lienzo por tono. El contenedor debe
 * tener `overflow: 'hidden'`.
 */
export function CardTint({ accent }: CardTintProps) {
  if (!accent || accent === theme.colors.accentLine) return null;
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: accent,
          opacity: theme.mode === 'light' ? 0.14 : 0.1,
        },
      ]}
      pointerEvents="none"
    />
  );
}
