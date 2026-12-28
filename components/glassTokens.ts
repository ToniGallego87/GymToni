// Tokens del sistema glass. Dependen del modo del tema (día/noche). Ahora el
// tema cambia EN CALIENTE (lib/theme.ts): estos tokens son bindings `let` vivos
// que se recalculan al cambiar de tema (subscribeTheme) leyendo `theme.mode`.
// Los consumidores los leen en render y se re-renderizan cuando la raíz aplica
// el cambio de tema (useThemeVersion), recogiendo el valor nuevo sin reiniciar.
import { theme } from '@lib/theme';
import { subscribeTheme } from '@lib/themeStore';

// Tinta sobre el cristal de los avisos (GLASS_NOTICE_BG), que es oscuro en los
// dos temas: token fijo, no se invierte (en día `theme.colors.white` es tinta
// oscura y no se leería).
export const GLASS_NOTICE_TEXT = '#F7F7F5';

// El desenfoque de las barras es el módulo propio modules/glass-blur
// (components/GlassBlur.tsx): UNA captura reducida por frame compartida por
// todas las barras. El BlurView de expo-blur redibujaba la pantalla entera por
// instancia (~7 ms/frame cada barra en garnet, medido 2026-09-22). El tinte del
// cristal es el *_BG de cada barra.

// Barra superior: del color del lienzo, para que la pantalla sea una sola pieza
// y lo que se desliza por debajo solo se intuya.
export let GLASS_TOP_BAR_BG = 'rgba(10, 10, 12, 0.82)';

// Barra de pestañas y "Volver": la pieza flotante, un tono por encima de las
// tarjetas, densa para que los iconos se lean sobre cualquier contenido.
export let GLASS_FLOATING_BG = 'rgba(44, 44, 50, 0.86)';

// Cristal de los avisos que se posan sobre la lista (descanso, Toast): oscuro y
// denso en los dos temas, con tinta clara. Se lee de reojo, así que el
// contenido de detrás no puede competir.
export let GLASS_NOTICE_BG = 'rgba(38, 38, 43, 0.88)';

function recomputeGlassTokens() {
  const isLight = theme.mode === 'light';
  GLASS_TOP_BAR_BG = isLight
    ? 'rgba(241, 240, 234, 0.84)'
    : 'rgba(10, 10, 12, 0.82)';
  GLASS_FLOATING_BG = isLight
    ? 'rgba(255, 255, 255, 0.88)'
    : 'rgba(44, 44, 50, 0.86)';
  GLASS_NOTICE_BG = isLight
    ? 'rgba(22, 21, 15, 0.86)'
    : 'rgba(38, 38, 43, 0.88)';
}

// Valor inicial acorde al tema guardado, y recálculo en cada cambio de tema.
recomputeGlassTokens();
subscribeTheme(recomputeGlassTokens);
