// Borrar una rutina, con cuenta. Con entrenos no se puede: si la nube los tiene,
// son de otro móvil y el borrado no procede. Se prueba `syncNow` contra una nube
// de mentira con los dos topes de la de verdad: corta cada lectura a 1000 filas
// y no acepta cientos de ids en la dirección.
jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
const storage = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => storage.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      storage.set(key, value);
    }),
    multiRemove: jest.fn(async () => {}),
  },
}));
jest.mock('../dataSpace', () => ({
  getSpaceOwner: () => 'u1',
  spaceKey: (key: string) => key,
}));

const MAX_ROWS = 1000;
const MAX_IDS_IN_URL = 150;
type Row = Record<string, unknown> & { id: string; deleted?: boolean };
let cloud: Record<string, Row[]> = {};
let offline = false;
let cursors: number[] = [];
let upserts: { table: string; body: unknown }[] = [];

// PostgREST de mentira: `eq`, `in` y `range` filtran de verdad.
function query(table: string) {
  let filters: ((row: Row) => boolean)[] = [];
  let range: [number, number] = [0, MAX_ROWS - 1];
  let patch: Record<string, unknown> | null = null;
  let error: { message: string } | null = offline
    ? { message: 'Network request failed' }
    : null;
  const run = () => {
    if (error) return { data: null, error };
    const rows = (cloud[table] ?? []).filter((r) => filters.every((f) => f(r)));
    if (patch) {
      rows.forEach((r) => Object.assign(r, patch));
      return { data: null, error: null };
    }
    const [from, to] = range;
    return {
      data: rows.slice(from, Math.min(to + 1, from + MAX_ROWS)),
      error: null,
    };
  };
  const api = {
    select: () => api,
    order: () => api,
    gt: (_col: string, value: number) => {
      cursors.push(value);
      return api;
    },
    upsert: (body: unknown) => {
      upserts.push({ table, body });
      return api;
    },
    update: (body: Record<string, unknown>) => {
      patch = body;
      return api;
    },
    eq: (col: string, value: unknown) => {
      if (col !== 'user_id')
        filters = [...filters, (r) => (r[col] ?? false) === value];
      return api;
    },
    in: (col: string, ids: string[]) => {
      if (ids.length > MAX_IDS_IN_URL)
        error = { message: '414 Request-URI Too Large' };
      const set = new Set(ids);
      filters = [...filters, (r) => set.has(String(r[col]))];
      return api;
    },
    range: (from: number, to: number) => {
      range = [from, to];
      return api;
    },
    maybeSingle: async () => ({ data: null, error }),
    then: (resolve: (v: unknown) => void) => resolve(run()),
  };
  return api;
}
jest.mock('../supabase', () => ({
  supabase: {
    from: (table: string) => query(table),
    // Siempre hay algo que bajar.
    rpc: async () => ({ data: 9999, error: null }),
  },
}));

const db = {
  WIPE_CLEAR: 'clear',
  getOutboxBatch: jest.fn(),
  loadAppDataFromDb: jest.fn(async () => ({ routines: [], logs: [] })),
  deleteOutboxEntries: jest.fn(async () => {}),
  incrementOutboxAttempts: jest.fn(async () => {}),
  getPendingOutboxIds: jest.fn(async () => ({
    routines: [],
    days: [],
    logs: [],
  })),
  applyRemoteChanges: jest.fn(async () => {}),
  dbLinkedRoutineIds: jest.fn(async () => []),
};
jest.mock('../db', () => db);
jest.mock('../db/mappers', () => ({}));

import { getLastSync, syncNow } from '../cloud/sync';

const CURSOR = 'gymbro_sync_cursor_u1';
const DAYS = 130;
const EXERCISES = 9;

const aliveIn = (table: string) =>
  cloud[table].filter((r) => !r.deleted).length;

beforeEach(() => {
  storage.clear();
  storage.set(CURSOR, '5000');
  offline = false;
  cursors = [];
  upserts = [];
  jest.clearAllMocks();
  cloud = {
    routines: [{ id: 'r1' }],
    workout_days: [],
    exercises: [],
    workout_logs: [],
    exercise_logs: [],
    log_sets: [],
  };
  // Un plan que pasa de los dos topes (días por lote y ejercicios por página).
  for (let d = 0; d < DAYS; d++) {
    cloud.workout_days.push({ id: `d${d}`, routines_id: 'r1' });
    for (let e = 0; e < EXERCISES; e++)
      cloud.exercises.push({ id: `d${d}e${e}`, workout_days_id: `d${d}` });
  }
  const entry = { op: 'delete', payload: null, updated_at: 1, attempts: 0 };
  db.getOutboxBatch.mockResolvedValueOnce([
    { ...entry, id: 'x', entity: 'routine', entity_id: 'r1' },
    {
      ...entry,
      id: 'y',
      entity: 'settings',
      entity_id: 'app',
      op: 'upsert',
      payload: '{"active":"r2","selected":"r2"}',
    },
  ]);
  db.getOutboxBatch.mockResolvedValue([]);
});

const pushedSettings = () => upserts.some((u) => u.table === 'user_settings');

it('sin entrenos la borra con todo su plan, por lotes y por páginas', async () => {
  const result = await syncNow('u1');

  expect(db.incrementOutboxAttempts).toHaveBeenCalledWith([]);
  expect(db.deleteOutboxEntries).toHaveBeenCalledWith(['x', 'y']);
  for (const table of ['routines', 'workout_days', 'exercises'])
    expect({ table, alive: aliveIn(table) }).toEqual({ table, alive: 0 });
  expect(pushedSettings()).toBe(true);
  expect(new Set(cursors)).toEqual(new Set([5000]));
  expect(result.complete).toBe(true);
  expect(await getLastSync('u1')).not.toBeNull();
});

it('entrenada en otro móvil no se borra: se baja todo y vuelve', async () => {
  cloud.workout_logs = [{ id: 'l1', routines_id: 'r1', workout_days_id: 'd1' }];
  cloud.exercise_logs = [{ id: 'l1e1', workout_logs_id: 'l1' }];
  cloud.log_sets = [{ id: 'l1e1:1', exercise_logs_id: 'l1e1' }];
  const result = await syncNow('u1');

  for (const [table, rows] of Object.entries(cloud))
    expect({ table, alive: aliveIn(table) }).toEqual({
      table,
      alive: rows.length,
    });
  // Fuera de la cola (no se reintenta) y sin pisar la rutina activa del otro.
  expect(db.deleteOutboxEntries).toHaveBeenCalledWith(['x', 'y']);
  expect(db.incrementOutboxAttempts).toHaveBeenCalledWith([]);
  expect(pushedSettings()).toBe(false);
  expect(new Set(cursors)).toEqual(new Set([0]));
  expect(result.complete).toBe(true);
});

it('el cardio suelto y los entrenos ya borrados no la salvan', async () => {
  cloud.workout_logs = [
    { id: 'c1', routines_id: 'r1', cardio_only: 1 },
    { id: 'l1', routines_id: 'r1', deleted: true },
  ];
  await syncNow('u1');

  expect(aliveIn('routines')).toBe(0);
  expect(aliveIn('workout_logs')).toBe(1);
});

it('sin red no dice que ha sincronizado', async () => {
  offline = true;
  const result = await syncNow('u1');

  expect(result.complete).toBe(false);
  expect(db.deleteOutboxEntries).toHaveBeenCalledWith([]);
  expect(await getLastSync('u1')).toBeNull();
});
