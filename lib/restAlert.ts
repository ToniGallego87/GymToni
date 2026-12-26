import { Platform } from 'react-native';

// ¿Suena a su hora el aviso de fin de descanso? Solo Android: desde la 14, la
// alarma exacta viene denegada y expo-notifications cae a una que el sistema
// puede retrasar un 75 % de la espera (medido: minuto y medio tarde en un
// descanso de 2:00). Concederla es cosa del usuario, en los ajustes del móvil.
//
// El puente vive en el módulo del descanso (modules/pip-timer). Un binario sin
// él, iOS o web: todo a su hora, nada que pedir.

type RestAlertNative = {
  canAlertOnTime: () => boolean;
  openAlertSettings: () => void;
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
