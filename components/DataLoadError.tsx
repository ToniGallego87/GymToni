import { subscribeTheme } from '@lib/themeStore';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import { Text } from './AppText';
import { Button } from './Button';

/**
 * Lo que se ve si los datos guardados no se dejan leer al abrir la app (o al
 * cambiar de cuenta), en vez de la app vacía: seguir como si no hubiera nada
 * los pisaba. Desde aquí solo se puede reintentar.
 */
export function DataLoadError({
  detail,
  retrying,
  onRetry,
}: {
  /** El error tal cual: es lo que hay que enseñar al pedir ayuda. */
  detail: string;
  retrying: boolean;
  onRetry: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <MaterialCommunityIcons
        name="database-alert-outline"
        size={56}
        color={theme.colors.textSecondary}
      />
      <Text style={styles.title} accessibilityRole="header">
        {t('No se han podido abrir tus datos')}
      </Text>
      <Text style={styles.text}>
        {t(
          'No se ha borrado ni cambiado nada. Prueba otra vez; si sigue igual, reinicia el móvil y vuelve a abrir la app.'
        )}
      </Text>
      <Button
        title={retrying ? t('Abriendo…') : t('Reintentar')}
        onPress={onRetry}
        disabled={retrying}
        size="large"
        style={styles.button}
      />
      <Text style={styles.detail} numberOfLines={4} selectable>
        {detail}
      </Text>
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 32,
      backgroundColor: theme.colors.background,
    },
    title: {
      marginTop: 20,
      fontSize: 23,
      lineHeight: 28,
      fontWeight: '700',
      textAlign: 'center',
      color: theme.colors.text,
    },
    text: {
      marginTop: 10,
      fontSize: 15,
      lineHeight: 21,
      textAlign: 'center',
      color: theme.colors.textSecondary,
    },
    button: {
      alignSelf: 'stretch',
      marginTop: 28,
    },
    detail: {
      marginTop: 20,
      fontSize: 12,
      lineHeight: 17,
      textAlign: 'center',
      color: theme.colors.textMuted,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
