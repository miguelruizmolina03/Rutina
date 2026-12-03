/* Sugerencia de progresión (doble progresión): con el mismo peso se suben repeticiones hasta el máximo
   del objetivo en todas las series efectivas; entonces se sube el peso y se vuelve al mínimo de repeticiones. */
import type { Exercise, SetLog } from './types';

export type Suggestion =
  /** Hizo el máximo de repeticiones en todas: toca subir peso. */
  | { kind: 'up'; from: number; kg: number; reps: number }
  /** Va bien pero aún no llega al máximo: mismo peso, más repeticiones. */
  | { kind: 'reps'; kg: number; reps: number }
  /** No llegó al mínimo: mejor quedarse en ese peso. */
  | { kind: 'hold'; kg: number; reps: number };

/** Cuánto subir: 1 kg con pesos pequeños (mancuernas ligeras), 2,5 kg el resto. */
export const stepFor = (kg: number) => (kg < 10 ? 1 : 2.5);

export function suggestProgression(ex: Exercise, last: SetLog[]): Suggestion | null {
  const working = last.filter((x): x is SetLog & { kg: number; reps: number } => x.type === 'working' && x.kg !== null && x.reps !== null);
  if (working.length === 0) return null;
  const top = Math.max(...working.map(x => x.kg));
  const atTop = working.filter(x => x.kg === top);
  const { repsMin, repsMax, sets } = ex.target;
  if (top > 0 && working.length >= sets && working.every(x => x.kg === top && x.reps >= repsMax)) {
    return { kind: 'up', from: top, kg: top + stepFor(top), reps: repsMin };
  }
  if (atTop.some(x => x.reps < repsMin)) return { kind: 'hold', kg: top, reps: repsMin };
  const lowest = Math.min(...atTop.map(x => x.reps));
  return { kind: 'reps', kg: top, reps: Math.min(repsMax, lowest + 1) };
}
