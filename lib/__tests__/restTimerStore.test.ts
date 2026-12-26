let onAppState: (next: string) => void = () => undefined;

jest.mock('react-native', () => ({
  // web: sin notificaciones, que aquí no se prueban.
  Platform: { OS: 'web' },
  AppState: {
    addEventListener: (_: string, listener: (next: string) => void) => {
      onAppState = listener;
      return { remove: () => undefined };
    },
  },
}));
jest.mock('../haptics', () => ({
  haptics: { restDone: jest.fn() },
  REST_TIMER_VIBRATION: [],
}));
jest.mock('../pipTimer', () => ({ setPipAutoEnter: jest.fn() }));
jest.mock('../restAlert', () => ({
  showRestCountdown: jest.fn(),
  hideRestCountdown: jest.fn(),
}));

import { hideRestCountdown, showRestCountdown } from '../restAlert';
import {
  extendRestTimer,
  getRestTimer,
  onRestEndedFrozen,
  startRestTimer,
  stopRestTimer,
} from '../restTimerStore';

const START = new Date(2026, 11, 26, 18, 0, 0).getTime();
const rest = {
  seconds: 120,
  exerciseId: 'e1',
  exerciseName: 'Press banca',
  dayId: 'd1',
  dayName: 'Día 1',
  routineId: 'r1',
};

describe('onRestEndedFrozen', () => {
  const listener = jest.fn();
  let unsubscribe: () => void;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(START);
    listener.mockClear();
    unsubscribe = onRestEndedFrozen(listener);
  });

  afterEach(() => {
    unsubscribe();
    stopRestTimer();
    jest.useRealTimers();
  });

  it('avisa al volver si el descanso acabó con la app congelada', () => {
    startRestTimer(rest);
    onAppState('background');
    // Congelada: pasa el reloj, no los timers.
    jest.setSystemTime(START + 200_000);
    onAppState('active');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getRestTimer()).toBeNull();
  });

  it('avisa igual si el timer atrasado salta antes que la vuelta, y solo una vez', () => {
    startRestTimer(rest);
    onAppState('background');
    jest.setSystemTime(START + 200_000);
    jest.runOnlyPendingTimers();
    expect(listener).not.toHaveBeenCalled();
    onAppState('active');
    onAppState('background');
    onAppState('active');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('no avisa si acabó a su hora con la app viva (en primer plano o en la ventanita)', () => {
    startRestTimer(rest);
    onAppState('background');
    jest.advanceTimersByTime(121_000);
    onAppState('active');
    expect(listener).not.toHaveBeenCalled();
  });

  it('no avisa si se vuelve antes del final o si se cortó', () => {
    startRestTimer(rest);
    onAppState('background');
    jest.setSystemTime(START + 60_000);
    onAppState('active');
    stopRestTimer();
    jest.setSystemTime(START + 200_000);
    onAppState('active');
    expect(listener).not.toHaveBeenCalled();
  });
});

// Es lo que impide que MIUI congele la app: si se queda sin poner, el aviso
// llega tarde; si se queda sin quitar, sobra en la bandeja.
describe('cuenta atrás en la bandeja', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(START);
    jest.mocked(showRestCountdown).mockClear();
    jest.mocked(hideRestCountdown).mockClear();
  });

  afterEach(() => {
    stopRestTimer();
    jest.useRealTimers();
  });

  it('sale al empezar, se mueve con +30 s y se va al cortarlo', () => {
    startRestTimer(rest);
    expect(showRestCountdown).toHaveBeenLastCalledWith(
      START + 120_000,
      'Press banca'
    );
    extendRestTimer(30);
    expect(showRestCountdown).toHaveBeenLastCalledWith(
      START + 150_000,
      'Press banca'
    );
    expect(hideRestCountdown).not.toHaveBeenCalled();
    stopRestTimer();
    expect(hideRestCountdown).toHaveBeenCalled();
  });

  it('se va sola al llegar a cero', () => {
    startRestTimer(rest);
    jest.advanceTimersByTime(121_000);
    expect(hideRestCountdown).toHaveBeenCalledTimes(1);
  });

  it('sin descanso (0:00) no sale', () => {
    startRestTimer({ ...rest, seconds: 0 });
    expect(showRestCountdown).not.toHaveBeenCalled();
  });
});
