/* Ejercicios quitados del entreno de hoy en un día fijo (Lunes, Martes, Miércoles).
   Solo valen para esa fecha: la próxima vez la rutina vuelve completa. Por persona y en este móvil. */
import { useSyncExternalStore } from 'react';

export const DAY_EDITS_KEY = 'rutina:quitados';
type Edits = Record<string, string[]>; // `${perfil}|${fecha}|${día}` → ids quitados

const read = (): Edits => {
  try {
    const raw = JSON.parse(localStorage.getItem(DAY_EDITS_KEY) ?? '{}') as unknown;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter(([, v]) => Array.isArray(v))
      .map(([k, v]) => [k, (v as unknown[]).filter((x): x is string => typeof x === 'string')]));
  } catch {
    return {};
  }
};

let edits: Edits = typeof localStorage === 'undefined' ? {} : read();
const listeners = new Set<() => void>();
const EMPTY: string[] = [];
const key = (profileId: string, date: string, dayId: string) => `${profileId}|${date}|${dayId}`;

/** Guarda lo quitado hoy en ese día. Lo de fechas anteriores se olvida. */
export function setSkipped(profileId: string, date: string, dayId: string, ids: readonly string[]) {
  const kept = Object.fromEntries(Object.entries(edits).filter(([k]) => (k.split('|')[1] ?? '') >= date));
  edits = { ...kept, [key(profileId, date, dayId)]: [...new Set(ids)] };
  if (!ids.length) delete edits[key(profileId, date, dayId)];
  try { localStorage.setItem(DAY_EDITS_KEY, JSON.stringify(edits)); } catch { /* queda en memoria */ }
  listeners.forEach(fn => fn());
}

export const skippedFor = (profileId: string, date: string, dayId: string): string[] => edits[key(profileId, date, dayId)] ?? EMPTY;

const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const snapshot = () => edits;

/** Se vuelve a pintar cuando cambia lo quitado. */
export function useDayEdits() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** Solo para pruebas y al cerrar sesión. */
export function resetDayEdits() {
  edits = {};
  listeners.forEach(fn => fn());
}
