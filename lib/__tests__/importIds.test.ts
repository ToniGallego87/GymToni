import { importedId, winsWithOwnIds, withOwnIds } from '../importIds';
import type { WorkoutAppData } from '../../types';

const none = {
  routines: new Set<string>(),
  logs: new Set<string>(),
  notes: new Set<string>(),
};

const data = (): WorkoutAppData => ({
  routines: [
    {
      id: 'r1',
      name: 'Propia',
      isActive: true,
      createdAt: 1,
      days: [
        {
          id: 'd1',
          dayNumber: 1,
          name: 'Día 1',
          emoji: 'arm-flex',
          exercises: [{ id: 'e1', name: 'Press', order: 1 }],
        },
      ],
      archivedDays: [
        {
          id: 'd0',
          dayNumber: 2,
          name: 'Viejo',
          emoji: 'arm-flex',
          exercises: [{ id: 'e0', name: 'Remo', order: 1 }],
        },
      ],
    },
    {
      id: 'link',
      name: 'Enlazada',
      isActive: false,
      createdAt: 1,
      linkedOwnerId: 'autor',
      days: [
        { id: 'ld', dayNumber: 1, name: 'Día 1', emoji: 'x', exercises: [] },
      ],
    },
  ],
  activeRoutineId: 'r1',
  selectedRoutineId: 'r1',
  logs: [
    {
      id: 'l1',
      routineId: 'r1',
      dayId: 'd0',
      date: '2026-12-01',
      createdAt: 1,
      updatedAt: 1,
      exercises: [
        {
          id: 'x1',
          exerciseId: 'e0',
          exerciseName: 'Remo',
          order: 1,
          rawInput: '60x8',
          parsedSets: [{ weight: 60, reps: 8 }],
          timestamp: 1,
        },
      ],
    },
    {
      id: 'l2',
      routineId: 'link',
      dayId: '__cardio_only__',
      date: '2026-12-02',
      createdAt: 2,
      updatedAt: 2,
      cardioOnly: true,
      exercises: [],
      cardio: { id: 'c1', type: 'cardio', entries: [] },
    },
  ],
  exerciseNotes: [
    { id: 'n1', routineId: 'r1', exerciseKey: 'remo', text: 'a', updatedAt: 1 },
  ],
});

describe('importedId', () => {
  it('tiene forma de UUID, es estable y cambia con la cuenta y el id', () => {
    const id = importedId('u1', 'r1');
    expect(id).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
    expect(importedId('u1', 'r1')).toBe(id);
    const many = new Set<string>();
    for (let i = 0; i < 20000; i += 1) many.add(importedId('u1', `x${i}`));
    many.add(importedId('u2', 'x1'));
    expect(many.size).toBe(20001);
  });
});

describe('withOwnIds', () => {
  it('copia de otra cuenta: ids nuevos y las referencias siguen cuadrando', () => {
    const out = withOwnIds(data(), 'u1', none);
    const [routine] = out.routines;
    const [log, cardio] = out.logs;
    const before = JSON.stringify(out);
    for (const old of [
      'r1',
      'd1',
      'd0',
      'e1',
      'e0',
      'l1',
      'l2',
      'x1',
      'c1',
      'n1',
    ])
      expect(before).not.toContain(`"${old}"`);
    expect(out.activeRoutineId).toBe(routine.id);
    expect(out.selectedRoutineId).toBe(routine.id);
    expect(log.routineId).toBe(routine.id);
    expect(log.dayId).toBe(routine.archivedDays![0].id);
    expect(log.exercises[0].exerciseId).toBe(
      routine.archivedDays![0].exercises[0].id
    );
    expect(out.exerciseNotes![0].routineId).toBe(routine.id);
    expect(cardio.dayId).toBe('__cardio_only__');
  });

  it('las enlazadas de Comunidad conservan los ids de su autor', () => {
    const out = withOwnIds(data(), 'u1', none);
    expect(out.routines[1]).toEqual(data().routines[1]);
    expect(out.logs[1].routineId).toBe('link');
  });

  it('una copia propia no cambia', () => {
    const owned = {
      routines: new Set(['r1']),
      logs: new Set(['l1', 'l2']),
      notes: new Set(['n1']),
    };
    expect(withOwnIds(data(), 'u1', owned)).toEqual(data());
  });

  it('volver a importar el mismo fichero da los mismos ids', () => {
    expect(withOwnIds(data(), 'u1', none)).toEqual(
      withOwnIds(data(), 'u1', none)
    );
  });

  it('la rutina que otro enlazó de esta cuenta vuelve a ser suya', () => {
    const out = withOwnIds(data(), 'autor', {
      ...none,
      routines: new Set(['link']),
    });
    expect(out.routines[1].id).toBe('link');
    expect(out.routines[1].linkedOwnerId).toBeUndefined();
  });
});

describe('winsWithOwnIds', () => {
  it('los retos siguen a su rutina; los demás no se tocan', () => {
    const before = data();
    const after = withOwnIds(before, 'u', none);
    expect(
      winsWithOwnIds(
        ['full-week@r1:4', 'x@otra:1', 'y@2026-W39'],
        before,
        after
      )
    ).toEqual([
      `full-week@${importedId('u', 'r1')}:4`,
      'x@otra:1',
      'y@2026-W39',
    ]);
  });
});
