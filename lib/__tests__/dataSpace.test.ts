import {
  LEGACY_DB_FILE,
  beginSpace,
  getOpenSpace,
  getSpaceOwner,
  markSpaceReady,
  markSpaceSynced,
  planAdoption,
  spaceKey,
} from '../dataSpace';

describe('dataSpace', () => {
  it('el fichero de siempre conserva las claves de siempre', () => {
    beginSpace(LEGACY_DB_FILE, 'user-a');
    expect(spaceKey('cardioWeightHistory')).toBe('cardioWeightHistory');
  });

  it('los demás espacios llevan su fichero en la clave', () => {
    beginSpace('gymbro-1234.db', null);
    expect(spaceKey('challengeWins')).toBe('challengeWins@gymbro-1234');
    // Adoptar el fichero (pasar de sin cuenta a una cuenta) no cambia la clave.
    beginSpace('gymbro-1234.db', 'user-a');
    expect(spaceKey('challengeWins')).toBe('challengeWins@gymbro-1234');
  });

  it('el dueño solo cuenta con el espacio ya cargado', () => {
    beginSpace('gymbro-1.db', 'user-a');
    expect(getSpaceOwner()).toBeUndefined();
    markSpaceReady();
    expect(getSpaceOwner()).toBe('user-a');
    beginSpace(LEGACY_DB_FILE, null);
    expect(getSpaceOwner()).toBeUndefined();
    markSpaceReady();
    expect(getSpaceOwner()).toBeNull();
  });

  describe('planAdoption', () => {
    const base = {
      fromOwner: null,
      target: 'user-a',
      localItems: 3,
      targetHasSpace: false,
      cloudHasData: false as boolean | null,
    };

    it('primera vez y nube vacía: pasa sin preguntar', () => {
      expect(planAdoption(base)).toBe('adopt');
    });

    it('nube con datos o sin saberlo (sin red): pregunta', () => {
      expect(planAdoption({ ...base, cloudHasData: true })).toBe('ask');
      expect(planAdoption({ ...base, cloudHasData: null })).toBe('ask');
    });

    it('la cuenta ya tenía espacio aquí: pregunta siempre', () => {
      expect(
        planAdoption({ ...base, targetHasSpace: true, cloudHasData: null })
      ).toBe('ask');
    });

    it('sin nada sin cuenta, al cerrar sesión o entre cuentas: nada', () => {
      expect(planAdoption({ ...base, localItems: 0 })).toBe('keep');
      expect(planAdoption({ ...base, target: null })).toBe('keep');
      expect(planAdoption({ ...base, fromOwner: 'user-b' })).toBe('keep');
    });
  });

  it('un espacio estrenado espera a su nube hasta el primer sync', () => {
    beginSpace('gymbro-2.db', 'user-b', true);
    markSpaceReady();
    expect(getOpenSpace().awaitingCloud).toBe(true);
    markSpaceSynced();
    expect(getOpenSpace().awaitingCloud).toBe(false);
    expect(getOpenSpace().ready).toBe(true);
  });
});
