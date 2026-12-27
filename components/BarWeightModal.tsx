import { subscribeTheme } from '@lib/themeStore';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { theme } from '@lib/theme';
import { localizeDecimals, parseTypedNumber, t } from '@lib/i18n';
import { sanitizeDecimalInput } from '@lib/parsers';
import { BAR_KG, MAX_BAR_KG } from '@lib/plates';
import { AppModal } from './AppModal';
import { Button } from './Button';

interface BarWeightModalProps {
  visible: boolean;
  exerciseName: string;
  /** Lo que pesa ahora la barra de ese ejercicio. */
  barKg: number;
  onSave: (kg: number) => void;
  onClose: () => void;
}

/**
 * Peso de la barra de UN ejercicio, desde la línea de discos del registro. Se
 * teclea (no es un `ValueStepper`): las barras no van a saltos, hay de 20, 15,
 * 12, 7,5… Vacío vuelve a la olímpica.
 */
export function BarWeightModal({
  visible,
  exerciseName,
  barKg,
  onSave,
  onClose,
}: BarWeightModalProps) {
  const [value, setValue] = useState('');
  // Al abrir, el peso de ese ejercicio (no lo que se dejó sin guardar).
  useEffect(() => {
    if (visible) setValue(localizeDecimals(String(barKg)));
  }, [visible, barKg]);

  const typed = value.trim() ? parseTypedNumber(value) : BAR_KG;
  const valid = typed >= 0 && typed <= MAX_BAR_KG;
  const save = () => {
    if (valid) onSave(typed);
  };

  return (
    <AppModal
      visible={visible}
      onRequestClose={onClose}
      icon="weight-lifter"
      title={t('Peso de la barra')}
      message={t('Se guarda para «{name}».', { name: exerciseName })}
      footer={
        <>
          <Button title={t('Guardar')} onPress={save} disabled={!valid} />
          <Button title={t('Cancelar')} variant="secondary" onPress={onClose} />
        </>
      }
    >
      <TextInput
        style={styles.input}
        maxFontSizeMultiplier={1.2}
        value={value}
        onChangeText={(text) => setValue(sanitizeDecimalInput(text))}
        placeholder={String(BAR_KG)}
        placeholderTextColor={theme.colors.textMuted}
        keyboardType="decimal-pad"
        returnKeyType="done"
        onSubmitEditing={save}
        maxLength={5}
        autoFocus
        selectTextOnFocus
        accessibilityLabel={t('Peso de la barra')}
      />
      <Text style={[styles.hint, !valid && styles.hintError]}>
        {t('En kg, hasta {max}', { max: MAX_BAR_KG })}
      </Text>
    </AppModal>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    // La misma cifra grande que las casillas del registro.
    input: {
      height: 56,
      marginTop: 14,
      paddingVertical: 0,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1.5,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.background,
      fontSize: 30,
      lineHeight: 42,
      fontFamily: theme.fonts.display,
      letterSpacing: 0.5,
      includeFontPadding: false,
      textAlign: 'center',
      textAlignVertical: 'center',
      color: theme.colors.text,
    },
    hint: {
      marginTop: 8,
      fontSize: 13,
      lineHeight: 18,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    hintError: {
      color: theme.colors.error,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
