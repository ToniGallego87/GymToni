import {
  buildTargetReps,
  buildWorkoutExercises,
  createEmptyExercise,
  exerciseFormFromExercise,
  makeExercise,
} from '../exerciseForm';
import { WorkoutExercise } from '../../types';

describe('makeExercise', () => {
  it('solo es por tiempo si la unidad va tras una cifra', () => {
    expect(makeExercise('Curl', '3', '8 reps')).toMatchObject({
      reps: '8',
      unit: 'reps',
    });
    expect(makeExercise('Plancha', '3', '30 segundos')).toMatchObject({
      reps: '30',
      unit: 'seg',
    });
  });
});

describe('buildTargetReps', () => {
  it('añade la unidad en los ejercicios por tiempo', () => {
    const form = { ...createEmptyExercise(), reps: '30', unit: 'seg' as const };
    expect(buildTargetReps(form)).toBe('30s');
  });

  it('deja las repeticiones tal cual', () => {
    const form = {
      ...createEmptyExercise(),
      reps: '6-8',
      unit: 'reps' as const,
    };
    expect(buildTargetReps(form)).toBe('6-8');
  });
});

describe('exerciseFormFromExercise', () => {
  const exercise: WorkoutExercise = {
    id: 'ex-1',
    name: 'Press banca',
    order: 1,
    targetSets: 4,
    targetReps: '6-8',
  };

  it('conserva el id del ejercicio guardado', () => {
    expect(exerciseFormFromExercise(exercise).id).toBe('ex-1');
  });

  it('separa la unidad del texto de reps', () => {
    expect(
      exerciseFormFromExercise({ ...exercise, targetReps: '30s' })
    ).toMatchObject({ reps: '30', unit: 'seg' });
  });

  it('rellena los valores que falten', () => {
    expect(
      exerciseFormFromExercise({
        id: 'ex-2',
        name: 'Remo',
        order: 2,
      })
    ).toMatchObject({ sets: 3, reps: '10', unit: 'reps' });
  });
});

describe('buildWorkoutExercises', () => {
  it('descarta las filas sin nombre y renumera el orden', () => {
    const forms = [
      { ...createEmptyExercise(), name: 'Press banca' },
      { ...createEmptyExercise(), name: '   ' },
      { ...createEmptyExercise(), name: 'Remo' },
    ];

    const exercises = buildWorkoutExercises(forms);
    expect(exercises).toHaveLength(2);
    expect(exercises.map((exercise) => exercise.order)).toEqual([1, 2]);
  });

  it('conserva los ids al reordenar (el historial los referencia)', () => {
    const saved: WorkoutExercise[] = [
      {
        id: 'ex-1',
        name: 'Press banca',
        order: 1,
        targetSets: 4,
        targetReps: '8',
      },
      { id: 'ex-2', name: 'Remo', order: 2, targetSets: 3, targetReps: '10' },
    ];

    // Editar el día dándole la vuelta al orden: cada ejercicio mantiene su id,
    // solo cambia `order`. Antes los ids se repartían por posición y las
    // comparaciones de progreso acababan cruzadas entre ejercicios.
    const forms = saved.map(exerciseFormFromExercise).reverse();
    const exercises = buildWorkoutExercises(forms);

    expect(exercises).toEqual([
      { id: 'ex-2', name: 'Remo', order: 1, targetSets: 3, targetReps: '10' },
      {
        id: 'ex-1',
        name: 'Press banca',
        order: 2,
        targetSets: 4,
        targetReps: '8',
      },
    ]);
  });

  it('sobrevive a un ida y vuelta sin cambios', () => {
    const saved: WorkoutExercise[] = [
      {
        id: 'ex-1',
        name: 'Plancha',
        order: 1,
        targetSets: 3,
        targetReps: '30s',
      },
    ];

    expect(buildWorkoutExercises(saved.map(exerciseFormFromExercise))).toEqual(
      saved
    );
  });
});
