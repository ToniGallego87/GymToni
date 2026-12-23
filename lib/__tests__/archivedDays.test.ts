import {
  ARCHIVED_DAY_NUMBER_BASE,
  archiveDay,
  duplicateRoutine,
  restoreArchivedDay,
} from '../routines';
import { appDataToRows, rowsToAppData } from '../db/mappers';
import { findDayInRoutines, findRoutineOfDay } from '../utils';
import { groupLogsIntoWeekBlocks } from '../weeks';
import { WorkoutAppData, WorkoutLog, WorkoutRoutine } from '../../types';

const day = (id: string, dayNumber: number) => ({
  id,
  dayNumber,
  name: `Día ${dayNumber} - ${id}`,
  emoji: '💪',
  exercises: [{ id: `${id}-e`, name: `Ejercicio ${id}`, order: 1 }],
});

const routine = (): WorkoutRoutine => ({
  id: 'r1',
  name: 'Rutina',
  isActive: true,
  createdAt: 1,
  days: [day('a', 1), day('b', 2), day('c', 3)],
});

const log = (id: string, dayId: string, date: string): WorkoutLog => ({
  id,
  routineId: 'r1',
  dayId,
  date,
  exercises: [],
  createdAt: new Date(`${date}T10:00:00`).getTime(),
  updatedAt: 0,
});

describe('archiveDay / restoreArchivedDay', () => {
  it('saca el día del plan con un número que no choca con ninguno', () => {
    const next = archiveDay(routine(), 'b');
    expect(next.days.map((d) => d.id)).toEqual(['a', 'c']);
    expect(next.archivedDays?.map((d) => d.id)).toEqual(['b']);
    expect(next.archivedDays?.[0].dayNumber).toBe(ARCHIVED_DAY_NUMBER_BASE + 1);
    const again = archiveDay(next, 'c');
    expect(again.archivedDays?.map((d) => d.dayNumber)).toEqual([
      ARCHIVED_DAY_NUMBER_BASE + 1,
      ARCHIVED_DAY_NUMBER_BASE + 2,
    ]);
  });

  it('devolverlo lo pone al final del plan con su mismo id', () => {
    const restored = restoreArchivedDay(archiveDay(routine(), 'b'), 'b');
    expect(restored.days.map((d) => d.id)).toEqual(['a', 'c', 'b']);
    expect(restored.days[2].dayNumber).toBe(3);
    expect(restored.archivedDays).toBeUndefined();
  });

  it('el historial sigue encontrando el día y su rutina', () => {
    const routines = [archiveDay(routine(), 'b')];
    expect(findDayInRoutines(routines, 'b')?.id).toBe('b');
    expect(findRoutineOfDay(routines, 'b')?.id).toBe('r1');
  });

  it('la copia de una rutina no se lleva los archivados', () => {
    expect(
      duplicateRoutine(archiveDay(routine(), 'b'), []).archivedDays
    ).toBeUndefined();
  });

  it('las semanas pasadas no se parten al renumerar el plan', () => {
    // Semana con a, b y c; después b sale del plan y c pasa a ser el día 2.
    const archived = archiveDay(routine(), 'b');
    const renumbered: WorkoutRoutine = {
      ...archived,
      days: archived.days.map((d, i) => ({ ...d, dayNumber: i + 1 })),
    };
    const logs = [
      log('l1', 'a', '2026-12-01'),
      log('l2', 'b', '2026-12-02'),
      log('l3', 'c', '2026-12-03'),
    ];
    const blocks = groupLogsIntoWeekBlocks(
      logs,
      (l) => findDayInRoutines([renumbered], l.dayId)?.dayNumber
    );
    expect(Object.keys(blocks)).toEqual(['1']);
  });
});

describe('días archivados en SQLite', () => {
  it('van y vuelven marcados, y los entrenos conservan su día', () => {
    const data: WorkoutAppData = {
      activeRoutineId: 'r1',
      routines: [archiveDay(routine(), 'b')],
      logs: [log('l1', 'b', '2026-12-02')],
    };
    const rows = appDataToRows(data);
    expect(rows.workoutDays.find((d) => d.id === 'b')?.archived).toBe(1);
    expect(rows.workoutDays.find((d) => d.id === 'a')?.archived).toBe(0);
    expect(rows.workoutLogs[0].workout_days_id).toBe('b');

    const back = rowsToAppData(rows);
    expect(back.routines[0].days.map((d) => d.id)).toEqual(['a', 'c']);
    expect(back.routines[0].archivedDays?.map((d) => d.id)).toEqual(['b']);
    expect(back.routines[0].archivedDays?.[0].exercises).toHaveLength(1);
  });

  it('una fila sin la columna (nube sin migrar) es del plan', () => {
    const rows = appDataToRows({
      activeRoutineId: 'r1',
      routines: [routine()],
      logs: [],
    });
    rows.workoutDays.forEach((d) => delete d.archived);
    const back = rowsToAppData(rows);
    expect(back.routines[0].days).toHaveLength(3);
    expect(back.routines[0].archivedDays).toBeUndefined();
  });
});
