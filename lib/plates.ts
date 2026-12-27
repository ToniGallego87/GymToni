/**
 * Discos por lado de una barra: lo que se carga en cada extremo para llegar a
 * un peso total, con los discos de cualquier gimnasio. La barra es la olímpica
 * salvo que se cambie en ese ejercicio (`getStoredBarWeights`). Lo enseña el
 * panel del registro bajo las casillas de los ejercicios con barra
 * (ExerciseInputField), al día con − / +.
 */

/** Barra olímpica: la de un ejercicio mientras no se diga otra. */
export const BAR_KG = 20;

/** Tope de lo que se admite como barra. */
export const MAX_BAR_KG = 100;

/** Discos de mayor a menor. */
export const PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25];

/** Equipamiento del catálogo (clave inglesa) que se carga con discos. */
const BARBELL_EQUIPMENT = new Set(['barbell', 'olympic barbell']);

export const isBarbellEquipment = (equipment?: string): boolean =>
  !!equipment && BARBELL_EQUIPMENT.has(equipment);

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Discos de UN lado, de mayor a menor, para llegar a `totalKg` con la barra.
 * `[]` es la barra sola. null si no se llega exacto con esos discos (menos que
 * la barra, o un peso que no sale: 21 kg), y entonces no se enseña nada.
 */
export function platesPerSide(
  totalKg: number,
  barKg: number = BAR_KG,
  plates: number[] = PLATES_KG
): number[] | null {
  if (!Number.isFinite(totalKg) || totalKg < barKg) return null;
  let side = round2((totalKg - barKg) / 2);
  const out: number[] = [];
  for (const plate of plates) {
    while (side >= plate - 1e-9) {
      out.push(plate);
      side = round2(side - plate);
    }
  }
  return side < 1e-9 ? out : null;
}

/** Discos agrupados: [20, 20, 2.5] → [{ kg: 20, count: 2 }, { kg: 2.5, count: 1 }]. */
export function groupPlates(plates: number[]): { kg: number; count: number }[] {
  const groups: { kg: number; count: number }[] = [];
  for (const kg of plates) {
    const last = groups[groups.length - 1];
    if (last && last.kg === kg) last.count += 1;
    else groups.push({ kg, count: 1 });
  }
  return groups;
}
