/* Día «Libre»: después de los tres días fijos, una rutina con los ejercicios que elija cada persona
   de entre todos los del catálogo, con sus series y repeticiones de siempre. */
import { DAYS, getDay, getExercise } from './catalog';
import type { DayPlan, Plate } from './types';

export const FREE_DAY_ID = 'libre';
export const isFreeDay = (id: string) => id === FREE_DAY_ID;

/** Todos los ejercicios del catálogo, en el orden de la rutina. */
export const ALL_EXERCISE_IDS = DAYS.flatMap(d => d.exercises.map(e => e.id));

/** Ordena y limpia una selección: sin repetidos, sin ids que ya no existan, en el orden del catálogo. */
export function normalizeSelection(ids: readonly string[]): string[] {
  const set = new Set(ids);
  return ALL_EXERCISE_IDS.filter(id => set.has(id));
}

export function freeDayPlan(exerciseIds: readonly string[]): DayPlan {
  const exercises = normalizeSelection(exerciseIds).map(id => getExercise(id)!);
  return {
    id: FREE_DAY_ID,
    name: 'Libre',
    plate: 'g',
    focus: exercises.length ? `${exercises.length} ${exercises.length === 1 ? 'ejercicio elegido' : 'ejercicios elegidos'}` : 'Elige tus ejercicios',
    weekday: 0,
    exercises,
  };
}

export interface DayMeta { name: string; plate: Plate; disc: string; short: string }

/** Nombre, color y etiqueta corta de un día de la rutina o del día libre. */
export function dayMeta(id: string): DayMeta | undefined {
  if (isFreeDay(id)) return { name: 'Libre', plate: 'g', disc: 'L', short: 'Libre' };
  const day = getDay(id);
  if (!day) return undefined;
  return { name: day.name, plate: day.plate, disc: `D${DAYS.indexOf(day) + 1}`, short: day.name.slice(0, 3) };
}
