// Estilos de texto compartidos. Nacen para que el nombre de día y el título de
// semana —que Inicio, Cardio y el selector de día pintaban IDÉNTICOS por copia—
// tengan una sola fuente y no puedan divergir.
//
// Son FÁBRICAS (funciones), no objetos de módulo, a propósito: el tema se aplica
// en caliente y cada `makeStyles()` de pantalla se recalcula al cambiarlo
// (subscribeTheme). Llamar a estas fábricas DENTRO de cada `makeStyles()` hace
// que releen el `theme` vivo en cada recálculo, como cualquier estilo local.
import type { TextStyle } from 'react-native';
import { theme } from './theme';

// Nombre de un día de rutina. Compartido por la tarjeta de día de Inicio
// (historial), la tarjeta diaria de Cardio y el selector de día. Color por
// defecto = texto principal; quien lo use puede sobreescribirlo inline.
export const dayNameText = (): TextStyle => ({
  fontSize: 17,
  fontWeight: '700',
  letterSpacing: -0.2,
  color: theme.colors.text,
  lineHeight: 23,
});

// Título de una tarjeta de semana ("Semana N" en Inicio, rango de fechas en
// Cardio).
export const weekTitleText = (): TextStyle => ({
  fontSize: 19,
  fontWeight: '700',
  letterSpacing: -0.3,
  color: theme.colors.text,
  lineHeight: 25,
});

// Título de la barra superior. Lo pinta `GlassTopBar`; el registro y el Detalle
// lo pasan ellos (FitText: el nombre del día baja la letra hasta caber) y tiene
// que ser el mismo.
export const topBarTitleText = (): TextStyle => ({
  fontSize: 23,
  fontWeight: '700',
  letterSpacing: -0.4,
  color: theme.colors.text,
  lineHeight: 28,
});
