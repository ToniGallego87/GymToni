import { LayoutAnimation, Platform, UIManager } from 'react-native';
import {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
} from 'react-native-reanimated';

// LayoutAnimation en Android requiere activarse explícitamente (una sola vez,
// al importar este módulo).
if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/** Animación suave para expandir/colapsar secciones (semanas, gráfico). */
export function animateLayout(): void {
  LayoutAnimation.configureNext(
    LayoutAnimation.create(
      220,
      LayoutAnimation.Types.easeInEaseOut,
      LayoutAnimation.Properties.opacity
    )
  );
}

// Presets de Reanimated (`layout` / `entering` / `exiting`) para recolocar y
// mostrar/ocultar contenido: los mismos en el panel del registro y en el
// pliegue de los días de la ficha de una rutina (propia o pública), para que
// plegar sea el mismo gesto y el mismo movimiento en toda la app.
export const layoutTransition = LinearTransition.duration(220).easing(
  Easing.inOut(Easing.ease)
);
export const fadeIn = FadeIn.duration(180);
export const fadeOut = FadeOut.duration(140);
