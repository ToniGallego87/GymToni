import { Platform } from 'react-native';
import { t } from './i18n';
import { theme } from './theme';

// ¿Suena a su hora el aviso de fin de descanso? Solo Android: desde la 14, la
// alarma exacta viene denegada y expo-notifications cae a una que el sistema
// puede retrasar un 75 % de la espera (medido: minuto y medio tarde en un
// descanso de 2:00). Concederla es cosa del usuario, en los ajustes del móvil.
//
// Con eso no basta en Xiaomi: congela la app al apagar la pantalla y retiene la
// alarma hasta encenderla. De ahí la cuenta atrás en la bandeja, que es un
// servicio en primer plano: mientras dura, el sistema no la congela.
//
// El puente vive en el módulo del descanso (modules/pip-timer). Un binario sin
// él, iOS o web: todo a su hora, nada que pedir.

type RestAlertNative = {
  canAlertOnTime: () => boolean;
  openAlertSettings: () => void;
  startCountdown: (
    endAt: number,
    title: string,
    text: string,
    channelName: string,
    color: string
  ) => void;
  stopCountdown: () => void;
};

let nativeModule: RestAlertNative | null = null;

try {
  if (Platform.OS === 'android') {
    const core = require('expo-modules-core');
    nativeModule = core.requireNativeModule('PipTimer') as RestAlertNative;
  }
} catch {
  nativeModule = null;
}

/** false si Android puede retrasar el aviso de fin de descanso. */
export function canAlertRestOnTime(): boolean {
  try {
    return nativeModule?.canAlertOnTime() ?? true;
  } catch {
    return true;
  }
}

/** Abre "Alarmas y recordatorios" de la app en los ajustes de Android. */
export function openRestAlertSettings(): void {
  try {
    nativeModule?.openAlertSettings();
  } catch {
    // Sin esa pantalla en el móvil no hay nada que abrir.
  }
}

/** Pone (o mueve, con otro final) la cuenta atrás del descanso en la bandeja. */
export function showRestCountdown(endAt: number, exerciseName: string): void {
  try {
    nativeModule?.startCountdown(
      endAt,
      t('Descanso'),
      exerciseName ? t('Sigue con {exercise}', { exercise: exerciseName }) : '',
      t('Cuenta atrás del descanso'),
      theme.colors.primary
    );
  } catch {
    // Un binario sin el servicio: queda el aviso del final, como antes.
  }
}

/** Quita la cuenta atrás de la bandeja. */
export function hideRestCountdown(): void {
  try {
    nativeModule?.stopCountdown();
  } catch {
    // Nada que quitar.
  }
}
