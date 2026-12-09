const hasStoredSession = jest.fn();
const realFetch = jest.fn();

jest.mock('../cloud/storedSession', () => ({
  hasStoredSession: () => hasStoredSession(),
}));
jest.mock('../supabaseConfig', () => ({
  SUPABASE_URL: 'https://x.supabase.co',
  SUPABASE_ANON_KEY: 'anon',
}));

import {
  accountSafeFetch,
  REQUEST_TIMEOUT_MS,
  STORAGE_TIMEOUT_MS,
} from '../supabase';

beforeEach(() => {
  hasStoredSession.mockReset();
  realFetch.mockReset().mockResolvedValue('ok');
  (global as unknown as { fetch: typeof realFetch }).fetch = realFetch;
});

const rest = 'https://x.supabase.co/rest/v1/log_sets';

describe('accountSafeFetch', () => {
  it('corta como sin red lo que saldría como anónimo con una cuenta en el móvil', async () => {
    hasStoredSession.mockResolvedValue(true);
    await expect(
      accountSafeFetch(rest, { headers: { Authorization: 'Bearer anon' } })
    ).rejects.toThrow('Network request failed');
    await expect(accountSafeFetch(rest, {})).rejects.toThrow(
      'Network request failed'
    );
    expect(realFetch).not.toHaveBeenCalled();
  });

  it('deja pasar lo anónimo sin cuenta en el móvil', async () => {
    hasStoredSession.mockResolvedValue(false);
    await accountSafeFetch(rest, {
      headers: { Authorization: 'Bearer anon' },
    });
    expect(realFetch).toHaveBeenCalledTimes(1);
  });

  it('deja pasar lo que va con el token de la cuenta, y Auth siempre', async () => {
    hasStoredSession.mockResolvedValue(true);
    await accountSafeFetch(rest, {
      headers: { Authorization: 'Bearer token-de-verdad' },
    });
    await accountSafeFetch('https://x.supabase.co/auth/v1/token', {
      headers: { Authorization: 'Bearer anon' },
    });
    expect(realFetch).toHaveBeenCalledTimes(2);
  });
});

describe('tope de cada petición', () => {
  // Un fetch que no responde hasta que lo abortan, como el de RN colgado. Con
  // la señal ya abortada rechaza al momento, como el de verdad.
  const hangingFetch = (_input: unknown, init?: RequestInit) =>
    new Promise((_resolve, reject) => {
      const abort = () => {
        const err = new Error('Aborted');
        err.name = 'AbortError';
        reject(err);
      };
      if (init?.signal?.aborted) abort();
      else init?.signal?.addEventListener('abort', abort);
    });

  beforeEach(() => {
    jest.useFakeTimers();
    hasStoredSession.mockResolvedValue(false);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('una petición colgada falla como sin red al llegar al tope', async () => {
    realFetch.mockImplementation(hangingFetch);
    const pending = accountSafeFetch(rest, {});
    const result = expect(pending).rejects.toThrow('Network request failed');
    await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    await result;
  });

  it('no corta antes del tope, y Storage tiene uno más largo', async () => {
    let settled = false;
    realFetch.mockImplementation(hangingFetch);
    const pending = accountSafeFetch(
      'https://x.supabase.co/storage/v1/object/avatars/a.jpg',
      {}
    ).catch((e: Error) => {
      settled = true;
      return e;
    });
    await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    expect(settled).toBe(false);
    await jest.advanceTimersByTimeAsync(
      STORAGE_TIMEOUT_MS - REQUEST_TIMEOUT_MS
    );
    expect(((await pending) as Error).message).toBe('Network request failed');
  });

  it('si quien llama aborta, la petición se corta con su error y no como sin red', async () => {
    realFetch.mockImplementation(hangingFetch);
    const caller = new AbortController();
    const pending = accountSafeFetch(rest, { signal: caller.signal });
    caller.abort();
    await expect(pending).rejects.toThrow('Aborted');
  });

  it('una respuesta a tiempo pasa tal cual', async () => {
    realFetch.mockResolvedValue('ok');
    await expect(accountSafeFetch(rest, {})).resolves.toBe('ok');
  });
});
