// Si la base de datos no se deja leer, la app NO puede tomarla por una
// instalación nueva: guardaría datos vacíos encima. Pasó el 2026-12-28 y dejó
// una BD a cero. `loadAppData` da null solo si no hay nada; si falla, lanza.
(globalThis as { __DEV__?: boolean }).__DEV__ = false;
jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => {}),
    removeItem: jest.fn(async () => {}),
  },
}));
jest.mock('../cloud/sync', () => ({ schedulePush: jest.fn() }));
jest.mock('../restTimerStore', () => ({ seedRestDuration: jest.fn() }));

// expo-sqlite de mentira: tablas en memoria, con fallos por encargo.
type Row = Record<string, unknown>;
const mockSqlite = {
  tables: {} as Record<string, Row[]>,
  failOpen: 0,
  failRead: 0,
  opened: 0,
  writes: [] as string[],
};
jest.mock(
  'expo-sqlite',
  () => {
    const connection = () => ({
      execAsync: async (sql: string) => {
        if (sql.includes('DELETE FROM')) mockSqlite.writes.push(sql);
      },
      runAsync: async (sql: string) => {
        mockSqlite.writes.push(sql);
      },
      closeAsync: async () => {},
      prepareAsync: async (sql: string) => ({
        executeAsync: async () => {
          mockSqlite.writes.push(sql);
        },
        finalizeAsync: async () => {},
      }),
      getFirstAsync: async (sql: string) => {
        if (sql.includes('user_version')) return { user_version: 999 };
        return {
          routines: (mockSqlite.tables.routines ?? []).length,
          logs: (mockSqlite.tables.workout_logs ?? []).length,
        };
      },
      getAllAsync: async (sql: string) => {
        const table = /FROM (\w+)/.exec(sql)![1];
        if (table === 'exercise_notes' && mockSqlite.failRead > 0) {
          mockSqlite.failRead--;
          throw new Error('database is locked');
        }
        return mockSqlite.tables[table] ?? [];
      },
    });
    return {
      openDatabaseAsync: async () => {
        mockSqlite.opened++;
        if (mockSqlite.failOpen > 0) {
          mockSqlite.failOpen--;
          throw new Error('unable to open database file');
        }
        const db = connection();
        return {
          ...db,
          withExclusiveTransactionAsync: (
            task: (txn: unknown) => Promise<void>
          ) => task(db),
        };
      },
    };
  },
  { virtual: true }
);

import { closeDb } from '../db';
import { DataReadError, loadAppData } from '../storage';

const routine = { id: 'r1', name: 'Torso', created_at: 1 };
const initialized = { key: 'initialized', value: '1' };

/** `loadAppData` con las esperas entre intentos ya pasadas. */
async function load() {
  const result = loadAppData().then(
    (data) => ({ data, error: null }),
    (error: unknown) => ({ data: null, error })
  );
  await jest.advanceTimersByTimeAsync(10_000);
  return result;
}

beforeEach(async () => {
  jest.useFakeTimers();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  await closeDb();
  Object.assign(mockSqlite, {
    tables: { settings: [initialized], routines: [routine] },
    failOpen: 0,
    failRead: 0,
    opened: 0,
    writes: [],
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('loadAppData', () => {
  it('sin nada guardado da null: es una instalación nueva', async () => {
    mockSqlite.tables = {};
    expect(await load()).toEqual({ data: null, error: null });
  });

  it('una lectura que falla una vez se reintenta y lee los datos', async () => {
    mockSqlite.failRead = 1;
    const { data } = await load();
    expect(data?.routines.map((r) => r.id)).toEqual(['r1']);
  });

  it('si no se deja leer lanza, y no escribe nada', async () => {
    mockSqlite.failRead = Infinity;
    const { data, error } = await load();
    expect(data).toBeNull();
    expect(error).toBeInstanceOf(DataReadError);
    expect((error as DataReadError).detail).toBe('database is locked');
    expect(mockSqlite.writes).toEqual([]);
  });

  it('una apertura fallida no se queda guardada: se vuelve a abrir', async () => {
    mockSqlite.failOpen = 1;
    const { data } = await load();
    expect(mockSqlite.opened).toBe(2);
    expect(data?.routines).toHaveLength(1);
  });

  it('con datos pero sin la marca de estrenada, los lee', async () => {
    mockSqlite.tables = { routines: [routine] };
    const { data } = await load();
    expect(data?.routines).toHaveLength(1);
  });
});
