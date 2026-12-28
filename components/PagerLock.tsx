import React from 'react';
import { Platform, View, ViewProps } from 'react-native';

/**
 * Envuelve un scroll horizontal que vive en una pestaña: con el dedo dentro, el
 * pager de pestañas no se mueve (modules/pager-lock). Solo Android; en iOS el
 * scroll de dentro ya gana, y sin el módulo queda una vista normal.
 */
let Native: React.ComponentType<ViewProps> | null = null;
try {
  if (Platform.OS === 'android') {
    // Carga perezosa: requireNativeViewManager lanza si el binario no lo trae.
    Native = require('expo-modules-core').requireNativeViewManager('PagerLock');
  }
} catch {
  Native = null;
}

export function PagerLock(props: ViewProps) {
  return Native ? <Native {...props} /> : <View {...props} />;
}
