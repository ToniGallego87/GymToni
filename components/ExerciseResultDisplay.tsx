import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ParsedSet } from '../types';
import { formatParsedSet, isTimeBasedReps, loggedSetsOf } from '@lib/parsers';
import { getSetPerformanceScore } from '@lib/progress';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import { GradientFill } from './GradientFill';
import { ExerciseGifButton } from './ExerciseGifButton';
import { TrendDelta } from './TrendDelta';

interface ExerciseResultDisplayProps {
  exerciseName: string;
  // Id del catálogo del ejercicio (si viene de ahí), para la lupa de consulta.
  catalogId?: string;
  rawInput: string;
  parsedSets: ParsedSet[];
  notes?: string;
  previousSets?: ParsedSet[];
  // Fecha corta de esa sesión ("14 dic"), junto al rótulo "Anterior".
  previousDate?: string;
  // Mejora respecto a la sesión anterior; la pinta `TrendDelta`.
  improvement?: { isImproved: boolean; percent: number } | null;
  targetSets?: number;
  targetReps?: string | number;
  isDetail?: boolean;
  // Color de acento del día. Tiñe el degradado de fondo en detalle.
  accent?: string;
  // Fija un GIF al ejercicio de la rutina desde el buscador (botón Asignar).
  onAssignGif?: (catalogId: string) => void;
  // Abre la evolución de este ejercicio (gráfica de progreso) preseleccionado.
  onOpenProgress?: () => void;
  // Ejercicio ADICIONAL (no es del día, lib/extraExercises): borde azul y una
  // marca bajo el nombre. No trae comparación (no se compara con nada).
  extra?: boolean;
  // Carga con la que se puntúan las series (`exerciseLoad`): la misma del % de
  // la cabecera, para que las flechas no lo contradigan.
  load?: number;
}

type ComparisonStatus = 'up' | 'same' | 'down' | 'missing';

function compareSetPerformance(
  current?: ParsedSet,
  previous?: ParsedSet,
  load?: number
): ComparisonStatus {
  if (!current || !previous) return 'missing';

  // Misma métrica que el porcentaje global del ejercicio (1RM estimado): así la
  // flecha por serie no contradice el % de la cabecera.
  const currentScore = getSetPerformanceScore(current, load);
  const previousScore = getSetPerformanceScore(previous, load);

  if (currentScore > previousScore) return 'up';
  if (currentScore < previousScore) return 'down';

  return 'same';
}

// Lo mismo, dicho: el lector de pantalla no lee una flecha.
const statusWord = (status: ComparisonStatus): string | null =>
  status === 'up'
    ? t('Mejor')
    : status === 'down'
    ? t('Peor')
    : status === 'same'
    ? t('Igual')
    : null;

const STATUS_GLYPH: Record<ComparisonStatus, string> = {
  up: '↑',
  down: '↓',
  same: '=',
  missing: '·',
};

export function ExerciseResultDisplay({
  exerciseName,
  catalogId,
  rawInput,
  parsedSets,
  notes,
  previousSets,
  previousDate,
  improvement,
  targetSets,
  targetReps,
  isDetail = false,
  accent = theme.colors.current,
  onAssignGif,
  onOpenProgress,
  extra = false,
  load,
}: ExerciseResultDisplayProps) {
  // En render para leer los colores del tema VIVO (cambio de tema en caliente).
  const STATUS_COLOR: Record<ComparisonStatus, string> = {
    up: theme.colors.success,
    down: theme.colors.error,
    same: theme.colors.textSecondary,
    missing: theme.colors.textMuted,
  };
  const effectiveParsedSets = loggedSetsOf({ parsedSets, rawInput });

  // Sin sesión anterior con la que comparar, la mitad de la tarjeta serían
  // placeholders ("—" y glifos "·"): se colapsa a una sola columna ("lo que
  // hiciste"). El % de mejora ya llega vacío en ese caso (lo decide Detail).
  const hasPrevious = !!(previousSets && previousSets.length > 0);

  // Las series del plan se comparan fila a fila; las EXTRA (de más sobre el
  // objetivo) van detrás, con "+" y sin flecha: no puntúan, y compararlas con
  // una serie del plan de la otra sesión no diría nada.
  const planCurrent = effectiveParsedSets.filter((s) => !s.extra);
  const extraCurrent = effectiveParsedSets.filter((s) => s.extra);
  const planPrevious = (previousSets ?? []).filter((s) => !s.extra);
  const extraPrevious = (previousSets ?? []).filter((s) => s.extra);

  const timeBased = isTimeBasedReps(targetReps);
  const pairRows = (
    current: ParsedSet[],
    previous: ParsedSet[],
    isExtra: boolean
  ) => {
    const count = hasPrevious
      ? Math.max(current.length, previous.length)
      : current.length;
    const text = (set?: ParsedSet) =>
      set ? `${isExtra ? '+' : ''}${formatParsedSet(set, timeBased)}` : '—';
    return Array.from({ length: count }).map((_, i) => ({
      currentText: text(current[i]),
      previousText: text(previous[i]),
      status: isExtra
        ? null
        : compareSetPerformance(current[i], previous[i], load),
      isExtra,
    }));
  };
  const rows = [
    ...pairRows(planCurrent, planPrevious, false),
    ...pairRows(extraCurrent, extraPrevious, true),
  ];

  // El objetivo de la rutina, con su nombre: suelto entre las dos columnas
  // ("3×5-8") se leía como una serie hecha.
  const planText =
    targetSets || targetReps
      ? t('Plan {plan}', { plan: `${targetSets || '-'}×${targetReps || '-'}` })
      : null;
  const previousTitle = previousDate
    ? `${t('Anterior')} · ${previousDate}`
    : t('Anterior');

  return (
    <View style={[styles.container, extra && styles.containerExtra]}>
      {isDetail && <GradientFill accent={accent} />}

      {/* Cabecera: nombre del ejercicio + objetivo y mejora a la derecha. */}
      <View style={styles.header}>
        {/* El GIF va en neutro AQUÍ (no en el registro, donde sí es dorado):
            consultar un entreno guardado no se hace para mirar cómo era el
            ejercicio, así que el oro le corresponde al nombre, que es el
            enlace a la evolución. */}
        <ExerciseGifButton
          name={exerciseName}
          catalogId={catalogId}
          size={18}
          style={styles.gifButtonNeutral}
          onAssign={onAssignGif}
        />
        {/* El nombre ES el enlace a la evolución del ejercicio ("¿voy
            subiendo en esto?"): en dorado y con el icono de gráfica al final,
            que es lo que dice que se puede pulsar. Antes era un botón aparte
            junto al GIF, con el mismo dibujo que este y sin rótulo. */}
        {onOpenProgress ? (
          <Pressable
            style={({ pressed }) => [
              styles.nameButton,
              pressed && styles.nameButtonPressed,
            ]}
            onPress={onOpenProgress}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('Ver evolución')}
          >
            {/* El icono va DENTRO del texto (los iconos de vector-icons son
                Text): así acompaña a la última palabra aunque el nombre ocupe
                dos líneas, en vez de quedarse colgado al margen. */}
            <Text style={[styles.exerciseName, styles.exerciseNameLink]}>
              {exerciseName}{' '}
              <MaterialCommunityIcons
                name="chart-line"
                size={18}
                color={theme.colors.primary}
              />
            </Text>
          </Pressable>
        ) : (
          <Text style={styles.exerciseName}>{exerciseName}</Text>
        )}
        {!!improvement && (
          <TrendDelta
            value={improvement.percent}
            improved={improvement.isImproved}
          />
        )}
      </View>

      {extra && (
        <View style={styles.extraTag}>
          <MaterialCommunityIcons
            name="plus-circle-outline"
            size={14}
            color={theme.colors.emoji_blue}
          />
          <Text style={styles.extraTagText}>
            {t('Ejercicio adicional · no es de este día')}
          </Text>
        </View>
      )}

      {!!planText && <Text style={styles.planText}>{planText}</Text>}

      {/* Etiquetas de columna: solo con sesión anterior. Sin ella hay una
          columna y no hace falta decir que es la de esta sesión. */}
      {hasPrevious && (
        <View style={styles.columnHeader}>
          <Text
            style={[styles.columnLabel, styles.columnLeft]}
            maxFontSizeMultiplier={1.15}
          >
            {t('Esta sesión')}
          </Text>
          <Text
            style={[styles.columnLabel, styles.columnRight]}
            maxFontSizeMultiplier={1.15}
          >
            {previousTitle}
          </Text>
        </View>
      )}

      {rows.length === 0 && (
        <Text style={styles.noSets}>{t('Sin series')}</Text>
      )}

      {rows.map((row, index) => (
        <View
          key={index}
          style={[styles.row, index > 0 && styles.rowDivider]}
          // Una frase por fila: suelto, el lector leía "60×8", "flecha
          // arriba", "60×7" sin decir cuál era de cuándo.
          accessible
          accessibilityLabel={[
            row.isExtra ? t('Serie extra') : t('Serie {n}', { n: index + 1 }),
            row.currentText,
            hasPrevious ? `${t('Anterior')}: ${row.previousText}` : null,
            row.status && statusWord(row.status),
          ]
            .filter(Boolean)
            .join('. ')}
        >
          <Text
            style={[
              styles.setValue,
              row.isExtra ? styles.extraValue : styles.currentValue,
            ]}
          >
            {row.currentText}
          </Text>
          {hasPrevious && (
            <>
              <Text
                style={[
                  styles.statusGlyph,
                  row.status && { color: STATUS_COLOR[row.status] },
                ]}
              >
                {row.status ? STATUS_GLYPH[row.status] : ''}
              </Text>
              <Text style={[styles.setValue, styles.previousValue]}>
                {row.previousText}
              </Text>
            </>
          )}
        </View>
      ))}

      {/* La nota del ejercicio, con su chincheta (la de la sesión lleva hoja). */}
      {!!notes && (
        <View
          style={styles.notesRow}
          accessible
          accessibilityLabel={`${t('Nota del ejercicio')}: ${notes}`}
        >
          <MaterialCommunityIcons
            name="pin-outline"
            size={13}
            color={theme.colors.textSecondary}
            style={styles.notesIcon}
          />
          <Text style={styles.notes}>{notes}</Text>
        </View>
      )}
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    container: {
      backgroundColor: 'transparent',
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      paddingHorizontal: 14,
      paddingVertical: 12,
      marginVertical: 5,
      overflow: 'hidden',
      ...theme.shadow.soft,
    },

    containerExtra: {
      borderWidth: 2,
      borderColor: theme.colors.emoji_blue,
    },
    extraTag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: -2,
      marginBottom: 8,
    },
    extraTagText: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.colors.emoji_blue,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 8,
    },

    // Misma fuente que el título de cada ejercicio en la vista de inserción
    // (ExerciseInputField): display (Anton).
    exerciseName: {
      flex: 1,
      fontSize: 19,
      fontFamily: theme.fonts.display,
      letterSpacing: 0.3,
      color: theme.colors.text,
      lineHeight: 27,
    },

    // Nombre pulsable (→ evolución del ejercicio): fila nombre + icono de
    // gráfica, que ocupa lo que queda entre el GIF y el % de mejora.
    nameButton: {
      flex: 1,
      minWidth: 0,
    },
    nameButtonPressed: {
      opacity: 0.7,
    },
    exerciseNameLink: {
      color: theme.colors.primary,
    },
    // Quita el borde dorado que `ExerciseGifButton` trae por defecto (allí sí
    // corresponde: en el registro el GIF es la referencia de cómo se hace).
    // Tan alto como dos líneas del nombre (2 x lineHeight 27), para que el
    // GIF se vea y no quede como un sello al lado de un título a dos líneas.
    gifButtonNeutral: {
      borderColor: theme.colors.border,
      width: 54,
      height: 54,
    },

    columnHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 2,
    },

    columnLabel: {
      flex: 1,
      fontSize: 12,
      color: theme.colors.textMuted,
      textTransform: 'uppercase',
      fontWeight: '700',
      letterSpacing: 0.8,
      lineHeight: 15,
    },

    columnLeft: {
      textAlign: 'left',
    },

    columnRight: {
      textAlign: 'right',
    },

    // Objetivo de la rutina ("Plan 3×5-8"), bajo el nombre.
    planText: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.textSecondary,
      lineHeight: 18,
      marginTop: -2,
      marginBottom: 8,
    },
    noSets: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      lineHeight: 20,
    },

    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 5,
    },

    rowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },

    setValue: {
      flex: 1,
      fontSize: 18,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
      lineHeight: 23,
    },

    currentValue: {
      color: theme.colors.text,
    },

    // Serie extra: apuntada pero fuera del plan (no puntúa), en tinta segunda.
    extraValue: {
      color: theme.colors.textSecondary,
    },

    previousValue: {
      textAlign: 'right',
      color: theme.colors.textSecondary,
    },

    statusGlyph: {
      minWidth: 44,
      textAlign: 'center',
      fontSize: 18,
      fontWeight: '800',
      lineHeight: 23,
    },

    notesRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 6,
      marginTop: 8,
      paddingTop: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    notesIcon: {
      marginTop: 2,
    },
    notes: {
      flex: 1,
      fontSize: 12,
      color: theme.colors.textSecondary,
      fontStyle: 'italic',
      lineHeight: 17,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
