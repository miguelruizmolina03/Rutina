import { useEffect, useState } from 'react';
import { browserStorage, createLocalRepository } from './data/localRepository';
import { createStore, type Store } from './state/store';
import { StoreContext, useData } from './state/useApp';
import { SyncContext } from './state/useSync';
import { readCloudConfig } from './data/sync/config';
import { createSyncEngine, type SyncEngine } from './data/sync/engine';
import { createLazyRemote } from './data/sync/lazyRemote';
import { AppShell } from './ui/AppShell';
import { AuthGate } from './features/auth/AuthGate';
import { useHashRoute } from './ui/useHashRoute';
import { WorkoutScreen } from './features/workout/WorkoutScreen';
import { HistoryScreen } from './features/history/HistoryScreen';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { ProgressScreen } from './features/progress/ProgressScreen';
import { dayMeta } from './domain/freeDay';

function useThemeAttribute() {
  const { theme } = useData();
  useEffect(() => {
    const el = document.documentElement;
    if (theme === 'auto') el.removeAttribute('data-theme');
    else el.setAttribute('data-theme', theme);
  }, [theme]);
}

function Screens() {
  const [route] = useHashRoute();
  useThemeAttribute();
  const plate = route.tab === 'entreno' && route.dayId ? dayMeta(route.dayId)?.plate : undefined;
  return (
    <AppShell route={route} plate={plate}>
      {route.tab === 'entreno' && <WorkoutScreen route={route} />}
      {route.tab === 'historial' && <HistoryScreen route={route} />}
      {route.tab === 'progreso' && <ProgressScreen />}
      {route.tab === 'ajustes' && <SettingsScreen />}
    </AppShell>
  );
}

function createSync(store: Store): SyncEngine | null {
  const config = readCloudConfig();
  return config ? createSyncEngine(store, createLazyRemote(config), { storage: browserStorage() }) : null;
}

export function App({ store: injected, sync: injectedSync }: { store?: Store; sync?: SyncEngine | null }) {
  const [store] = useState<Store>(() => injected ?? createStore(createLocalRepository(browserStorage())));
  const [sync] = useState<SyncEngine | null>(() => (injectedSync !== undefined ? injectedSync : createSync(store)));
  // Cambios hechos en otra pestaña del mismo navegador.
  useEffect(() => createLocalRepository(browserStorage()).subscribe(() => store.reload()), [store]);
  useEffect(() => sync?.start(), [sync]);
  return (
    <StoreContext.Provider value={store}>
      <SyncContext.Provider value={sync}>
        <AuthGate>
          <Screens />
        </AuthGate>
      </SyncContext.Provider>
    </StoreContext.Provider>
  );
}
