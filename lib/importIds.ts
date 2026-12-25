import { WorkoutAppData, WorkoutDay, WorkoutRoutine } from '../types';
import { allRoutineDays } from './utils';

// Ids al importar un fichero con cuenta. En la nube un id es de una sola cuenta
// (clave primaria + RLS): una copia exportada desde OTRA cuenta trae ids
// ocupados, la nube los rechaza y el sync acababa descartando esas filas (en el
// móvil se veían, en la nube no estaban). Lo que no es ya de esta cuenta entra
// con ids propios; lo que sí lo es (restaurar una copia tuya) conserva los
// suyos, y con ellos los retos ganados, los "me gusta" y quien la enlazó.
// Vale igual para lo importado SIN cuenta que luego pasa a una (lib/spaces.ts).
//
// Módulo PURO (sin React, BD ni red): se prueba en jest.

/** Ids que ya son de la cuenta en la nube, borrados incluidos. */
export interface OwnedIds {
  routines: Set<string>;
  logs: Set<string>;
  notes: Set<string>;
}

/** Hash de 32 bits con semilla (murmur3 sobre unidades UTF-16). */
function hash32(text: string, seed: number): number {
  let h = seed;
  for (let i = 0; i < text.length; i += 1) {
    let k = Math.imul(text.charCodeAt(i), 0xcc9e2d51);
    k = (k << 15) | (k >>> 17);
    h ^= Math.imul(k, 0x1b873593);
    h = (h << 13) | (h >>> 19);
    h = (Math.imul(h, 5) + 0xe6546b64) | 0;
  }
  h ^= text.length;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Id nuevo (forma de UUID) para `id` en la cuenta `userId`. DETERMINISTA:
 * importar otra vez el mismo fichero da los mismos ids, así que no se vuelven a
 * premiar los retos ni cambia de identidad lo ya importado.
 */
export function importedId(userId: string, id: string): string {
  const hex = [1, 2, 3, 4]
    .map((seed) => hash32(`${userId}\n${id}`, seed).toString(16))
    .map((part) => part.padStart(8, '0'))
    .join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `8${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
    hex.slice(20),
  ].join('-');
}

/**
 * Los datos de un fichero con ids nuevos en todo lo que no es de la cuenta. Las
 * rutinas enlazadas de Comunidad no se tocan (sus ids son de su autor y no se
 * suben), salvo que su autor sea esta misma cuenta: entonces pasan a ser suyas.
 */
export function withOwnIds(
  data: WorkoutAppData,
  userId: string,
  owned: OwnedIds
): WorkoutAppData {
  const newId = (id: string) => importedId(userId, id);
  // Viejo → nuevo, para lo que apunta a rutinas, días y ejercicios.
  const moved = new Map<string, string>();
  const follow = (id: string) => moved.get(id) ?? id;

  const moveDay = (day: WorkoutDay): WorkoutDay => ({
    ...day,
    id: follow(day.id),
    exercises: day.exercises.map((e) => ({ ...e, id: follow(e.id) })),
  });

  const routines = data.routines.map((source): WorkoutRoutine => {
    let routine = source;
    if (routine.linkedOwnerId === userId) {
      const { linkedOwnerId: _self, ...mine } = routine;
      routine = mine;
    }
    if (routine.linkedOwnerId || owned.routines.has(routine.id)) return routine;
    moved.set(routine.id, newId(routine.id));
    for (const day of allRoutineDays(routine)) {
      moved.set(day.id, newId(day.id));
      for (const e of day.exercises) moved.set(e.id, newId(e.id));
    }
    return {
      ...routine,
      id: follow(routine.id),
      days: routine.days.map(moveDay),
      ...(routine.archivedDays
        ? { archivedDays: routine.archivedDays.map(moveDay) }
        : {}),
    };
  });

  const logs = data.logs.map((log) => {
    const foreign = !owned.logs.has(log.id);
    return {
      ...log,
      id: foreign ? newId(log.id) : log.id,
      routineId: follow(log.routineId),
      dayId: follow(log.dayId),
      exercises: log.exercises.map((e) => ({
        ...e,
        id: foreign ? newId(e.id) : e.id,
        exerciseId: follow(e.exerciseId),
      })),
      ...(log.cardio
        ? {
            cardio: {
              ...log.cardio,
              id:
                foreign && log.cardio.id ? newId(log.cardio.id) : log.cardio.id,
            },
          }
        : {}),
    };
  });

  return {
    ...data,
    routines,
    logs,
    activeRoutineId: data.activeRoutineId && follow(data.activeRoutineId),
    selectedRoutineId: data.selectedRoutineId && follow(data.selectedRoutineId),
    exerciseNotes: data.exerciseNotes?.map((note) => ({
      ...note,
      id: owned.notes.has(note.id) ? note.id : newId(note.id),
      routineId: follow(note.routineId),
    })),
  };
}

/**
 * Los retos ganados (`reto@rutina:bloque`, lib/challenges.ts) siguiendo a sus
 * rutinas de `before` a `after` (la salida de `withOwnIds`): con el id viejo se
 * volverían a ganar con el nuevo, y contarían dos veces para el nivel.
 */
export function winsWithOwnIds(
  wins: string[],
  before: WorkoutAppData,
  after: WorkoutAppData
): string[] {
  const moved = new Map(
    before.routines.map((routine, i) => [routine.id, after.routines[i].id])
  );
  return wins.map((win) => {
    const match = /^([^@]+)@(.+):([^:]+)$/.exec(win);
    const id = match && moved.get(match[2]);
    return id ? `${match[1]}@${id}:${match[3]}` : win;
  });
}
