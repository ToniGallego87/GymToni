import React, { useContext, useRef, useState } from 'react';
import {
  NativeSyntheticEvent,
  StyleSheet,
  TextLayoutEventData,
  TextProps,
} from 'react-native';
import { Text } from './AppText';
import { breaksWord, startTextFit, stepTextFit } from '@lib/textFit';
import { NarrowWindowContext } from './FullSizeLayoutLock';

// Interlineado al encoger dentro de una caja de alto fijo (`maxHeight`): con
// menos letra cabe una línea más en la misma caja.
const SHRUNK_LINE_HEIGHT_RATIO = 1.2;
// Redondeo a píxeles del alto que devuelve la medida.
const HEIGHT_TOLERANCE = 1;
const DEFAULT_FONT_SIZE = 14;

interface FitTextProps
  extends Omit<TextProps, 'children' | 'numberOfLines' | 'onTextLayout'> {
  /** Si el texto puede cambiar, ponle `key={texto}`: la medida es de ese texto. */
  children: string;
  /** Alto de la caja: el texto ocupa eso como mucho, en las líneas que hagan falta. */
  maxHeight?: number;
  /** Líneas como mucho (sustituye a `numberOfLines`, que cortaría con "…"). */
  maxLines?: number;
  /** Tamaño y alto de línea de partida (por defecto, los del `style`): si cabe así, no se toca. */
  fontSize?: number;
  lineHeight?: number;
  minFontSize?: number;
  /**
   * Cambia cuando cambia el ancho disponible (p. ej. al aparecer o quitarse algo
   * al lado): vuelve a medir desde el tamaño de partida. Sin él, solo se re-mide
   * hacia abajo si deja de caber.
   */
  layoutKey?: unknown;
}

/**
 * Texto que no se trunca ni parte palabras: baja la letra lo justo para caber
 * entero en su caja (`maxHeight` / `maxLines`) sin cortar ninguna palabra a
 * media línea ("Complementario" / "s"), pasando a más líneas si con ellas queda
 * mayor (ver lib/textFit.ts). La primera vez no se pinta hasta tener el
 * tamaño, que es cosa de un par de fotogramas.
 */
export function FitText({
  children,
  style,
  maxHeight,
  maxLines,
  fontSize,
  lineHeight,
  minFontSize = 7,
  layoutKey,
  ...rest
}: FitTextProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  const baseSize = fontSize ?? flat.fontSize ?? DEFAULT_FONT_SIZE;
  const baseLineHeight = lineHeight ?? flat.lineHeight;
  const minSize = Math.min(minFontSize, baseSize);

  const [fit, setFit] = useState(() => startTextFit(baseSize, minSize));
  const [measuredKey, setMeasuredKey] = useState(layoutKey);
  // Al entrar y al salir de la ventanita del descanso también se mide de nuevo:
  // si no, los títulos volvían de ella con la letra al mínimo.
  const narrow = useContext(NarrowWindowContext);
  const [measuredNarrow, setMeasuredNarrow] = useState(narrow);
  if (measuredKey !== layoutKey || measuredNarrow !== narrow) {
    setMeasuredKey(layoutKey);
    setMeasuredNarrow(narrow);
    setFit(startTextFit(baseSize, minSize));
  }
  // Mientras mide va transparente por COLOR y no por `opacity`: si nace dentro
  // de una animación de layout (`animateLayout`), Android anima la opacidad
  // hasta la que tenía al nacer, 0, y lo dejaba invisible para siempre ("Sem 3"
  // desaparecía del Calendario al pasar de Cardio a Fuerza).
  // Una vez pintado, las re-medidas no lo vuelven a ocultar (no parpadea).
  const shown = useRef(false);
  if (fit.done) shown.current = true;

  const handleTextLayout = (e: NativeSyntheticEvent<TextLayoutEventData>) => {
    const { lines } = e.nativeEvent;
    const height = lines.reduce((sum, l) => sum + l.height, 0);
    const fits =
      (maxHeight == null || height <= maxHeight + HEIGHT_TOLERANCE) &&
      (maxLines == null || lines.length <= maxLines) &&
      !breaksWord(lines.map((l) => l.text));
    setFit((current) => stepTextFit(current, fits));
  };

  const shrunkLineHeight =
    baseLineHeight == null
      ? undefined
      : fit.size === baseSize
      ? baseLineHeight
      : maxHeight != null
      ? fit.size * SHRUNK_LINE_HEIGHT_RATIO
      : (baseLineHeight * fit.size) / baseSize;

  return (
    <Text
      {...rest}
      style={[
        style,
        {
          fontSize: fit.size,
          lineHeight: shrunkLineHeight,
        },
        !fit.done && styles.probing,
        !shown.current && styles.measuring,
      ]}
      // Ni al mínimo cabe: entonces sí se corta, para no romper la tarjeta.
      numberOfLines={fit.done && fit.size <= fit.min ? maxLines : undefined}
      onTextLayout={handleTextLayout}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  measuring: { color: 'transparent' },
  // Se prueba con un punto menos de ancho del que habrá: un texto que cabía justo
  // al píxel se medía en una línea y Android lo pintaba en dos ("20 min" → "20").
  // Con borde y no con relleno, para no pisar el del `style`.
  probing: { borderRightWidth: 1, borderColor: 'transparent' },
});
