import { subscribeTheme } from '@lib/themeStore';
import React, { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import { canAlertRestOnTime, openRestAlertSettings } from '@lib/restAlert';
import { useRestDuration } from '@lib/restTimerStore';

/**
 * Pie del ajuste del descanso (Configuración y menú ⋮ del registro) cuando Android
 * puede dar el aviso tarde (ver `lib/restAlert`): lo dice y lleva al permiso.
 * Concedido, desaparece. No sale si no hace falta ni con el descanso a 0:00.
 */
export function RestAlertNotice() {
  const restDuration = useRestDuration();
  const [onTime, setOnTime] = useState(canAlertRestOnTime);

  // El permiso se da fuera de la app: se vuelve a mirar al regresar.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setOnTime(canAlertRestOnTime());
    });
    return () => subscription.remove();
  }, []);

  if (onTime || restDuration <= 0) return null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>
        {t(
          'Con la pantalla apagada, Android puede avisarte más de un minuto tarde. Permite "Alarmas y recordatorios" y sonará a su hora.'
        )}
      </Text>
      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        onPress={openRestAlertSettings}
        accessibilityRole="button"
      >
        <MaterialCommunityIcons
          name="bell-ring-outline"
          size={18}
          color={theme.colors.primary}
        />
        <Text style={styles.buttonText}>{t('Avisar a su hora')}</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    wrap: {
      marginTop: 10,
      gap: 10,
    },
    text: {
      fontSize: 13,
      lineHeight: 18,
      color: theme.colors.text,
    },
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      backgroundColor: theme.colors.primaryMuted,
    },
    pressed: {
      opacity: 0.85,
    },
    buttonText: {
      flexShrink: 1,
      fontSize: 14,
      lineHeight: 19,
      fontWeight: '700',
      color: theme.colors.primary,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
