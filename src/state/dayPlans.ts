/* Cambios de cada día de la semana, por persona y en este móvil (no se sincronizan):
   - libre: ese día se hace un Libre (si era Lunes, Martes o Miércoles, en lugar de su rutina);
   - libreIds: ejercicios elegidos para ese Libre (empieza vacío);
   - added / removed: ejercicios añadidos o quitados de la rutina de ese día.
   Solo se guardan los de la semana en curso; los de semanas anteriores se olvidan solos. */
import { useSyncExternalStore } from 'react';

export const DAY_PLANS_KEY = 'rutina:dias';

export interface DayEdit {
  libre: boolean;
  libreIds: string[];
  added: string[];
  removed: string[];
}

export const EMPTY_EDIT: DayEdit = Object.freeze({ libre: false, libreIds: [], added: [], removed: [] }) as DayEdit;
type Store = Record<string, DayEdit>; // `${perfil}|${fecha}`

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

const read = (): Store => {
  try {
    const raw = JSON.parse(localStorage.getItem(DAY_PLANS_KEY) ?? '{}') as unknown;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw as Record<string, unknown>).map(([k, v]) => {
      const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
      return [k, { libre: o.libre === true, libreIds: strings(o.libreIds), added: strings(o.added), removed: strings(o.removed) }];
    }));
  } catch {
    return {};
  }
};

let store: Store = typeof localStorage === 'undefined' ? {} : read();
const listeners = new Set<() => void>();
const key = (profileId: string, date: string) => `${profileId}|${date}`;

export const getDayEdit = (profileId: string, date: string): DayEdit => store[key(profileId, date)] ?? EMPTY_EDIT;

/** Cambia el día `date`. `keepFrom` (lunes de la semana en curso): lo anterior se borra. */
export function updateDayEdit(profileId: string, date: string, patch: Partial<DayEdit>, keepFrom: string) {
  const kept = Object.fromEntries(Object.entries(store).filter(([k]) => (k.split('|')[1] ?? '') >= keepFrom));
  const next = { ...getDayEdit(profileId, date), ...patch };
  store = { ...kept, [key(profileId, date)]: next };
  try { localStorage.setItem(DAY_PLANS_KEY, JSON.stringify(store)); } catch { /* queda en memoria */ }
  listeners.forEach(fn => fn());
}

const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const snapshot = () => store;

/** Se vuelve a pintar cuando cambia algún día. */
export function useDayPlans() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** Solo para pruebas y al cerrar sesión. */
export function resetDayPlans() {
  store = {};
  listeners.forEach(fn => fn());
}
