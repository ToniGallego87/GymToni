// Borrar una rutina con mucho historial: la nube corta cada lectura a 1000
// filas y no acepta cientos de ids en la dirección. Se prueba `syncNow` contra
// una nube de mentira con esos dos topes.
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
    gt: () => api,
    upsert: () => api,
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
    rpc: async () => ({ data: 0, error: null }),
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

const LOGS = 180;
const EXERCISES = 8;
const SETS = 3;

beforeEach(() => {
  storage.clear();
  offline = false;
  jest.clearAllMocks();
  cloud = {
    routines: [{ id: 'r1' }],
    workout_days: [{ id: 'd1', routines_id: 'r1' }],
    exercises: [{ id: 'e1', workout_days_id: 'd1' }],
    workout_logs: [],
    exercise_logs: [],
    log_sets: [],
  };
  for (let l = 0; l < LOGS; l++) {
    cloud.workout_logs.push({ id: `l${l}`, routines_id: 'r1' });
    for (let e = 0; e < EXERCISES; e++) {
      const id = `l${l}e${e}`;
      cloud.exercise_logs.push({ id, workout_logs_id: `l${l}` });
      for (let s = 1; s <= SETS; s++)
        cloud.log_sets.push({ id: `${id}:${s}`, exercise_logs_id: id });
    }
  }
  db.getOutboxBatch.mockResolvedValueOnce([
    {
      id: 'x',
      entity: 'routine',
      entity_id: 'r1',
      op: 'delete',
      payload: null,
      updated_at: 1,
      attempts: 0,
    },
  ]);
  db.getOutboxBatch.mockResolvedValue([]);
});

it('borra la rutina y todo su historial, por lotes y por páginas', async () => {
  const result = await syncNow('u1');

  expect(db.incrementOutboxAttempts).toHaveBeenCalledWith([]);
  expect(db.deleteOutboxEntries).toHaveBeenCalledWith(['x']);
  for (const [table, rows] of Object.entries(cloud)) {
    const alive = rows.filter((r) => !r.deleted).length;
    expect({ table, alive }).toEqual({ table, alive: 0 });
  }
  expect(result.complete).toBe(true);
  expect(await getLastSync('u1')).not.toBeNull();
});

it('sin red no dice que ha sincronizado', async () => {
  offline = true;
  const result = await syncNow('u1');

  expect(result.complete).toBe(false);
  expect(db.deleteOutboxEntries).toHaveBeenCalledWith([]);
  expect(await getLastSync('u1')).toBeNull();
});
