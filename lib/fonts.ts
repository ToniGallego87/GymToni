import type { TextStyle } from 'react-native';

/**
 * Letra de la app: Figtree (OFL, `assets/fonts/`), un archivo por peso. La
 * carga `app/App.tsx`; `components/AppText.tsx` traduce cada `fontWeight` a su
 * familia. El póster de hitos conserva Anton: es una imagen para compartir, con
 * su propia composición medida.
 */
export const FONT_FAMILY = {
  regular: 'Figtree-Regular',
  medium: 'Figtree-Medium',
  semibold: 'Figtree-SemiBold',
  bold: 'Figtree-Bold',
  extrabold: 'Figtree-ExtraBold',
} as const;

export function fontForWeight(weight: TextStyle['fontWeight']): string {
  switch (String(weight ?? '400')) {
    case '500':
      return FONT_FAMILY.medium;
    case '600':
      return FONT_FAMILY.semibold;
    case '700':
    case 'bold':
      return FONT_FAMILY.bold;
    case '800':
    case '900':
      return FONT_FAMILY.extrabold;
    default:
      return FONT_FAMILY.regular;
  }
}
