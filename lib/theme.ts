// Configuración de tema GymBro. El modo (oscuro/claro) se aplica EN CALIENTE,
// sin relanzar el bundle: `theme` es un singleton que se MUTA en su sitio al
// cambiar de tema (setThemeMode). La raíz de la app se suscribe con
// `useThemeVersion` y re-renderiza todo el árbol; las fábricas de estilos de
// módulo (`makeStyles` + `subscribeTheme`) recalculan su StyleSheet leyendo la
// nueva paleta. El idioma (i18n) se cambia igual, también en caliente.
import { useSyncExternalStore } from 'react';
import { FONT_FAMILY } from './fonts';
import {
  getStoredThemePreference,
  resolveThemeMode,
  setStoredThemePreference,
  ThemeMode,
  ThemePreference,
} from './appSettings';
import {
  getThemeVersion,
  notifyThemeChange,
  subscribeTheme,
} from './themeStore';

// Paleta de noche: negro neutro, superficies planas que se separan por TONO (sin
// bordes ni brillos) y dos colores de marca: oro = fuerza y acción principal,
// lavanda = cardio. Se exporta para superficies que van SIEMPRE en oscuro con
// independencia del tema activo (p. ej. el póster de logros). El resto de la app
// usa `theme.colors`.
export const darkColors = {
  primary: '#FFD426',
  primaryMuted: 'rgba(255, 212, 38, 0.14)',
  // Oro de SUPERFICIE (heros, botones y badges dorados), con `onGold` de tinta
  // encima. En noche coincide con `primary`: el oro brillante ya sirve igual de
  // relleno que de tinta sobre el fondo oscuro. Ver lightColors.
  primaryFill: '#FFD426',
  // Oro de LÍNEA: barras, anillos y puntos. Como no es texto le
  // basta 3:1, así que en día puede ser más amarillo que la tinta.
  primaryLine: '#FFD426',
  // Cardio: su color propio en toda la app (hero, calendario, gráficas), para
  // saber de un vistazo de qué va cada cosa. Mismos tres papeles que el oro:
  // `cardio` tinta, `cardioFill` relleno (con `onCardio` encima) y
  // `cardioMuted` tinte.
  cardio: '#BBA8FF',
  cardioFill: '#B7A3FF',
  cardioMuted: 'rgba(183, 163, 255, 0.16)',
  onCardio: '#17112E',
  background: '#0A0A0C',
  surface: '#18181C',
  surfaceAlt: '#26262B',
  // El mismo tono que `surfaceAlt`, pero en velo: para las piezas de una tarjeta
  // que a veces va teñida (hoy, hecho). Opaco, sobre el tinte era un parche gris.
  veil: 'rgba(255, 255, 255, 0.07)',
  // Filetes DENTRO de una tarjeta. Tarjetas, casillas y píldoras no llevan
  // contorno: se separan del lienzo por tono.
  border: '#2B2B31',
  text: '#F7F7F5',
  textSecondary: '#A6A6B0',
  // Texto de contexto (autor y hora, pistas, recuentos): ≥ 4,5:1 sobre
  // `background` y `surface`, un escalón por debajo de `textSecondary`.
  textMuted: '#8A8A94',
  // Gris de gráfica: barras de lo que no está en curso, pistas y tiradores.
  accentLine: '#3A3A42',
  // Fondo de inputs/controles hundidos.
  inputBg: '#0F0F12',
  // Botón DENTRO de un campo hundido (− / + del registro, flechas de
  // `ValueStepper`): de día, `surfaceAlt` sobre `inputBg` no se distinguía.
  control: '#26262B',
  // Tinta sobre el oro de superficie (`primaryFill`). El oro es vivo en AMBOS
  // temas, así que la tinta es oscura en ambos.
  onGold: '#141205',
  // Velo oscuro SOBRE los rellenos vivos (oro y lavanda): botones secundarios,
  // filetes y pistas dentro de las heros. Mismo valor en los dos temas.
  onGoldVeil: 'rgba(20, 18, 5, 0.1)',
  // Tinta sobre los rellenos sólidos de estado (rojo `error`, verde `success`).
  onDanger: '#160B0B',
  success: '#4ADE80',
  error: '#FF7070',
  warning: '#FFB454',
  overlay: 'rgba(0, 0, 0, 0.7)',
  // Velo tras un aviso momentáneo del centro (récord, mejora): oscuro, para
  // que la tarjeta se lea sola sobre el registro (con el velo ligero se
  // confundía con las cajas de peso y reps de detrás).
  scrim: 'rgba(0, 0, 0, 0.7)',
  // Descarga: azul cielo, lejos del lavanda de cardio.
  emoji_blue: '#74B8FF',
  emoji_orange: '#FF9F43',
  // Tintes translúcidos (fondos de chip/badge) de los colores de arriba: mismo
  // tono, alfa baja. Igual que `primaryMuted`, para que el modo día pueda
  // ajustarlos (nada de rgba a mano sueltos en pantallas).
  emoji_blueMuted: 'rgba(116, 184, 255, 0.14)',
  emoji_orangeMuted: 'rgba(255, 159, 67, 0.14)',
  successMuted: 'rgba(74, 222, 128, 0.14)',
  // Lienzo y tinta del QR: FIJOS (no se invierten con el tema). Un QR solo se
  // escanea con módulos oscuros sobre fondo claro, así que aquí el negro/blanco
  // son intencionales en ambas pieles y por eso llevan nombre de token.
  qrLight: '#FFFFFF',
  qrDark: '#000000',
  // Placa de los GIF del catálogo, que son opacos y blancos: FIJA también, para
  // que la llenen sin que se vea su recuadro.
  gifPlate: '#FFFFFF',
};

// Modo día: lienzo papel cálido y tarjetas blancas, sin bordes. Mismas CLAVES
// con roles invertidos donde toca.
const lightColors: typeof darkColors = {
  // El oro de día se parte en roles porque un solo tono no puede servir a todos
  // sobre un lienzo claro: `primary` es TINTA (texto e iconos: tiene que ser un
  // ámbar oscuro para dar 4,5:1 incluso sobre `inputBg` y `primaryMuted`),
  // `primaryFill` es SUPERFICIE (el mismo oro vivo que en noche, con `onGold`
  // encima) y `primaryLine` es decoración (le basta 3:1 o ir acompañada).
  primary: '#7A5600',
  primaryMuted: 'rgba(255, 212, 38, 0.3)',
  primaryFill: '#FFD426',
  primaryLine: '#C99500',
  cardio: '#5A3FC0',
  cardioFill: '#B7A3FF',
  cardioMuted: 'rgba(151, 122, 255, 0.2)',
  onCardio: '#17112E',
  background: '#F1F0EA',
  surface: '#FFFFFF',
  surfaceAlt: '#E4E1D7',
  veil: 'rgba(74, 66, 30, 0.15)',
  border: '#E4E2D9',
  text: '#16150F',
  textSecondary: '#57554B',
  // Mismo criterio que en noche: ≥ 4,5:1 sobre `background` y `surface`.
  textMuted: '#625F55',
  accentLine: '#CFCCBF',
  // Un punto más oscuro que el lienzo: un raíl suelto sobre él se tiene que ver.
  inputBg: '#E9E7DE',
  control: '#C8C4B5',
  onGold: '#141205',
  onGoldVeil: 'rgba(20, 18, 5, 0.1)',
  // Sobre los rojos/verdes profundos de día el blanco es la tinta que contrasta.
  onDanger: '#FFFFFF',
  success: '#136B35',
  error: '#B82A2A',
  warning: '#875000',
  overlay: 'rgba(20, 18, 10, 0.5)',
  scrim: 'rgba(20, 18, 10, 0.55)',
  emoji_blue: '#1C5AA6',
  emoji_orange: '#9A4A00',
  emoji_blueMuted: 'rgba(28, 90, 166, 0.12)',
  emoji_orangeMuted: 'rgba(154, 74, 0, 0.12)',
  successMuted: 'rgba(19, 107, 53, 0.12)',
  // Fijos en ambos temas (ver darkColors): un QR siempre negro sobre blanco.
  qrLight: '#FFFFFF',
  qrDark: '#000000',
  gifPlate: '#FFFFFF',
};

function buildTheme(mode: ThemeMode) {
  return {
    mode: mode,
    // Estilo de la barra de estado acorde al fondo del tema.
    statusBarStyle: (mode === 'light' ? 'dark' : 'light') as 'light' | 'dark',
    colors: mode === 'light' ? lightColors : darkColors,

    // Titulares y cifras grandes: Figtree en su peso más alto (ver lib/fonts.ts).
    fonts: {
      display: FONT_FAMILY.extrabold,
    },

    spacing: {
      xs: 6,
      sm: 10,
      md: 16,
      lg: 22,
      xl: 28,
    },

    borderRadius: {
      sm: 14,
      md: 22,
      lg: 28,
      xl: 34,
      pill: 999,
    },

    // Las superficies son planas, sin sombra, en los dos temas: se separan por
    // tono. Solo la lleva lo que flota de verdad (barra, Volver, menús, avisos y
    // la fila que se arrastra).
    shadow:
      mode === 'light'
        ? {
            floating: {
              shadowColor: '#4A4637',
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.18,
              shadowRadius: 24,
              elevation: 8,
            },
          }
        : {
            floating: {
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: 0.45,
              shadowRadius: 24,
              elevation: 12,
            },
          },
  };
}

// Paleta FIJA del póster de logros (AchievementPoster). El póster se exporta a
// stories/redes y se pinta SIEMPRE sobre lienzo oscuro, así que estos tonos no
// se invierten con el tema; llevan nombre de token para que el invariante "solo
// theme.ts/glassTokens.ts tienen hex" se sostenga.
export const posterColors = {
  bgTop: '#13161C',
  bgBottom: '#0B0D11',
  panelBorder: '#2A2F3A',
  track: '#262B36',
  goldLight: '#FFE063',
};

export type Theme = ReturnType<typeof buildTheme>;

// Singleton VIVO del tema. Se MUTA en su sitio en setThemeMode (Object.assign)
// para que el JSX (theme.colors.x) y las fábricas de estilos lean la paleta
// nueva en el siguiente render, sin recrear el módulo.
let themePreference: ThemePreference = getStoredThemePreference();
export const theme: Theme = buildTheme(resolveThemeMode(themePreference));

/** Lo elegido en Configuración: un modo fijo o 'auto' (el del móvil). */
export const getThemePreference = (): ThemePreference => themePreference;

// Cambia el tema en caliente: muta el singleton, persiste y avisa a los
// suscriptores (glassTokens recalcula sus tokens; los componentes se
// re-renderizan). También avisa si solo cambia la preferencia (de oscuro a
// automático, siendo ya de noche): Configuración la tiene que repintar.
export function setThemePreference(preference: ThemePreference): void {
  const mode = resolveThemeMode(preference);
  if (preference === themePreference && mode === theme.mode) return;
  if (preference !== themePreference) {
    themePreference = preference;
    setStoredThemePreference(preference);
  }
  if (mode !== theme.mode) Object.assign(theme, buildTheme(mode));
  notifyThemeChange();
}

// Elegir un modo a mano deja de seguir al móvil.
export function setThemeMode(mode: ThemeMode): void {
  setThemePreference(mode);
}

/** El móvil ha cambiado de tema: en automático, la app también. */
export function followSystemTheme(): void {
  if (themePreference === 'auto') setThemePreference('auto');
}

// Color de fondo de un modo concreto SIN cambiar el tema activo. Lo usa la
// animación de revelado del cambio de tema para pintar el círculo con la piel
// de destino antes de aplicarla.
export function getModeBackgroundColor(mode: ThemeMode): string {
  return buildTheme(mode).colors.background;
}

// Suscribe el componente a los cambios de tema (re-render en cada cambio).
export function useThemeVersion(): number {
  return useSyncExternalStore(subscribeTheme, getThemeVersion, getThemeVersion);
}

export function getDisplayDayName(name?: string | null) {
  // Acepta el prefijo en español ("Día 1 - ") y en inglés ("Day 1 - "): los
  // días se guardan con el idioma activo al crearlos.
  return name ? name.replace(/^(d[ií]a|day)\s+\d+\s*[-–—]\s*/i, '') : '';
}
