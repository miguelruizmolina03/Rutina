import type { SyncEngine, SyncStatus } from '../../data/sync/engine';
import { useSyncEngine, useSyncStatus } from '../../state/useSync';
import { Icon, type IconName } from '../../ui/Icon';
import { toast } from '../../ui/toast';
import { JoinForm } from '../auth/JoinForm';
import { SignOutButton } from '../auth/SignOutButton';
import { useNow } from '../../ui/useNow';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function ago(iso: string, now: Date): string {
  const min = Math.round((now.getTime() - Date.parse(iso)) / 60_000);
  if (min < 1) return 'ahora mismo';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${plural(Math.round(h / 24), 'día', 'días')}`;
}

function StatusLine({ status }: { status: SyncStatus }) {
  const now = useNow();
  let icon: IconName = 'cloud-check';
  let text: string;
  switch (status.phase) {
    case 'syncing':
    case 'starting':
      icon = 'arrows-clockwise';
      text = 'Sincronizando…';
      break;
    case 'offline':
      icon = 'cloud-slash';
      text = status.pending
        ? `Sin conexión. ${plural(status.pending, 'cambio se subirá', 'cambios se subirán')} al volver la red.`
        : 'Sin conexión. Lo que apuntes se subirá al volver la red.';
      break;
    case 'error':
      icon = 'warning';
      text = `No se pudo sincronizar: ${status.message ?? 'error desconocido'}`;
      break;
    default:
      if (status.pending) {
        icon = 'cloud-arrow-up';
        text = `${plural(status.pending, 'cambio pendiente', 'cambios pendientes')} de subir.`;
      } else {
        text = status.lastSyncAt ? `Sincronizado ${ago(status.lastSyncAt, now)}.` : 'Sincronizado.';
      }
  }
  return (
    <p className={`cloud-status cloud-${status.phase}`} role="status">
      <Icon name={icon} />
      <span>{text}</span>
    </p>
  );
}

function Linked({ engine, status }: { engine: SyncEngine; status: SyncStatus }) {
  async function copy() {
    if (!status.joinCode) return;
    try {
      await navigator.clipboard.writeText(status.joinCode);
      toast('Código copiado');
    } catch {
      toast('No se pudo copiar: apúntalo a mano');
    }
  }
  return (
    <>
      <StatusLine status={status} />
      <p className="set-note">Has entrado como <strong className="cloud-email">{status.email}</strong>. Los entrenos se guardan en este móvil y en la nube.</p>
      {status.joinCode && (
        <div className="cloud-code">
          <span className="field-label">Código para que la otra persona se una</span>
          <div className="cloud-join-row">
            <code className="cloud-code-value">{status.joinCode}</code>
            <button type="button" className="btn" onClick={copy}><Icon name="copy" />Copiar</button>
          </div>
        </div>
      )}
      <div className="set-actions-row">
        <button type="button" className="btn" onClick={() => void engine.syncNow()} disabled={status.phase === 'syncing'}>
          <Icon name="arrows-clockwise" />Sincronizar ahora
        </button>
      </div>
      <SignOutButton engine={engine} status={status} className="btn btn-ghost cloud-signout" />
      <p className="set-note">Al cerrar sesión se borran los entrenos guardados en este móvil; lo subido sigue en la nube y vuelve al entrar.</p>
      <details className="cloud-more">
        <summary>¿La otra persona ya tiene un espacio? Únete al suyo</summary>
        <p className="set-note">Dejarás este espacio y pasarás a ver los entrenos del otro. Lo que hay en este móvil se puede juntar con el suyo.</p>
        <JoinForm engine={engine} status={status} compact />
      </details>
    </>
  );
}

export function CloudSection() {
  const engine = useSyncEngine();
  const status = useSyncStatus();
  if (!engine || !status) return null;

  // Entrar, crear o unirse al espacio y juntar datos se hacen antes de entrar en la app (AuthGate).
  if (status.phase === 'starting' || status.phase === 'signed-out' || status.phase === 'no-space' || status.phase === 'choice') return null;

  return (
    <section className="set-section" aria-labelledby="sec-cloud">
      <h2 id="sec-cloud" className="section-title">Cuenta y sincronización</h2>
      <Linked engine={engine} status={status} />
      {status.message && status.phase !== 'error' && <p className="set-error" role="alert"><Icon name="warning" />{status.message}</p>}
    </section>
  );
}
