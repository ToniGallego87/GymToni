import React from 'react';
import {
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Text } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { subscribeTheme } from '@lib/themeStore';
import { FitText } from './FitText';
import { CardTint } from './CardTint';
import { TrendDelta } from './TrendDelta';

interface ChartCardProps {
  /** Color del tinte del fondo (`accentLine` = sin teñir). */
  accent: string;
  /** Icono del título (18px). */
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  /** Qué MIDE la gráfica ("Progreso / semana", "kcal / mes"). */
  title: string;
  /** Dato de cabecera a la derecha del título (mejora, total del mes…). */
  right?: React.ReactNode;
  /** `right` y `summary` en palabras, para el lector de pantalla. */
  detailLabel?: string;
  /** Cifras bajo la cabecera, dentro de la zona pulsable (`StatsStrip`). */
  summary?: React.ReactNode;
  /** Hay gráfica que desplegar. Sin esto la cabecera no se pulsa ni hay galón. */
  expandable?: boolean;
  expanded?: boolean;
  onToggle?: () => void;
  /** La gráfica y su filtro: se centran solos (ver `ChartArea`). */
  children?: React.ReactNode;
  /** Márgenes: los pone la pantalla, que es quien conoce su ritmo vertical. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Tarjeta de gráfica de la app: superficie plana, cabecera
 * pulsable (icono + qué mide + galón, y un dato a la derecha), cifras opcionales
 * debajo y, al desplegar, la gráfica con su filtro centrados.
 *
 * Fuente ÚNICA de Inicio (progreso semanal) y Cardio (métrica mensual). Antes
 * eran dos copias que habían derivado: Inicio centraba el contenido y dejaba el
 * padding lateral a cero, Cardio lo ponía a 16 y centraba en un contenedor
 * aparte, y los márgenes inferiores no coincidían. El aspecto común es el de
 * Inicio —padding lateral 0 en la tarjeta y 16 en la cabecera—, porque así la
 * gráfica (de ancho `getChartWidth`, que es más ancha que el hueco entre
 * paddings de 16) respira dentro de la tarjeta en vez de invadirlos.
 *
 * Progreso por ejercicio no la usa: su tarjeta no es pulsable ni colapsable y
 * su título es el GIF del ejercicio. De ella sí comparte la parte de abajo,
 * `ChartArea`, que es donde vivían las diferencias de centrado y márgenes.
 */
export function ChartCard({
  accent,
  icon,
  title,
  right,
  detailLabel,
  summary,
  expandable = false,
  expanded = false,
  onToggle,
  children,
  style,
}: ChartCardProps) {
  return (
    <View style={[styles.card, style]}>
      <CardTint accent={accent} />
      <TouchableOpacity
        style={styles.header}
        onPress={expandable ? onToggle : undefined}
        disabled={!expandable}
        activeOpacity={0.85}
        accessibilityRole={expandable ? 'button' : undefined}
        accessibilityState={expandable ? { expanded } : undefined}
        // Explícita: sin ella Android la compone con lo de dentro, glifos de
        // los iconos incluidos.
        accessibilityLabel={[title, detailLabel].filter(Boolean).join(', ')}
      >
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <MaterialCommunityIcons
              name={icon}
              size={18}
              color={theme.colors.text}
            />
            {/* FitText y no `adjustsFontSizeToFit`: en Android a veces medía la
                caja para el título entero pero partía la última palabra a una
                segunda línea que `numberOfLines` ocultaba. FitText cuenta las
                líneas reales y baja la letra hasta que cabe en una. */}
            <FitText
              key={title}
              style={styles.title}
              maxLines={1}
              minFontSize={14}
              // La cabecera es de alto fijo (igual en todas las gráficas).
              maxFontSizeMultiplier={1.15}
            >
              {title}
            </FitText>
            {expandable && (
              <MaterialCommunityIcons
                name={expanded ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={theme.colors.text}
              />
            )}
          </View>
          {right}
        </View>
        {summary}
      </TouchableOpacity>

      {expandable && expanded && <ChartArea>{children}</ChartArea>}
    </View>
  );
}

interface ChartCardStatProps {
  /** Qué es la cifra ("este mes", "desde la semana 1"). */
  caption: string;
  /** Cifra en texto ("1.240 kcal"). */
  text?: string;
  /**
   * O una tendencia (▲/▼ + %), pintada con `TrendDelta`. `suffix`/`decimals`
   * para cuando el cambio no es un % (" kg" en Progreso por ejercicio).
   */
  trend?: { value: number; color?: string; suffix?: string; decimals?: number };
}

/**
 * El dato de la derecha de la cabecera (`right` de `ChartCard`): cifra arriba y
 * rótulo debajo. Fuente ÚNICA para Inicio (% de progreso) y Cardio (kcal del
 * mes): antes cada pantalla lo maquetaba con su tipografía y la cifra de kcal,
 * más grande que la del %, hacía la tarjeta colapsada de Cardio más alta. Aquí
 * la cifra tiene un alto fijo sea texto o tendencia, así que miden lo mismo.
 */
export function ChartCardStat({ caption, text, trend }: ChartCardStatProps) {
  return (
    <View style={styles.stat}>
      <View style={styles.statValueRow}>
        {trend ? (
          <TrendDelta
            value={trend.value}
            color={trend.color}
            suffix={trend.suffix}
            decimals={trend.decimals}
            iconSize={16}
            textStyle={styles.statValue}
          />
        ) : (
          <Text
            style={[styles.statValue, styles.statValueText]}
            maxFontSizeMultiplier={1.2}
          >
            {text}
          </Text>
        )}
      </View>
      <Text
        style={styles.statCaption}
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
      >
        {caption}
      </Text>
    </View>
  );
}

/**
 * La gráfica y su `SegmentedFilter`, centrados. Ambos miden `getChartWidth`, que
 * no depende del padding de la tarjeta, así que el bloque se centra en su propio
 * contenedor (la cabecera necesita el ancho completo y no deja centrar arriba).
 *
 * El hueco entre la gráfica y el filtro lo pone el propio `SegmentedFilter`
 * (`SEGMENTED_FILTER_CHART_GAP`) en cada pantalla; aquí solo vive el centrado y
 * el aire inferior, que era otra de las cosas que habían derivado.
 */
export function ChartArea({
  children,
  style,
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.area, style]}>{children}</View>;
}

const makeStyles = () =>
  StyleSheet.create({
    card: {
      borderRadius: theme.borderRadius.md,
      // Sin padding lateral: la cabecera pone el suyo y la gráfica —más ancha
      // que el hueco entre paddings— se centra con aire a los dos lados.
      paddingVertical: 18,
      paddingHorizontal: 0,
      overflow: 'hidden',
      backgroundColor: theme.colors.surface,
      ...theme.shadow.card,
    },
    header: {
      width: '100%',
      paddingHorizontal: 16,
    },
    // Alto mínimo = el de `ChartCardStat` (cifra 22 + rótulo 16): con dato o
    // sin él, la tarjeta colapsada mide lo mismo en Inicio y en Cardio.
    headerRow: {
      minHeight: 38,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      // El dato de la derecha manda: el título cede antes que él.
      flexShrink: 1,
      minWidth: 0,
    },
    title: {
      fontSize: 20,
      fontFamily: theme.fonts.display,
      color: theme.colors.text,
      lineHeight: 28,
      // Una línea de alto aunque FitText, mientras mide, lo deje en dos: así la
      // cabecera no da un salto en esos fotogramas. Con sitio para la letra
      // grande del sistema (28 × 1,15).
      maxHeight: 33,
      textAlignVertical: 'center',
      flexShrink: 1,
    },
    area: {
      alignItems: 'center',
    },
    stat: {
      alignItems: 'flex-end',
      marginLeft: 12,
    },
    statValueRow: {
      // Crece con la letra del sistema: con alto fijo la cifra se cortaba.
      minHeight: 22,
      justifyContent: 'center',
    },
    statValue: {
      fontSize: 18,
      fontWeight: '700',
      lineHeight: 22,
    },
    statValueText: {
      color: theme.colors.white,
    },
    statCaption: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.colors.textSecondary,
      lineHeight: 16,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
