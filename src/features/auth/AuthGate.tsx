import { useState, type ReactNode } from 'react';
import { browserStorage } from '../../data/localRepository';
import { useSyncEngine, useSyncStatus } from '../../state/useSync';
import { ChoiceScreen, LoginScreen, RecoveryScreen, SpaceScreen, Splash } from './AuthScreens';
import { clearRecoveryFromUrl, hasSavedSession, recoveryCode } from './session';

/* Con la nube configurada no se entra en la app sin cuenta y sin espacio.
   Sin red, si ya se había entrado en este móvil, la app abre con lo guardado y sube al volver la red.
   Sin Supabase configurado (desarrollo) la app funciona como siempre, sin login. */
export function AuthGate({ children }: { children: ReactNode }) {
  const engine = useSyncEngine();
  const status = useSyncStatus();
  const [recovery, setRecovery] = useState(recoveryCode);

  if (!engine || !status) return <>{children}</>;

  if (recovery !== null) {
    return <RecoveryScreen engine={engine} code={recovery} onDone={() => { clearRecoveryFromUrl(); setRecovery(null); }} />;
  }

  switch (status.phase) {
    case 'starting':
      return <Splash />;
    case 'signed-out':
      return <LoginScreen engine={engine} status={status} />;
    case 'no-space':
      return <SpaceScreen engine={engine} status={status} />;
    case 'choice':
      return <ChoiceScreen engine={engine} status={status} />;
    default:
      // syncing, synced, offline, error: dentro si hay cuenta (o una sesión guardada sin red para comprobarla).
      if (status.email || hasSavedSession(browserStorage())) return <>{children}</>;
      return <LoginScreen engine={engine} status={status} />;
  }
}
