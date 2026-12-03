/* Ejercicios elegidos para el día Libre, por persona y en este móvil (no se sincronizan). */
import { useSyncExternalStore } from 'react';
import { normalizeSelection } from '../domain/freeDay';

export const FREE_DAY_KEY = 'rutina:libre';
type Selections = Record<string, string[]>;

const read = (): Selections => {
  try {
    const raw = JSON.parse(localStorage.getItem(FREE_DAY_KEY) ?? '{}') as unknown;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, normalizeSelection((v as unknown[]).filter((x): x is string => typeof x === 'string'))]));
  } catch {
    return {};
  }
};

let selections: Selections = typeof localStorage === 'undefined' ? {} : read();
const listeners = new Set<() => void>();
const EMPTY: string[] = [];

export function setFreeDayExercises(profileId: string, ids: readonly string[]) {
  selections = { ...selections, [profileId]: normalizeSelection(ids) };
  try { localStorage.setItem(FREE_DAY_KEY, JSON.stringify(selections)); } catch { /* sin espacio: queda en memoria */ }
  listeners.forEach(fn => fn());
}

export const freeDayExercises = (profileId: string): string[] => selections[profileId] ?? EMPTY;

const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

export function useFreeDayExercises(profileId: string): string[] {
  return useSyncExternalStore(subscribe, () => freeDayExercises(profileId), () => freeDayExercises(profileId));
}

/** Solo para pruebas y al cerrar sesión. */
export function resetFreeDay() {
  selections = {};
  listeners.forEach(fn => fn());
}
