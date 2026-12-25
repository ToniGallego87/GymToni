import type { ErrorEvent } from '@sentry/react-native';
import { scrubEvent, scrubText } from '../crashReports';

const UUID = '3f2b8c1e-9a4d-4e5f-8b6a-1c2d3e4f5a6b';

describe('scrubText', () => {
  it('quita emails, ids, tokens y los filtros de la dirección', () => {
    expect(scrubText('Key (email)=(ana.b+gym@mail.co.uk) exists')).toBe(
      'Key (email)=([email]) exists'
    );
    expect(scrubText(`No existe ${UUID}`)).toBe('No existe [id]');
    expect(scrubText('Bearer eyJhbGci.eyJzdWIi.s1g-n_a')).toBe(
      'Bearer [token]'
    );
    expect(
      scrubText(`GET https://x.supabase.co/rest/v1/logs?user_id=eq.${UUID} 500`)
    ).toBe('GET https://x.supabase.co/rest/v1/logs 500');
  });

  it('no toca un mensaje normal', () => {
    const message = "Cannot read property 'sets' of undefined (60x8)";
    expect(scrubText(message)).toBe(message);
  });
});

describe('scrubEvent', () => {
  it('deja el error y el móvil, y quita lo demás', () => {
    const event = {
      type: undefined,
      release: 'com.tonigallego.gymbro@0.9.1+38',
      message: 'hola ana@mail.com',
      user: { id: 'instalacion', email: 'ana@mail.com', ip_address: '1.2.3.4' },
      extra: { __serialized__: { body_weight: 80 } },
      request: { url: 'https://x.supabase.co' },
      breadcrumbs: [{ message: 'press' }],
      contexts: { device: { model: 'Redmi' } },
      exception: {
        values: [
          { type: 'Error', value: `fila ${UUID}`, stacktrace: { frames: [] } },
          { type: 'TypeError' },
        ],
      },
    } as ErrorEvent;

    expect(scrubEvent(event)).toEqual({
      type: undefined,
      release: 'com.tonigallego.gymbro@0.9.1+38',
      message: 'hola [email]',
      user: { id: 'instalacion' },
      contexts: { device: { model: 'Redmi' } },
      exception: {
        values: [
          { type: 'Error', value: 'fila [id]', stacktrace: { frames: [] } },
          { type: 'TypeError' },
        ],
      },
    });
  });

  it('sin usuario ni excepción no inventa campos', () => {
    expect(scrubEvent({ type: undefined })).toEqual({ type: undefined });
  });
});
