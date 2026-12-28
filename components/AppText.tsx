import React, { createContext, forwardRef, useContext } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text as NativeText,
  TextInput as NativeTextInput,
  TextInputProps,
  TextProps,
  TextStyle,
} from 'react-native';
import { fontForWeight } from '@lib/fonts';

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

function withFont(style: StyleProp<TextStyle>, nested: boolean): TextStyle {
  const cacheable = !nested && !!style && !Array.isArray(style);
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
  if (cacheable) cache.set(style as object, result);
  return result;
}

export type Text = NativeText;
export const Text = forwardRef<NativeText, TextProps>(function Text(
  { style, children, ...rest },
  ref
) {
  const nested = useContext(InsideText);
  const text = (
    <NativeText ref={ref} {...rest} style={withFont(style, nested)}>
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
      <NativeTextInput ref={ref} {...rest} style={withFont(style, false)} />
    );
  }
);
