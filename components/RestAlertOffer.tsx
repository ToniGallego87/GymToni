import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { t } from '@lib/i18n';
import { getRestAlertOffered, setRestAlertOffered } from '@lib/appSettings';
import { canAlertRestOnTime, openRestAlertSettings } from '@lib/restAlert';
import { onRestEndedFrozen } from '@lib/restTimerStore';
import { Toast } from './Toast';

// expo-notifications no existe en web: se carga solo en nativo.
const Notifications: typeof import('expo-notifications') | null =
  Platform.OS !== 'web' ? require('expo-notifications') : null;

// Sale una sola vez: más tiempo que un aviso con acción normal.
const OFFER_MS = 10000;

/**
 * "¿El aviso del descanso llegó tarde? · Arreglar", al volver de un descanso que
 * acabó con la pantalla apagada. Una vez por móvil y solo si Android puede
 * retrasarlo: quien no abre Configuración no sabría por qué suena tarde.
 */
export function RestAlertOffer() {
  const [visible, setVisible] = useState(false);

  useEffect(
    () =>
      onRestEndedFrozen(async () => {
        if (getRestAlertOffered() || canAlertRestOnTime()) return;
        // Sin permiso de notificaciones no hubo aviso: ni tarde ni pronto.
        const permission = await Notifications?.getPermissionsAsync().catch(
          () => null
        );
        if (!permission?.granted) return;
        setRestAlertOffered();
        setVisible(true);
      }),
    []
  );

  if (!visible) return null;

  return (
    <Toast
      message={t('¿El aviso del descanso llegó tarde?')}
      duration={OFFER_MS}
      actionLabel={t('Arreglar')}
      onAction={openRestAlertSettings}
      onDismiss={() => setVisible(false)}
    />
  );
}
