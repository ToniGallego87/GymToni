import React, { createContext, forwardRef, useContext } from 'react';
import {
  PixelRatio,
  Platform,
  StyleProp,
  StyleSheet,
  Text as NativeText,
  TextInput as NativeTextInput,
  TextInputProps,
  TextProps,
  TextStyle,
} from 'react-native';
import { fontForWeight } from '@lib/fonts';
import { FontScaling, fittingLineHeight, scaledSize } from '@lib/fontScale';
import { theme } from '@lib/theme';

/**
 * `Text` y `TextInput` de la app: iguales que los de React Native, pero en
 * Figtree. Android no sabe sacar pesos de una fuente cargada en caliente (los
 * finge engordando el trazo), así que cada `fontWeight` se traduce aquí a su
 * archivo. Las pantallas siguen escribiendo `fontWeight` como siempre; NO
 * importar `Text` ni `TextInput` de 'react-native'.
 */

// Un texto dentro de otro hereda la letra del padre si no pide peso propio;
// ponerle la normal le quitaría la negrita heredada.
const InsideText = createContext(false);

const cache = new WeakMap<object, TextStyle>();

/**
 * Android mide un texto con el ancho exacto de su caja (906,75 px) y lo pinta en
 * la caja ya redondeada (906). Si llenaba el renglón justo, al pintar la última
 * palabra baja a un renglón que nadie reservó y no se ve ("(hasta 5:00)" en
 * Configuración, con la letra del sistema al 150 %). Casi un píxel de relleno a
 * la derecha hace que la medida nunca dé por bueno más ancho del que habrá; y
 * como Android recorta el relleno a píxeles enteros, al pintar no quita nada.
 */
const MEASURE_SLACK_PX = 0.99;

function measureSlack(style: TextStyle): TextStyle | null {
  const right =
    style.paddingEnd ??
    style.paddingRight ??
    style.paddingHorizontal ??
    style.padding ??
    0;
  // Un relleno en % no se sabe cuánto es hasta maquetar: se deja como está.
  if (typeof right !== 'number') return null;
  const ratio = PixelRatio.get();
  const padding = (Math.floor(right * ratio) + MEASURE_SLACK_PX) / ratio;
  return style.paddingEnd != null
    ? { paddingEnd: padding }
    : { paddingRight: padding };
}

function withFont(
  style: StyleProp<TextStyle>,
  nested: boolean,
  slack = true
): TextStyle {
  const cacheable = !nested && slack && !!style && !Array.isArray(style);
  if (cacheable) {
    const hit = cache.get(style as object);
    if (hit) return hit;
  }
  const flat = StyleSheet.flatten(style) ?? {};
  const { fontWeight, ...rest } = flat;
  let result: TextStyle;
  if (rest.fontFamily) {
    result = rest;
  } else if (nested && fontWeight == null) {
    result = rest;
  } else {
    result = { ...rest, fontFamily: fontForWeight(fontWeight) };
  }
  // Sin el relleno extra de Android: la letra queda centrada junto a su icono.
  if (!nested && result.includeFontPadding === undefined) {
    result = { ...result, includeFontPadding: false };
  }
  if (!nested && slack && Platform.OS === 'android') {
    result = { ...result, ...measureSlack(result) };
  }
  if (cacheable) cache.set(style as object, result);
  return result;
}

// La curva de letra grande llegó con Android 14 (API 34).
const CURVED = Platform.OS === 'android' && Number(Platform.Version) >= 34;
const scalingNow = (max?: number | null): FontScaling => ({
  scale: PixelRatio.getFontScale(),
  curved: CURVED,
  max,
});

/** Alto en pantalla de un renglón de `Text`, con la letra del sistema puesta. */
export function renderedLineHeight(
  fontSize: number,
  lineHeight: number,
  max?: number
): number {
  const scaling = scalingNow(max);
  return scaledSize(fittingLineHeight(fontSize, lineHeight, scaling), scaling);
}

/** Con letra grande, el renglón que no corta la letra (ver lib/fontScale.ts). */
function withFittingLine(
  style: TextStyle,
  max: number | null | undefined
): TextStyle {
  const { fontSize, lineHeight } = style;
  if (!CURVED || !fontSize || !lineHeight) return style;
  const scaling = scalingNow(max);
  if (scaling.scale <= 1) return style;
  const fitted = fittingLineHeight(fontSize, lineHeight, scaling);
  return fitted === lineHeight ? style : { ...style, lineHeight: fitted };
}

export type Text = NativeText;
export const Text = forwardRef<NativeText, TextProps>(function Text(
  { style, children, ...rest },
  ref
) {
  const nested = useContext(InsideText);
  const text = (
    <NativeText
      ref={ref}
      {...rest}
      style={
        rest.allowFontScaling === false
          ? withFont(style, nested)
          : withFittingLine(withFont(style, nested), rest.maxFontSizeMultiplier)
      }
    >
      {children}
    </NativeText>
  );
  // El contexto solo hace falta si dentro puede haber otro texto.
  if (nested || typeof children === 'string' || typeof children === 'number') {
    return text;
  }
  return <InsideText.Provider value={true}>{text}</InsideText.Provider>;
});

export type TextInput = NativeTextInput;
export const TextInput = forwardRef<NativeTextInput, TextInputProps>(
  function TextInput({ style, ...rest }, ref) {
    return (
      <NativeTextInput
        ref={ref}
        cursorColor={theme.colors.primary}
        selectionHandleColor={theme.colors.primary}
        selectionColor={
          Platform.OS === 'ios'
            ? theme.colors.primary
            : theme.colors.primaryMuted
        }
        {...rest}
        style={withFont(style, false, false)}
      />
    );
  }
);
