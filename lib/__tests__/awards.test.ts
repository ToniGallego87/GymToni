import { Award, summarizeAwards } from '../awards';

const badge = (name: string, xp = 20): Award => ({
  kind: 'badge',
  name,
  icon: 'trophy',
  description: '',
  xp,
});

describe('summarizeAwards', () => {
  it('junta retos y logros en orden, suma los puntos y se queda con el nivel más alto', () => {
    const challenge: Award = {
      kind: 'challenge',
      name: 'Semana completa',
      icon: 'calendar',
      description: '',
      xp: 10,
    };
    const summary = summarizeAwards([
      challenge,
      { kind: 'level', level: 3 },
      badge('10 entrenos'),
      { kind: 'level', level: 7 },
      badge('50 entrenos'),
    ]);

    expect(summary.items.map((item) => item.name)).toEqual([
      'Semana completa',
      '10 entrenos',
      '50 entrenos',
    ]);
    expect(summary.xp).toBe(50);
    expect(summary.level).toBe(7);
  });

  it('sin subida de nivel, el nivel queda en null', () => {
    expect(summarizeAwards([badge('A')]).level).toBeNull();
  });
});
