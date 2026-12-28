import { subscribeTheme } from '@lib/themeStore';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { TextInput } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { t } from '@lib/i18n';
import { theme } from '@lib/theme';

interface PasswordFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  /** Contraseña que se está creando (autorrelleno de contraseña nueva). */
  isNew?: boolean;
}

/**
 * Campo de contraseña con ojo para verla. Las que se escriben una sola vez
 * (nueva, sin campo de repetir) se comprueban así antes de fijar una con una
 * errata; lo usan recuperar, cambiar y confirmar el borrado de la cuenta.
 */
export function PasswordField({
  value,
  onChangeText,
  placeholder,
  isNew = false,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.row}>
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType={isNew ? 'newPassword' : 'password'}
        autoComplete={isNew ? 'new-password' : 'current-password'}
      />
      <Pressable
        style={styles.toggle}
        onPress={() => setVisible((v) => !v)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={
          visible ? t('Ocultar contraseña') : t('Mostrar contraseña')
        }
      >
        <MaterialCommunityIcons
          name={visible ? 'eye-off-outline' : 'eye-outline'}
          size={22}
          color={theme.colors.textMuted}
        />
      </Pressable>
    </View>
  );
}

/**
 * Usuario para el gestor de contraseñas donde no se escribe el email (cambiar
 * la contraseña, o fijarla tras el código de recuperación). Sin él, al guardar
 * la contraseña nueva el gestor cogía como usuario otro campo, como el código
 * de un solo uso. Invisible y fuera del foco y de la accesibilidad: solo lo lee
 * el autorrelleno.
 */
export function AutofillUsername({ email }: { email: string }) {
  return (
    <TextInput
      style={styles.hiddenUsername}
      value={email}
      textContentType="username"
      autoComplete="email"
      focusable={false}
      showSoftInputOnFocus={false}
      caretHidden
      pointerEvents="none"
      importantForAccessibility="no"
      accessibilityElementsHidden
    />
  );
}

const makeStyles = () =>
  StyleSheet.create({
    row: { justifyContent: 'center' },
    hiddenUsername: {
      position: 'absolute',
      width: 1,
      height: 1,
      opacity: 0,
    },
    input: {
      backgroundColor: theme.colors.inputBg,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      paddingHorizontal: 14,
      paddingRight: 48,
      paddingVertical: 12,
      color: theme.colors.text,
      fontSize: 16,
    },
    toggle: {
      position: 'absolute',
      right: 0,
      width: 48,
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
