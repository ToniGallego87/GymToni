import { findLoggedExercise, pairLoggedWithPlan } from '../logExercises';
import { exerciseKeyOf } from '../exerciseIdentity';
import { ExerciseLog, WorkoutLog } from '../../types';

const logged = (
  exerciseId: string,
  exerciseName: string,
  order: number,
  rawInput = '60x8'
): ExerciseLog => ({
  id: `${exerciseId}-log`,
  exerciseId,
  exerciseName,
  order,
  rawInput,
  parsedSets: [],
  timestamp: 0,
});

const plan = (id: string, name: string, order: number) => ({
  id,
  name,
  order,
});

describe('pairLoggedWithPlan', () => {
  it('un ejercicio quitado del día sigue saliendo y el nuevo no hereda sus series', () => {
    // Al entrenar: press (a) y remo (b). Después se quita el remo y entra curl (c)
    // en su mismo puesto.
    const rows = pairLoggedWithPlan(
      [logged('a', 'Press banca', 1), logged('b', 'Remo', 2, '50x10')],
      [plan('a', 'Press banca', 1), plan('c', 'Curl', 2)],
      exerciseKeyOf
    );
    expect(rows.map((r) => r.logged.exerciseName)).toEqual([
      'Press banca',
      'Remo',
    ]);
    expect(rows[0].plan?.id).toBe('a');
    expect(rows[1].plan).toBeUndefined();
  });

  it('un ejercicio renombrado en el día se empareja por su id', () => {
    const rows = pairLoggedWithPlan(
      [logged('a', 'Press', 1)],
      [plan('a', 'Press banca', 1)],
      exerciseKeyOf
    );
    expect(rows[0].plan?.name).toBe('Press banca');
  });

  it('sin id que coincida, empareja por identidad del ejercicio', () => {
    const rows = pairLoggedWithPlan(
      [logged('viejo-1', 'Sentadilla', 3)],
      [plan('x', 'Peso muerto', 3), plan('y', 'sentadilla', 1)],
      exerciseKeyOf
    );
    expect(rows[0].plan?.id).toBe('y');
  });

  it('la posición solo vale en registros viejos sin ningún id del día', () => {
    const rows = pairLoggedWithPlan(
      [logged('viejo-1', 'Banca', 1), logged('viejo-2', 'Dominadas', 2)],
      [plan('p', 'Press banca', 1), plan('q', 'Dominadas', 2)],
      exerciseKeyOf
    );
    expect(rows[0].plan?.id).toBe('p');
    expect(rows[1].plan?.id).toBe('q');
  });

  it('deja fuera los ejercicios adicionales y respeta el orden del registro', () => {
    const rows = pairLoggedWithPlan(
      [
        logged('b', 'Remo', 2),
        logged('extra|3|10|z', 'Curl', 3),
        logged('a', 'Press', 1),
      ],
      [plan('a', 'Press', 1), plan('b', 'Remo', 2)],
      exerciseKeyOf
    );
    expect(rows.map((r) => r.logged.exerciseId)).toEqual(['a', 'b']);
  });
});

describe('findLoggedExercise', () => {
  const previous = {
    exercises: [logged('a', 'Press banca', 1), logged('b', 'Remo', 2)],
  } as WorkoutLog;

  it('busca por id y luego por identidad', () => {
    expect(
      findLoggedExercise(previous, 'b', { name: 'Otro' }, exerciseKeyOf)
        ?.exerciseName
    ).toBe('Remo');
    expect(
      findLoggedExercise(previous, 'zz', { name: 'press banca' }, exerciseKeyOf)
        ?.exerciseId
    ).toBe('a');
  });

  it('nunca compara con otro ejercicio por posición', () => {
    expect(
      findLoggedExercise(previous, 'c', { name: 'Curl' }, exerciseKeyOf)
    ).toBeNull();
    expect(
      findLoggedExercise(null, 'a', { name: 'Press' }, exerciseKeyOf)
    ).toBeNull();
  });
});
