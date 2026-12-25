// Los retos ganados viajan con la cuenta (`user_settings.challenge_wins`): el
// sync junta los de la nube con los de aquí y sube la unión si falta alguno.
jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => '1'),
    setItem: jest.fn(async () => {}),
  },
}));
jest.mock('../dataSpace', () => ({
  getSpaceOwner: () => 'u1',
  spaceKey: (key: string) => key,
}));

let remote: { challenge_wins: string[] } | null = null;
let selectError: { message: string } | null = null;
const upserts: unknown[] = [];
jest.mock('../supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: remote, error: selectError }),
        }),
      }),
      upsert: async (body: unknown) => {
        upserts.push(body);
        return { error: null };
      },
    }),
    rpc: async () => ({ data: 0, error: null }),
  },
}));
jest.mock('../db', () => ({
  getOutboxBatch: jest.fn(async () => []),
  deleteOutboxEntries: jest.fn(async () => {}),
}));
jest.mock('../db/mappers', () => ({}));

import { syncNow } from '../cloud/sync';
import { getChallengeWins, mergeChallengeWins } from '../level';

beforeEach(() => {
  upserts.length = 0;
  selectError = null;
});

describe('retos ganados en la nube', () => {
  it('baja los de otro móvil y sube los que faltan', async () => {
    mergeChallengeWins(['a@1']);
    remote = { challenge_wins: ['b@1'] };
    await syncNow('u1');

    expect(getChallengeWins()).toEqual(['a@1', 'b@1']);
    expect(upserts).toEqual([
      { user_id: 'u1', challenge_wins: ['a@1', 'b@1'] },
    ]);
  });

  it('si ya cuadran, no escribe', async () => {
    remote = { challenge_wins: ['b@1', 'a@1'] };
    await syncNow('u1');

    expect(upserts).toEqual([]);
  });

  it('sin la columna en la nube, el sync sigue y no se pierde nada', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    selectError = { message: 'column does not exist' };
    const result = await syncNow('u1');

    expect(result.complete).toBe(true);
    expect(getChallengeWins()).toEqual(['a@1', 'b@1']);
    expect(upserts).toEqual([]);
    warn.mockRestore();
  });
});
