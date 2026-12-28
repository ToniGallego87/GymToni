import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';

interface DayBlockActionsProps {
  /** Copia el día al final de la rutina. Sin ella (ya hay 7 días), no se pinta. */
  onDuplicate?: () => void;
  /** Quita el día. Sin ella (es el único), no se pinta. */
  onRemove?: () => void;
}

/**
 * Lo que se hace con un día entero de una rutina que se edita, al pie de su
 * bloque y lejos del asa de ordenar: copiarlo y quitarlo. Quitar se lleva sus
 * ejercicios, así que quien lo usa pide confirmación.
 */
export function DayBlockActions({
  onDuplicate,
  onRemove,
}: DayBlockActionsProps) {
  if (!onDuplicate && !onRemove) return null;
  return (
    <View style={styles.row}>
      {onDuplicate && (
        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          onPress={onDuplicate}
          accessibilityRole="button"
          accessibilityLabel={t('Duplicar día')}
        >
          <MaterialCommunityIcons
            name="content-copy"
            size={16}
            color={theme.colors.primary}
          />
          <Text style={[styles.text, styles.duplicateText]}>
            {t('Duplicar día')}
          </Text>
        </Pressable>
      )}
      {onRemove && (
        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={t('Quitar día')}
        >
          <MaterialCommunityIcons
            name="trash-can-outline"
            size={16}
            color={theme.colors.error}
          />
          <Text style={[styles.text, styles.removeText]}>
            {t('Quitar día')}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    // Con letra grande no caben los dos en una línea: el segundo baja.
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginTop: 2,
    },
    button: {
      backgroundColor: theme.colors.surfaceAlt,
      flexGrow: 1,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
    },
    pressed: {
      opacity: 0.75,
    },
    text: {
      fontSize: 13,
      fontWeight: '700',
      lineHeight: 17,
    },
    duplicateText: {
      color: theme.colors.primary,
    },
    removeText: {
      color: theme.colors.error,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
