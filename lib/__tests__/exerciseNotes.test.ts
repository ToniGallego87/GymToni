import {
  buildExerciseNoteIndex,
  exerciseNoteText,
  formatNoteDate,
  mergeLegacyNotes,
  nextExerciseNote,
  sanitizeExerciseNotes,
} from '../exerciseNotes';
import { buildExerciseKeyResolver } from '../exerciseIdentity';
import { ExerciseNote, WorkoutLog, WorkoutRoutine } from '../../types';

const routines: WorkoutRoutine[] = [
  {
    id: 'r1',
    name: 'Rutina',
    isActive: true,
    createdAt: 1,
    days: [
      {
        id: 'd1',
        dayNumber: 1,
        name: 'Pecho',
        emoji: '',
        exercises: [
          { id: 'e1', name: 'Press banca', order: 1, catalogId: 'bench' },
          { id: 'e2', name: 'Aperturas', order: 2 },
        ],
      },
      {
        id: 'd2',
        dayNumber: 2,
        name: 'Torso',
        emoji: '',
        // El mismo ejercicio en otro día de la rutina: comparte la nota.
        exercises: [{ id: 'e3', name: 'Banca', order: 1, catalogId: 'bench' }],
      },
    ],
  },
];

const log = (
  id: string,
  date: string,
  exercises: { name: string; catalogId?: string; notes?: string }[],
  routineId = 'r1'
): WorkoutLog => ({
  id,
  routineId,
  dayId: 'd1',
  date,
  createdAt: 0,
  updatedAt: 0,
  exercises: exercises.map((e, i) => ({
    id: `${id}-${i}`,
    exerciseId: `x${i}`,
    exerciseName: e.name,
    catalogId: e.catalogId,
    order: i,
    rawInput: '',
    parsedSets: [],
    notes: e.notes,
    timestamp: 0,
  })),
});

describe('notas viejas (por semana) juntadas en una', () => {
  it('fecha día/mes', () => {
    expect(formatNoteDate('2026-02-07')).toBe('07/02');
  });

  it('por fecha, con la fecha delante y separadas por coma', () => {
    expect(
      mergeLegacyNotes([
        { date: '2026-02-07', text: 'nota de ejemplo 2' },
        { date: '2026-02-01', text: 'Nota de ejemplo' },
      ])
    ).toBe('01/02 Nota de ejemplo, 07/02 nota de ejemplo 2');
  });

  it('una sola nota (aunque se repita cada semana) va sin fecha', () => {
    expect(mergeLegacyNotes([{ date: '2026-02-01', text: ' En polea ' }])).toBe(
      'En polea'
    );
    expect(
      mergeLegacyNotes([
        { date: '2026-02-01', text: 'Kg por brazo' },
        { date: '2026-02-08', text: 'kg por brazo' },
        { date: '2026-02-15', text: '' },
      ])
    ).toBe('Kg por brazo');
  });

  it('sin repetir la misma nota de una semana a otra ni dejar vacías', () => {
    expect(
      mergeLegacyNotes([
        { date: '2026-02-01', text: 'Kg por brazo' },
        { date: '2026-02-08', text: ' kg por brazo ' },
        { date: '2026-02-15', text: '   ' },
        { date: '2026-02-22', text: 'Subir' },
      ])
    ).toBe('01/02 Kg por brazo, 22/02 Subir');
  });
});

describe('nota de un ejercicio en una rutina', () => {
  const logs = [
    log('l1', '2026-02-01', [
      { name: 'Press banca', catalogId: 'bench', notes: 'Agarre cerrado' },
      { name: 'Aperturas', notes: 'En polea' },
    ]),
    // Apunte anterior a guardar el catalogId: se une por el nombre.
    log('l2', '2026-02-07', [{ name: 'Press banca', notes: 'Subir a 80' }]),
    // Otra rutina: no se mezcla.
    log('l3', '2026-02-03', [{ name: 'Aperturas', notes: 'Ajena' }], 'r2'),
  ];
  const resolve = buildExerciseKeyResolver(routines, logs);
  const bench = resolve({ name: 'Banca', catalogId: 'bench' });
  const flyes = resolve({ name: 'Aperturas' });

  it('sin nota propia: las viejas de esa rutina, juntas', () => {
    const index = buildExerciseNoteIndex(logs, [], resolve);
    expect(exerciseNoteText(index, 'r1', bench)).toBe(
      '01/02 Agarre cerrado, 07/02 Subir a 80'
    );
    expect(exerciseNoteText(index, 'r1', flyes)).toBe('En polea');
    expect(exerciseNoteText(index, 'r2', flyes)).toBe('Ajena');
  });

  it('la propia manda, y vacía también (borrada)', () => {
    const notes: ExerciseNote[] = [
      {
        id: 'n1',
        routineId: 'r1',
        exerciseKey: bench,
        text: 'Nueva',
        updatedAt: 5,
      },
      {
        id: 'n2',
        routineId: 'r1',
        exerciseKey: flyes,
        text: '',
        updatedAt: 5,
      },
    ];
    const index = buildExerciseNoteIndex(logs, notes, resolve);
    expect(exerciseNoteText(index, 'r1', bench)).toBe('Nueva');
    expect(exerciseNoteText(index, 'r1', flyes)).toBe('');
  });

  it('dos notas del mismo ejercicio (dos móviles): gana la más reciente', () => {
    const notes: ExerciseNote[] = [
      { id: 'a', routineId: 'r1', exerciseKey: bench, text: 'A', updatedAt: 9 },
      { id: 'b', routineId: 'r1', exerciseKey: bench, text: 'B', updatedAt: 3 },
    ];
    const index = buildExerciseNoteIndex([], notes, resolve);
    expect(exerciseNoteText(index, 'r1', bench)).toBe('A');
  });

  it('una nota guardada por nombre vale cuando el nombre pasa al catálogo', () => {
    const notes: ExerciseNote[] = [
      {
        id: 'n',
        routineId: 'r1',
        exerciseKey: 'name:press banca',
        text: 'Por nombre',
        updatedAt: 1,
      },
    ];
    const index = buildExerciseNoteIndex([], notes, resolve);
    expect(exerciseNoteText(index, 'r1', bench)).toBe('Por nombre');
  });

  it('al escribir reutiliza la nota que ya había (aunque sea de otro día)', () => {
    const notes: ExerciseNote[] = [
      {
        id: 'n1',
        routineId: 'r1',
        exerciseKey: 'name:press banca',
        text: 'Vieja',
        updatedAt: 1,
      },
    ];
    const next = nextExerciseNote(
      notes,
      'r1',
      { name: 'Banca', catalogId: 'bench' },
      'Otra',
      resolve,
      10,
      () => 'nueva-id'
    );
    expect(next).toEqual({
      id: 'n1',
      routineId: 'r1',
      exerciseKey: bench,
      text: 'Otra',
      updatedAt: 10,
    });
    const fresh = nextExerciseNote(
      notes,
      'r1',
      { name: 'Aperturas' },
      'x',
      resolve,
      10,
      () => 'nueva-id'
    );
    expect(fresh.id).toBe('nueva-id');
  });

  it('una copia con notas mal formadas se queda con las buenas', () => {
    expect(
      sanitizeExerciseNotes([
        { id: 'n', routineId: 'r', exerciseKey: 'k', text: 't', updatedAt: 1 },
        { id: 'x' },
        null,
      ])
    ).toHaveLength(1);
    expect(sanitizeExerciseNotes(undefined)).toEqual([]);
  });
});
