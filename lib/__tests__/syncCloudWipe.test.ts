// "Borrar datos" con cuenta encola un borrado de TODO en la nube (entrada
// `wipe`); importar o restaurar una copia lo encola antes de volver a subirlo
// todo. Lo que no perdona es el orden: si el borrado fallara y la cola siguiera,
// su reintento se llevaría lo que se acaba de subir. Se prueba `syncNow` entero
// con cáscaras en lugar de la BD y de Supabase.
jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => '1'),
    setItem: jest.fn(async () => {}),
    multiRemove: jest.fn(async () => {}),
  },
}));
jest.mock('../dataSpace', () => ({
  getSpaceOwner: () => 'u1',
  spaceKey: (key: string) => key,
}));

type Call = { table: string; op: 'update' | 'upsert'; body: unknown };
const calls: Call[] = [];
let failWipe = false;
// Qué responde `wipe_my_data`: por defecto, la nube aún no la tiene.
let wipeRpcError: { code?: string; message: string } | null = null;
// Fila de user_settings y marca del último cambio arriba (0 = nada que bajar).
let settingsRow: Record<string, unknown> | null = null;
let remoteMax = 0;
const noRpc = { code: 'PGRST202', message: 'Could not find the function' };

// Cadena de PostgREST de mentira: cualquier encadenado vale y, al esperarla,
// da filas vacías. `update` y `upsert` se apuntan para ver el orden.
function chain(table: string, op?: Call['op']): unknown {
  const result = () =>
    op === 'update' && failWipe
      ? { data: null, error: { message: 'boom' } }
      : { data: [], error: null };
  const target = () => undefined;
  return new Proxy(target, {
    get(_t, prop) {
      if (prop === 'then') {
        return (resolve: (v: unknown) => void) => resolve(result());
      }
      if (prop === 'maybeSingle') {
        return async () => ({ data: settingsRow, error: null });
      }
      if (prop === 'update' || prop === 'upsert') {
        return (body: unknown) => {
          calls.push({ table, op: prop, body });
          return chain(table, prop);
        };
      }
      return () => chain(table, op);
    },
  });
}
jest.mock('../supabase', () => ({
  supabase: {
    from: (table: string) => chain(table),
    // Sin cambios arriba: el pull no baja nada.
    rpc: async (name: string) =>
      name === 'wipe_my_data'
        ? { data: null, error: wipeRpcError }
        : { data: remoteMax, error: null },
  },
}));

const db = {
  WIPE_CLEAR: 'clear',
  dbLinkedRoutineIds: jest.fn(async () => ['enlazada']),
  getOutboxBatch: jest.fn(),
  loadAppDataFromDb: jest.fn(async () => ({
    routines: [{ id: 'r1', name: 'R', days: [] }],
    logs: [],
  })),
  deleteOutboxEntries: jest.fn(async () => {}),
  incrementOutboxAttempts: jest.fn(async () => {}),
  getPendingOutboxIds: jest.fn(async () => ({
    routines: [],
    days: [],
    logs: [],
  })),
  applyRemoteChanges: jest.fn(async () => {}),
};
jest.mock('../db', () => db);
jest.mock('../db/mappers', () => ({
  routineToRows: () => ({ routine: { id: 'r1' }, days: [], exercises: [] }),
  dayToRows: () => ({ day: {}, exercises: [] }),
  logToRows: () => ({}),
}));

import { syncNow } from '../cloud/sync';

const entry = (id: string, entity: string, op: string) => ({
  id,
  entity,
  entity_id: entity === 'wipe' ? 'all' : 'r1',
  op,
  payload: null,
  updated_at: 1,
  attempts: 0,
});

beforeEach(() => {
  calls.length = 0;
  failWipe = false;
  wipeRpcError = noRpc;
  settingsRow = null;
  remoteMax = 0;
  jest.clearAllMocks();
  db.getOutboxBatch.mockResolvedValue([
    entry('w', 'wipe', 'delete'),
    entry('r', 'routine', 'upsert'),
  ]);
});

describe('borrado de todo en la nube (wipe)', () => {
  it('marca borrado todo lo de la cuenta antes de volver a subir', async () => {
    await syncNow('u1');

    const wiped = calls.filter((c) => c.op === 'update').map((c) => c.table);
    expect(wiped).toEqual(
      expect.arrayContaining([
        'log_sets',
        'exercise_logs',
        'cardio_logs',
        'cardio_entries',
        'workout_logs',
        'exercises',
        'workout_days',
        'exercise_notes',
        'routines',
      ])
    );
    // Lo social y los ajustes no son "datos": no se tocan aquí.
    expect(wiped).not.toContain('profiles');
    expect(wiped).not.toContain('user_settings');
    // La rutina repuesta sube DESPUÉS del borrado.
    const lastWipe = calls.map((c) => c.op).lastIndexOf('update');
    const upsertRoutine = calls.findIndex(
      (c) => c.op === 'upsert' && c.table === 'routines'
    );
    expect(upsertRoutine).toBeGreaterThan(lastWipe);
    // Y con una hora MAYOR: otro dispositivo que hiciera pull entre medias
    // fijaría su cursor en la del borrado y aún bajaría lo repuesto.
    const wipeStamp = (calls[lastWipe].body as { updated_at: number })
      .updated_at;
    const routineStamp = (
      calls[upsertRoutine].body as { updated_at: number }[]
    )[0].updated_at;
    expect(routineStamp).toBeGreaterThan(wipeStamp);
    expect(db.deleteOutboxEntries).toHaveBeenCalledWith(['w', 'r']);
  });

  it('con la función en la nube, borra en una llamada y luego sube', async () => {
    wipeRpcError = null;
    await syncNow('u1');

    expect(calls.some((c) => c.op === 'update')).toBe(false);
    expect(calls.some((c) => c.table === 'routines')).toBe(true);
    expect(db.deleteOutboxEntries).toHaveBeenCalledWith(['w', 'r']);
  });

  it('si la función falla, ni tabla a tabla ni sube lo de detrás', async () => {
    wipeRpcError = { code: 'P0001', message: 'boom' };
    await syncNow('u1');

    expect(calls).toHaveLength(0);
    expect(db.incrementOutboxAttempts).toHaveBeenCalledWith(['w']);
  });

  it('el borrado no se descarta aunque agote los intentos', async () => {
    db.getOutboxBatch.mockResolvedValue([
      { ...entry('w', 'wipe', 'delete'), attempts: 9 },
    ]);
    await syncNow('u1');

    expect(calls.filter((c) => c.op === 'update').length).toBeGreaterThan(0);
  });

  it('si el borrado falla, no sube lo de detrás ni baja nada', async () => {
    failWipe = true;
    const result = await syncNow('u1');

    expect(calls.some((c) => c.op === 'upsert')).toBe(false);
    expect(db.incrementOutboxAttempts).toHaveBeenCalledWith(['w']);
    expect(db.deleteOutboxEntries).toHaveBeenCalledWith([]);
    // Sin pull: bajaría lo que el borrado pendiente aún tiene que quitar.
    expect(db.applyRemoteChanges).not.toHaveBeenCalled();
    expect(result.complete).toBe(false);
  });
});

describe('rutinas enlazadas tras "Borrar datos"', () => {
  it('solo ese borrado deja la marca para los demás móviles', async () => {
    wipeRpcError = null;
    await syncNow('u1');
    expect(calls.some((c) => c.table === 'user_settings')).toBe(false);

    db.getOutboxBatch.mockResolvedValue([
      { ...entry('w', 'wipe', 'delete'), payload: 'clear' },
    ]);
    await syncNow('u1');
    const mark = calls.find((c) => c.table === 'user_settings');
    expect(mark?.body).toEqual([
      {
        user_id: 'u1',
        wiped_at: expect.any(Number),
        updated_at: expect.any(Number),
      },
    ]);
  });

  it('al bajar la marca de otro móvil, se quitan; una vieja no', async () => {
    db.getOutboxBatch.mockResolvedValue([]);
    remoteMax = 500;
    // El cursor guardado es 1: la marca de 500 es nueva.
    settingsRow = { user_id: 'u1', wiped_at: 500, updated_at: 500 };
    await syncNow('u1');
    const [changes] = db.applyRemoteChanges.mock.calls[0] as unknown as [
      { routines: { deletes: { id: string }[] } },
    ];
    expect(changes.routines.deletes).toEqual([{ id: 'enlazada' }]);

    settingsRow = { user_id: 'u1', wiped_at: 1, updated_at: 1 };
    db.applyRemoteChanges.mockClear();
    await syncNow('u1');
    expect(db.applyRemoteChanges).not.toHaveBeenCalled();
  });
});
