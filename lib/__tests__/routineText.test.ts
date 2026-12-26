// Rutina pegada como texto: los formatos con los que la gente la escribe de
// verdad (chats, notas, respuestas de una IA) y el propio de la app.
jest.mock('expo-linking', () => ({ parse: jest.fn() }));

import {
  buildTargetReps,
  EXERCISE_NAME_MAX_LENGTH,
  MAX_IMPORTED_EXERCISES_PER_DAY,
  REPS_MAX_LENGTH,
} from '../exerciseForm';
import {
  buildExercisesFromText,
  parseImportedExercise,
  parseRoutineText,
} from '../routineText';
import { buildRoutineShareText } from '../routineShare';
import { WorkoutRoutine } from '../../types';

/** La línea leída, en el formato de la app: "Press banca [4x8]". */
const read = (line: string): string => {
  const form = parseImportedExercise(line);
  return `${form.name} [${form.sets}x${buildTargetReps(form)}]`;
};
const summary = (text: string) =>
  parseRoutineText(text).map((day) => [
    day.title,
    ...day.exercises.map(
      (ex) => `${ex.name} [${ex.sets}x${buildTargetReps(ex)}]`
    ),
  ]);

describe('parseImportedExercise', () => {
  it('lee el formato con corchetes', () => {
    const form = parseImportedExercise('Press banca [4x6-8]');
    expect(form).toMatchObject({
      name: 'Press banca',
      sets: 4,
      reps: '6-8',
      unit: 'reps',
    });
  });

  it('lee el formato plano', () => {
    expect(parseImportedExercise('Dominadas 4x8')).toMatchObject({
      name: 'Dominadas',
      sets: 4,
      reps: '8',
      unit: 'reps',
    });
  });

  it('detecta los segundos', () => {
    expect(parseImportedExercise('Plancha 3x30s')).toMatchObject({
      name: 'Plancha',
      sets: 3,
      reps: '30',
      unit: 'seg',
    });
  });

  it('acepta solo el nombre, con valores por defecto', () => {
    expect(parseImportedExercise('Remo')).toMatchObject({
      name: 'Remo',
      sets: 3,
      reps: '10-12',
      unit: 'reps',
    });
  });

  it('recorta las series al máximo permitido', () => {
    expect(parseImportedExercise('Curl [99x10]').sets).toBe(12);
  });

  it('recorta un texto pegado larguísimo a los límites del formulario', () => {
    // Una línea entera de un chat: sin recortar, la nube rechazaba el día.
    const long = parseImportedExercise('x'.repeat(500));
    expect(long.name).toHaveLength(EXERCISE_NAME_MAX_LENGTH);

    const bracket = parseImportedExercise(`Remo [3x${'1'.repeat(50)}]`);
    expect(bracket.reps).toHaveLength(REPS_MAX_LENGTH);
  });
});

describe('buildExercisesFromText', () => {
  it('crea una fila por línea no vacía', () => {
    const forms = buildExercisesFromText('Press banca 4x8\n\nRemo 3x10\n');
    expect(forms.map((form) => form.name)).toEqual(['Press banca', 'Remo']);
  });

  it('devuelve una fila vacía si no hay nada que leer', () => {
    expect(buildExercisesFromText('   ')).toHaveLength(1);
    expect(buildExercisesFromText('   ')[0].name).toBe('');
  });

  it('no importa más ejercicios por día de los que admite', () => {
    const text = Array.from({ length: 150 }, (_, i) => `Ej ${i}`).join('\n');
    expect(buildExercisesFromText(text)).toHaveLength(
      MAX_IMPORTED_EXERCISES_PER_DAY
    );
  });
});

describe('formatos reales de una línea', () => {
  it.each([
    ['- Press banca: 4x8', 'Press banca [4x8]'],
    ['• Press banca – 4 x 8-10 reps', 'Press banca [4x8-10]'],
    ['1. Press banca 4×8', 'Press banca [4x8]'],
    ['2) Curl martillo 3 x 12', 'Curl martillo [3x12]'],
    ['* **Sentadilla**: 5x5', 'Sentadilla [5x5]'],
    ['**Sentadilla** - 4 series de 6-8 repeticiones', 'Sentadilla [4x6-8]'],
    ['Remo con barra 4 series x 10 reps', 'Remo con barra [4x10]'],
    ['Hip thrust 3 sets of 10', 'Hip thrust [3x10]'],
    ['Press militar (4x8-10)', 'Press militar [4x8-10]'],
    ['Press militar | 4x8', 'Press militar [4x8]'],
    ['4x8 Press banca', 'Press banca [4x8]'],
    ['4 series de 10 de jalón al pecho', 'jalón al pecho [4x10]'],
    ['Press banca 80 kg 4x8', 'Press banca [4x8]'],
    ['Press banca 4x8 @ 80kg', 'Press banca [4x8]'],
    ['Press banca 4x8 (descanso 90 s)', 'Press banca [4x8]'],
    ['Press banca 4x8 RIR 2, descanso 2 min', 'Press banca [4x8]'],
    [
      'Press inclinado 3x10 con mancuernas',
      'Press inclinado con mancuernas [3x10]',
    ],
    ['Curl 3x10 (barra Z)', 'Curl (barra Z) [3x10]'],
    ['Zancadas 3x12/lado', 'Zancadas [3x12/lado]'],
    ['Zancadas 3x12 por pierna', 'Zancadas [3x12/lado]'],
    ['Press banca 4x12-10-8-6', 'Press banca [4x12-10-8-6]'],
    ['Press banca 3x12/10/8', 'Press banca [3x12-10-8]'],
    ['Press banca 4 x 8 a 10', 'Press banca [4x8-10]'],
    ['Plancha 3x30 s', 'Plancha [3x30s]'],
    ['Plancha 3 x 30-45 segundos', 'Plancha [3x30-45s]'],
    ['Plancha: 3 series de 1 minuto', 'Plancha [3x60s]'],
    ['Dominadas 3 x al fallo', 'Dominadas [3xal fallo]'],
    ['Dominadas 3xAMRAP', 'Dominadas [3xAMRAP]'],
    ['Remo 4 series', 'Remo [4x10-12]'],
    ['Dominadas 10', 'Dominadas [3x10]'],
    ['Bici 10 min', 'Bici [1x600s]'],
    ['| Press banca | 4 | 8-10 | 90 s |', 'Press banca [4x8-10]'],
    ['Press banca\t4\t8-10\t90 s', 'Press banca [4x8-10]'],
    ['Press banca [4x8 reps]', 'Press banca [4x8]'],
    ['Crunch 21s [3x21]', 'Crunch 21s [3x21]'],
  ])('%s', (line, expected) => {
    expect(read(line)).toBe(expected);
  });
});

describe('parseRoutineText', () => {
  it('lee los días con cabecera, con o sin líneas en blanco', () => {
    expect(
      summary(
        'Rutina de volumen\n\nDía 1: Empuje\n- Press banca 4x8\n- Fondos 3x10\nDía 2 - Tirón\n\n- Dominadas 4x8'
      )
    ).toEqual([
      ['Empuje', 'Press banca [4x8]', 'Fondos [3x10]'],
      ['Tirón', 'Dominadas [4x8]'],
    ]);
  });

  it('lee la respuesta de una IA en Markdown', () => {
    expect(
      summary(
        '# Rutina de 3 días\n\n### **Día 1 – Pecho y tríceps**\n\n| Ejercicio | Series | Reps |\n|---|---|---|\n| Press banca | 4 | 8-10 |\n| Fondos | 3 | 12 |\n\n---\n\n### **Día 2 – Espalda**\n1. **Dominadas** – 4x8\n2. **Remo** – 4x10\n\nDescanso: 90 segundos entre series\n\n### Día 3: Descanso'
      )
    ).toEqual([
      ['Pecho y tríceps', 'Press banca [4x8-10]', 'Fondos [3x12]'],
      ['Espalda', 'Dominadas [4x8]', 'Remo [4x10]'],
    ]);
  });

  it('se salta los rótulos de dentro de un día', () => {
    expect(
      summary(
        'Push:\nCalentamiento:\n- Bici 10 min\n**Principal:**\n- Press 4x8'
      )
    ).toEqual([['Push', 'Bici [1x600s]', 'Press [4x8]']]);
  });

  it('acepta los días de la semana y los emojis', () => {
    expect(
      summary(
        '🔥 Lunes - Pierna\nSentadilla 5x5\n💪 Miércoles\nPress banca 5x5'
      )
    ).toEqual([
      ['Lunes - Pierna', 'Sentadilla [5x5]'],
      ['Miércoles', 'Press banca [5x5]'],
    ]);
  });

  it('sin cabeceras, un día por bloque', () => {
    expect(
      summary('Push\nPress banca 4x6-8\n\nPull\nDominadas 4x8\nRemo 4x10-12')
    ).toEqual([
      ['Push', 'Press banca [4x6-8]'],
      ['Pull', 'Dominadas [4x8]', 'Remo [4x10-12]'],
    ]);
  });

  it('un título suelto se queda con el bloque de debajo', () => {
    expect(summary('Push\n\n- Press banca 4x8\n\n- Fondos 3x10')).toEqual([
      ['Push', 'Press banca [4x8]', 'Fondos [3x10]'],
    ]);
  });

  it('una lista sin nombre es un solo día, y no pierde el primer ejercicio', () => {
    expect(summary('1. Press banca\n2. Remo\n\nCurl 3x12')).toEqual([
      ['', 'Press banca [3x10-12]', 'Remo [3x10-12]', 'Curl [3x12]'],
    ]);
  });

  it('conserva el formato con el que la app comparte', () => {
    const days = parseRoutineText(
      'Lunes [#pecho]\nPress banca [4x6-8] {#0025}\n\nPierna y core [#piernas]\nPlancha [3x30s]\nSentadilla [5x5]'
    );
    expect(days.map((day) => [day.title, day.icon])).toEqual([
      ['Lunes', 'pecho'],
      ['Pierna y core', 'piernas'],
    ]);
    expect(days[0].exercises[0]).toMatchObject({
      name: 'Press banca',
      catalogId: '0025',
    });
    expect(days[1].exercises[0]).toMatchObject({ reps: '30', unit: 'seg' });
  });

  it('sin nada que leer, ningún día', () => {
    expect(parseRoutineText('  \n \n')).toEqual([]);
  });

  it('lo que la app comparte vuelve a entrar igual', () => {
    const exercise = (
      name: string,
      targetReps: string,
      catalogId?: string
    ) => ({
      id: name,
      name,
      order: 1,
      targetSets: 4,
      targetReps,
      catalogId,
    });
    const routine: WorkoutRoutine = {
      id: 'r1',
      name: 'Mi rutina',
      isActive: true,
      createdAt: 0,
      days: [
        {
          id: 'a',
          dayNumber: 1,
          name: 'Día 1 - Lunes',
          emoji: 'pecho',
          exercises: [
            exercise('Press banca', '6-8', '0025'),
            exercise('Zancadas', '10-12/lado'),
          ],
        },
        {
          // Sin día en el título: el icono es lo que lo marca como cabecera.
          id: 'b',
          dayNumber: 2,
          name: 'Día 2 - Pierna y core',
          emoji: 'piernas',
          exercises: [exercise('Plancha 3 apoyos', '30s')],
        },
      ],
    };
    const days = parseRoutineText(buildRoutineShareText(routine));
    expect(days.map((day) => [day.title, day.icon])).toEqual([
      ['Lunes', 'pecho'],
      ['Pierna y core', 'piernas'],
    ]);
    expect(
      days.map((day) =>
        day.exercises.map((ex) => ({
          name: ex.name,
          targetSets: ex.sets,
          targetReps: buildTargetReps(ex),
          catalogId: ex.catalogId,
        }))
      )
    ).toEqual(
      routine.days.map((day) =>
        day.exercises.map(({ name, targetSets, targetReps, catalogId }) => ({
          name,
          targetSets,
          targetReps,
          catalogId,
        }))
      )
    );
  });
});
