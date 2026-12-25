import { Slot } from 'expo-router';
import { initCrashReports } from '@lib/crashReports';

// Antes de pintar nada: así se entera también de un fallo al arrancar.
initCrashReports();

// Layout raíz mínimo: renderiza la ruta sin Stack/header ni safe-area wrapper, para
// que el contenido se dibuje edge-to-edge (la barra glass cubre el status bar).
export default function RootLayout() {
  return <Slot />;
}
