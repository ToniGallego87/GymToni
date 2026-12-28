import { subscribeTheme } from '@lib/themeStore';
import React, { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { theme } from '@lib/theme';
import { dayNameText } from '@lib/textStyles';
import { CardTint } from './CardTint';

interface HistoryCardProps {
  /** Aro y tinte del día de hoy (mismo tratamiento en Inicio y Cardio). */
  isToday?: boolean;
  /** Color del día de hoy: oro, o lavanda en Cardio. */
  tone?: 'strength' | 'cardio';
  /** Hoy ya completado: aro y tinte en verde (hecho) en vez del dorado de
   * "por hacer / a medias". Solo tiene efecto junto a `isToday`. */
  isCompleted?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  children: ReactNode;
}

/**
 * Marco de una tarjeta de historial (una sesión de un día): fondo, borde,
 * sombra y el resalte de "hoy". Compartido por la tarjeta de día de Inicio
 * (fuerza, un `HistoryCardRow`) y la de Cardio (un `HistoryCardRow` por
 * disciplina y, si hay más de una, `HistoryCardHeader` encima) para que dejen
 * de divergir en tamaño y trato visual.
 */
export function HistoryCard({
  isToday,
  tone = 'strength',
  isCompleted,
  onPress,
  accessibilityLabel,
  children,
}: HistoryCardProps) {
  const todayDone = !!isToday && !!isCompleted;
  const todayAccent = todayDone
    ? theme.colors.success
    : tone === 'cardio'
    ? theme.colors.cardioFill
    : theme.colors.primaryLine;
  return (
    <Pressable
      style={({ pressed }: { pressed: boolean }) => [
        styles.card,
        isToday && [styles.cardToday, { borderColor: todayAccent }],
        pressed && styles.cardPressed,
      ]}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      {isToday && <CardTint accent={todayAccent} />}
      {children}
    </Pressable>
  );
}

/** Cabecera de un día con varias filas: la fecha es del día entero, no de una
 * de ellas (bajo la primera se leía como suya), y a la derecha lo que suman. */
export function HistoryCardHeader({
  date,
  total,
}: {
  date: string;
  total: string;
}) {
  return (
    <View style={styles.header}>
      <Text style={styles.headerDate} numberOfLines={1}>
        {date}
      </Text>
      <Text style={styles.headerTotal} numberOfLines={1}>
        {total}
      </Text>
    </View>
  );
}

interface HistoryCardRowProps {
  icon: ReactNode;
  title: string;
  /** Mismo formato en Inicio y Cardio: `weekdayDayMonth` ("Dom 4 oct"). Se
   * omite en las filas de disciplina de un día de Cardio con varias, donde
   * la fecha ya la lleva `HistoryCardHeader`. */
  date?: string;
  right?: ReactNode;
  /** Separación con la fila anterior: solo la llevan las filas de
   * disciplina que se apilan bajo la cabecera de un día de Cardio. */
  spaced?: boolean;
}

/** Icono grande a la izquierda, título y fecha debajo a su derecha, y
 * contenido libre pegado al borde derecho (porcentaje/opciones en Inicio,
 * kcal y minutos/km-h en Cardio). */
export function HistoryCardRow({
  icon,
  title,
  date,
  right,
  spaced,
}: HistoryCardRowProps) {
  return (
    <View style={[styles.row, spaced && styles.rowSpaced]}>
      <View style={styles.left}>
        <View style={styles.accent}>{icon}</View>
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {title}
          </Text>
          {!!date && (
            <Text style={styles.date} numberOfLines={1}>
              {date}
            </Text>
          )}
        </View>
      </View>
      {!!right && <View style={styles.right}>{right}</View>}
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    // Padding vertical menor que el horizontal y sin `minHeight`: el alto lo
    // da el contenido (icono de 36 + una o dos filas), no un mínimo que
    // sobraba aire en la lista que más se recorre.
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      paddingVertical: 12,
      paddingHorizontal: 14,
      marginTop: 6,
      justifyContent: 'center',
      overflow: 'hidden',
      ...theme.shadow.soft,
    },
    cardToday: {
      borderWidth: 2,
    },
    cardPressed: {
      opacity: 0.8,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
      paddingBottom: 8,
      marginBottom: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.border,
    },
    headerDate: {
      flexShrink: 1,
      fontSize: 14,
      fontWeight: '500',
      lineHeight: 18,
      color: theme.colors.textSecondary,
    },
    headerTotal: {
      fontSize: 15,
      fontWeight: '700',
      lineHeight: 18,
      color: theme.colors.text,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
    },
    rowSpaced: {
      marginTop: 10,
    },
    left: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      minWidth: 0,
    },
    accent: {
      width: 52,
      height: 52,
      marginRight: 12,
      borderRadius: theme.borderRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceAlt,
    },
    info: {
      flex: 1,
      minWidth: 0,
    },
    // Nombre: estilo display compartido con Inicio, Cardio y el selector de día.
    name: dayNameText(),
    date: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 1,
      lineHeight: 18,
      fontWeight: '500',
    },
    right: {
      alignItems: 'flex-end',
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
