import { useId, useState, type FormEvent } from 'react';
import type { SyncEngine, SyncStatus } from '../../data/sync/engine';
import { useSyncEngine, useSyncStatus } from '../../state/useSync';
import { Icon, type IconName } from '../../ui/Icon';
import { toast } from '../../ui/toast';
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

function SignInForm({ engine, status }: { engine: SyncEngine; status: SyncStatus }) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void engine.signIn(email, password).then(() => {
      if (engine.getStatus().phase !== 'signed-out') setPassword('');
    });
  };
  return (
    <form className="cloud-form" onSubmit={submit}>
      <p className="set-note">Entra con tu cuenta para guardar los entrenos en la nube y verlos en los dos móviles. Las cuentas las crea quien administra el proyecto.</p>
      <label className="field-label" htmlFor={`${id}-email`}>Email</label>
      <input id={`${id}-email`} className="text-input" type="email" autoComplete="username" inputMode="email" required
        value={email} onChange={e => setEmail(e.target.value)} />
      <label className="field-label" htmlFor={`${id}-pass`}>Contraseña</label>
      <input id={`${id}-pass`} className="text-input" type="password" autoComplete="current-password" required
        value={password} onChange={e => setPassword(e.target.value)} />
      <div className="set-actions-row">
        <button type="submit" className="btn btn-primary" disabled={status.busy}>{status.busy ? 'Entrando…' : 'Entrar'}</button>
      </div>
    </form>
  );
}

function JoinForm({ engine, status, compact = false }: { engine: SyncEngine; status: SyncStatus; compact?: boolean }) {
  const id = useId();
  const [code, setCode] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void engine.joinSpace(code);
  };
  return (
    <form className="cloud-join" onSubmit={submit}>
      <label className="field-label" htmlFor={`${id}-code`}>{compact ? 'Código de la otra persona' : 'Unirme con el código de la otra persona'}</label>
      <div className="cloud-join-row">
        <input id={`${id}-code`} className="text-input cloud-code-input" type="text" autoComplete="off" autoCapitalize="characters"
          spellCheck={false} maxLength={32} required value={code} onChange={e => setCode(e.target.value)} />
        <button type="submit" className="btn" disabled={status.busy || code.trim().length < 4}>Unirme</button>
      </div>
    </form>
  );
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
        <button type="button" className="btn btn-ghost" onClick={() => void engine.signOut()}><Icon name="sign-out" />Cerrar sesión</button>
      </div>
      <details className="cloud-more">
        <summary>¿La otra persona ya tiene un espacio? Únete al suyo</summary>
        <p className="set-note">Dejarás este espacio y pasarás a ver los entrenos del otro. Lo que hay en este móvil se puede juntar con el suyo.</p>
        <JoinForm engine={engine} status={status} compact />
      </details>
    </>
  );
}

function Choice({ engine, status }: { engine: SyncEngine; status: SyncStatus }) {
  const c = status.choice!;
  return (
    <section className="import-preview" aria-label="Juntar datos">
      <p>
        <strong>Este móvil tiene {plural(c.local.sessions, 'sesión', 'sesiones')} y {plural(c.local.sets, 'serie', 'series')} que no están en la nube.</strong>{' '}
        La nube ya tiene {plural(c.cloud.sessions, 'sesión', 'sesiones')}{c.cloud.profiles.length ? ` de ${c.cloud.profiles.join(' y ')}` : ''}.
      </p>
      <p className="set-note">Al juntar, la persona 1 de este móvil pasa a ser {c.cloud.profiles[0] ?? 'la primera de la nube'} y la persona 2, {c.cloud.profiles[1] ?? 'la segunda'}.</p>
      <div className="set-actions-row">
        <button type="button" className="btn btn-primary" disabled={status.busy} onClick={() => void engine.resolveChoice(true)}>Juntar con la nube</button>
        <button type="button" className="btn btn-ghost" disabled={status.busy} onClick={() => void engine.resolveChoice(false)}>Usar solo lo de la nube</button>
      </div>
      <p className="set-note">Si eliges solo la nube, lo de este móvil se guarda aparte por si hiciera falta recuperarlo.</p>
    </section>
  );
}

export function CloudSection() {
  const engine = useSyncEngine();
  const status = useSyncStatus();
  if (!engine || !status) return null;

  let body;
  switch (status.phase) {
    case 'signed-out':
      body = <SignInForm engine={engine} status={status} />;
      break;
    case 'no-space':
      body = (
        <>
          <p className="set-note">Has entrado como <strong className="cloud-email">{status.email}</strong>. Falta el espacio compartido: créalo si eres el primero, o únete con el código de la otra persona (lo ve en sus Ajustes).</p>
          <div className="set-actions-row">
            <button type="button" className="btn btn-primary" disabled={status.busy} onClick={() => void engine.createSpace()}>Crear espacio</button>
          </div>
          <JoinForm engine={engine} status={status} />
          <button type="button" className="btn btn-ghost cloud-signout" onClick={() => void engine.signOut()}><Icon name="sign-out" />Cerrar sesión</button>
        </>
      );
      break;
    case 'choice':
      body = <Choice engine={engine} status={status} />;
      break;
    default:
      body = <Linked engine={engine} status={status} />;
  }

  return (
    <section className="set-section" aria-labelledby="sec-cloud">
      <h2 id="sec-cloud" className="section-title">Cuenta y sincronización</h2>
      {body}
      {status.message && status.phase !== 'error' && <p className="set-error" role="alert"><Icon name="warning" />{status.message}</p>}
    </section>
  );
}
