import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { StyleProp, StyleSheet, TextStyle, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { localizeDecimals, t } from '@lib/i18n';
import { AnimatedCounter } from './AnimatedCounter';

interface TrendDeltaProps {
  /** Valor del cambio. La magnitud mostrada es su valor absoluto. */
  value: number;
  /**
   * Dirección (verde ▲ / rojo ▼). Por defecto la marca el signo de `value`;
   * pásalo cuando la magnitud viene ya en positivo y el sentido va aparte.
   * Se ignora si el valor se lee como 0: eso es "igual", no una dirección.
   */
  improved?: boolean;
  /** Se pega tras el número: '%' (por defecto) o ' kcal'. */
  suffix?: string;
  decimals?: number;
  iconSize?: number;
  /** Ajuste extra de la tipografía del número (tamaño por defecto: 15). */
  textStyle?: StyleProp<TextStyle>;
  /**
   * Fuerza el color del signo y el número (por defecto, verde/rojo/ámbar según
   * la dirección). Lo usa la semana de descarga, que va en azul al margen del
   * signo.
   */
  color?: string;
  /** Encoge el número si no cabe en el ancho del contenedor (no salta de línea). */
  shrinkToFit?: boolean;
}

/**
 * Chip de tendencia: signo ▲/▼/= + el valor del cambio, animado desde 0. Único
 * componente para el indicador de subida/bajada que Inicio y Cardio repetían
 * con tipografías, colores y animación divergentes (Inicio animaba el número,
 * Cardio lo pintaba estático). Hoy lo usan también el registro (píldora de
 * mejora), la tira-resumen del Detalle y cada ejercicio del Detalle.
 *
 * Los TRES estados de la medida viven aquí: sube (verde ▲), baja (rojo ▼) e
 * igual (ámbar =). El "igual" no es una dirección, así que no lleva flecha:
 * pintarlo con una habría mentido sobre el dato (y es lo que pasaba cuando
 * cada pantalla se lo montaba por su cuenta).
 */
export function TrendDelta({
  value,
  improved,
  suffix = '%',
  decimals = 1,
  iconSize = 15,
  textStyle,
  color: colorOverride,
  shrinkToFit = false,
}: TrendDeltaProps) {
  // Lo que cuenta es la cifra que se LEE: un 0,02 salía como "▲ 0,0 %".
  const shownValue = Math.abs(value).toFixed(decimals);
  const isFlat = Number(shownValue) === 0;
  const isUp = improved ?? value >= 0;
  const color =
    colorOverride ??
    (isFlat
      ? theme.colors.warning
      : isUp
      ? theme.colors.success
      : theme.colors.error);
  // La flecha es un glifo: el sentido se dice con palabras.
  const amount = `${localizeDecimals(shownValue)}${suffix}`;
  const spoken = isFlat
    ? amount
    : isUp
    ? t('Sube {n}', { n: amount })
    : t('Baja {n}', { n: amount });
  return (
    <View style={[styles.row, shrinkToFit && styles.rowFit]}>
      <MaterialCommunityIcons
        name={isFlat ? 'equal' : isUp ? 'arrow-up-bold' : 'arrow-down-bold'}
        size={iconSize}
        color={color}
        importantForAccessibility="no"
        accessibilityElementsHidden
      />
      <AnimatedCounter
        value={Math.abs(value)}
        decimals={decimals}
        suffix={suffix}
        style={[
          styles.text,
          { color },
          textStyle,
          shrinkToFit && styles.textFit,
        ]}
        shrinkToFit={shrinkToFit}
        // Siempre va al lado de otra cosa (un título, unos días): más grande
        // que esto la pisa.
        maxFontSizeMultiplier={1.2}
        accessibilityLabel={spoken}
      />
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    rowFit: {
      maxWidth: '100%',
    },
    textFit: {
      flexShrink: 1,
    },
    text: {
      fontSize: 15,
      fontWeight: '700',
      lineHeight: 18,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
