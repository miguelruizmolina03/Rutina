/* Variante elegida a mano en la ficha, aunque aún no se haya guardado ninguna serie.
   Es una preferencia de este móvil y de hoy: no se sincroniza y al día siguiente manda lo último que se hizo. */
import { useSyncExternalStore } from 'react';

const KEY = 'rutina:variantes';
type Choices = Record<string, { variantId: string; date: string }>;

const read = (): Choices => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Choices; } catch { return {}; }
};

let choices: Choices = typeof localStorage === 'undefined' ? {} : read();
const listeners = new Set<() => void>();
const k = (profileId: string, exerciseId: string) => `${profileId}:${exerciseId}`;

export function chooseVariant(profileId: string, exerciseId: string, variantId: string, date: string) {
  choices = { ...choices, [k(profileId, exerciseId)]: { variantId, date } };
  // Solo se guarda lo de hoy: lo de otros días ya no sirve.
  const today = Object.fromEntries(Object.entries(choices).filter(([, v]) => v.date === date));
  choices = today;
  try { localStorage.setItem(KEY, JSON.stringify(today)); } catch { /* preferencia no esencial */ }
  listeners.forEach(fn => fn());
}

/** Variante elegida hoy para ese ejercicio y persona, o null. */
export function chosenVariant(profileId: string, exerciseId: string, date: string): string | null {
  const c = choices[k(profileId, exerciseId)];
  return c && c.date === date ? c.variantId : null;
}

const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const snapshot = () => choices;

/** Se vuelve a pintar cuando cambia alguna elección. */
export function useVariantChoices() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** Solo para pruebas. */
export function resetVariantChoices() {
  choices = {};
  listeners.forEach(fn => fn());
}
