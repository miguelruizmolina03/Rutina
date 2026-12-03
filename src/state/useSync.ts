import { createContext, useContext, useSyncExternalStore } from 'react';
import type { SyncEngine, SyncStatus } from '../data/sync/engine';

/** null cuando el build no trae Supabase configurado: la app funciona solo en este navegador. */
export const SyncContext = createContext<SyncEngine | null>(null);

export const useSyncEngine = () => useContext(SyncContext);

const noop = () => () => {};
const none = () => null;

export function useSyncStatus(): SyncStatus | null {
  const engine = useSyncEngine();
  return useSyncExternalStore(engine ? engine.subscribe : noop, engine ? engine.getStatus : none, engine ? engine.getStatus : none);
}

/** Cuenta que ha entrado (su persona es la única editable). null sin nube: todo es editable. */
export function useMe(): string | null {
  const status = useSyncStatus();
  return status?.userId ?? null;
}

/** ¿Puede este móvil cambiar lo de esa persona? Sin nube, sí; con nube, solo lo de la propia cuenta. */
export function useCanEdit(profileId: string): boolean {
  const me = useMe();
  const engine = useSyncEngine();
  return !engine || me === profileId;
}
