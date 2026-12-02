import { useState } from 'react';
import type { SyncEngine, SyncStatus } from '../../data/sync/engine';
import { useStore } from '../../state/useApp';
import { Icon } from '../../ui/Icon';
import { browserStorage } from '../../data/localRepository';
import { wipeLocalData } from './session';

/* Cerrar sesión borra los entrenos guardados en este móvil (lo subido sigue en la nube y vuelve al entrar).
   Si quedan cambios sin subir, avisa antes para no perderlos. */
export function SignOutButton({ engine, status, className = 'btn btn-ghost' }: { engine: SyncEngine; status: SyncStatus; className?: string }) {
  const store = useStore();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setBusy(true);
    await engine.signOut();
    wipeLocalData(store, browserStorage());
    setBusy(false);
    setConfirming(false);
  }

  async function syncThenSignOut() {
    setBusy(true);
    setFailed(false);
    await engine.syncNow();
    setBusy(false);
    if (engine.getStatus().pending === 0) await signOut();
    else setFailed(true);
  }

  if (confirming && status.pending > 0) {
    return (
      <div className="signout-confirm" role="alert">
        <p>
          <Icon name="warning" />
          <span>Hay {status.pending === 1 ? '1 cambio' : `${status.pending} cambios`} sin subir a la nube. Si cierras sesión ahora, se perderán: al cerrar se borra lo guardado en este móvil.</span>
        </p>
        {failed && <p className="set-note">No se ha podido subir (¿sin conexión?). Inténtalo con red o cierra sin subir.</p>}
        <div className="set-actions-row">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void syncThenSignOut()}>Subir y cerrar sesión</button>
          <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void signOut()}>Cerrar sin subir</button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setConfirming(false)}>Cancelar</button>
        </div>
      </div>
    );
  }
  return (
    <button type="button" className={className} disabled={busy} onClick={() => (status.pending > 0 ? setConfirming(true) : void signOut())}>
      <Icon name="sign-out" />Cerrar sesión
    </button>
  );
}
