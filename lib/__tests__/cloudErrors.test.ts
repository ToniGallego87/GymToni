jest.mock('../i18n', () => ({ t: (key: string) => key }));

import { cloudErrorMessage, isNetworkError } from '../cloud/errors';

describe('cloudErrorMessage', () => {
  it('traduce los fallos de red, aunque lleven prefijo', () => {
    const e = new Error('popular_routines: TypeError: Network request failed');
    expect(isNetworkError(e)).toBe(true);
    expect(cloudErrorMessage(e)).toBe(
      'Sin conexión. Compruébala e inténtalo de nuevo.'
    );
  });

  it('un statement timeout no es "sin conexión" (pero el sync lo reintenta)', () => {
    const e = new Error('canceling statement due to statement timeout');
    expect(isNetworkError(e)).toBe(true);
    expect(cloudErrorMessage(e)).toBe(e.message);
  });

  it('deja tal cual los demás errores', () => {
    expect(isNetworkError(new Error('permission denied'))).toBe(false);
    expect(cloudErrorMessage(new Error('permission denied'))).toBe(
      'permission denied'
    );
  });
});
