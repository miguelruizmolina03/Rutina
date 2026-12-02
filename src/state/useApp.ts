import { createContext, useContext, useSyncExternalStore } from 'react';
import type { Snapshot, Store } from './store';

export const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('Falta <StoreContext.Provider>');
  return store;
}

/** Instantánea completa del estado; se vuelve a pintar en cada cambio. */
export function useSnapshot(): Snapshot {
  const store = useStore();
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}

export function useData() {
  return useSnapshot().data;
}

export function useActiveProfile() {
  const data = useData();
  return data.profiles.find(p => p.id === data.activeProfileId) ?? data.profiles[0]!;
}
