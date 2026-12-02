import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { SyncEngine, SyncStatus } from '../../data/sync/engine';
import { Icon } from '../../ui/Icon';
import { Choice } from './Choice';
import { JoinForm } from './JoinForm';
import { recoveryRedirect } from './session';
import { SignOutButton } from './SignOutButton';
import '../settings/settings.css';
import './auth.css';

export const MIN_PASSWORD = 10;

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="auth" id="contenido">
      <div className="auth-card card">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">Rutina</span>
        </div>
        <h1 className="auth-title">{title}</h1>
        {children}
      </div>
    </main>
  );
}

export function Splash() {
  return <div className="auth-loading" role="status"><span className="brand-mark" aria-hidden="true" />Cargando…</div>;
}

export function LoginScreen({ engine, status }: { engine: SyncEngine; status: SyncStatus }) {
  const id = useId();
  const [mode, setMode] = useState<'login' | 'reset' | 'sent'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const login = (e: FormEvent) => {
    e.preventDefault();
    void engine.signIn(email, password).then(() => {
      if (engine.getStatus().phase !== 'signed-out') setPassword('');
    });
  };

  async function reset(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setResetError(null);
    const error = await engine.requestPasswordReset(email, recoveryRedirect());
    setSending(false);
    if (error) setResetError(error); else setMode('sent');
  }

  if (mode === 'sent') {
    return (
      <Card title="Revisa tu correo">
        <p className="auth-note" role="status">Si el email tiene cuenta, te llegará un enlace para poner una contraseña nueva. Ábrelo en este mismo móvil y navegador.</p>
        <button type="button" className="btn btn-ghost btn-block" onClick={() => setMode('login')}>Volver a entrar</button>
      </Card>
    );
  }

  if (mode === 'reset') {
    return (
      <Card title="Recuperar contraseña">
        <form className="auth-form" onSubmit={e => void reset(e)}>
          <p className="auth-note">Te enviaremos un enlace para poner una contraseña nueva.</p>
          <label className="field-label" htmlFor={`${id}-reset`}>Email</label>
          <input id={`${id}-reset`} className="text-input" type="email" autoComplete="username" inputMode="email" required value={email} onChange={e => setEmail(e.target.value)} />
          {resetError && <p className="auth-error" role="alert"><Icon name="warning" />{resetError}</p>}
          <button type="submit" className="btn btn-primary btn-block" disabled={sending}>{sending ? 'Enviando…' : 'Enviar enlace'}</button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => setMode('login')}>Volver</button>
        </form>
      </Card>
    );
  }

  return (
    <Card title="Entrar">
      <form className="auth-form" onSubmit={login}>
        <label className="field-label" htmlFor={`${id}-email`}>Email</label>
        <input id={`${id}-email`} className="text-input" type="email" autoComplete="username" inputMode="email" required value={email} onChange={e => setEmail(e.target.value)} />
        <label className="field-label" htmlFor={`${id}-pass`}>Contraseña</label>
        <input id={`${id}-pass`} className="text-input" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
        {status.message && <p className="auth-error" role="alert"><Icon name="warning" />{status.message}</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={status.busy}>{status.busy ? 'Entrando…' : 'Entrar'}</button>
        <button type="button" className="btn btn-ghost btn-block" onClick={() => setMode('reset')}>¿Olvidaste la contraseña?</button>
      </form>
      <p className="auth-foot">Las cuentas las crea quien administra la app.</p>
    </Card>
  );
}

export function SpaceScreen({ engine, status }: { engine: SyncEngine; status: SyncStatus }) {
  return (
    <Card title="Tu espacio compartido">
      <div className="auth-form">
        <p className="auth-note">
          Has entrado como <strong className="cloud-email">{status.email}</strong>. Falta el espacio que compartís los dos:
          créalo si eres el primero, o únete con el código que la otra persona ve en sus Ajustes.
        </p>
        <button type="button" className="btn btn-primary btn-block" disabled={status.busy} onClick={() => void engine.createSpace()}>Crear espacio</button>
        <JoinForm engine={engine} status={status} />
        {status.message && <p className="auth-error" role="alert"><Icon name="warning" />{status.message}</p>}
        <SignOutButton engine={engine} status={status} className="btn btn-ghost btn-block" />
      </div>
    </Card>
  );
}

export function ChoiceScreen({ engine, status }: { engine: SyncEngine; status: SyncStatus }) {
  return (
    <Card title="Juntar con la nube">
      <Choice engine={engine} status={status} />
      {status.message && <p className="auth-error" role="alert"><Icon name="warning" />{status.message}</p>}
    </Card>
  );
}

export function RecoveryScreen({ engine, code, onDone }: { engine: SyncEngine; code: string; onDone(): void }) {
  const id = useId();
  const [stage, setStage] = useState<'checking' | 'form' | 'invalid'>(code ? 'checking' : 'invalid');
  const [error, setError] = useState<string | null>(code ? null : 'El enlace está incompleto. Pide otro.');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // El código solo se puede canjear una vez (StrictMode monta dos veces en desarrollo).
    if (started.current || !code) return;
    started.current = true;
    void engine.recoverWithCode(code).then(err => {
      if (err) { setError(err); setStage('invalid'); } else setStage('form');
    });
  }, [engine, code]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) { setError(`Usa al menos ${MIN_PASSWORD} caracteres.`); return; }
    if (password !== repeat) { setError('Las dos contraseñas no coinciden.'); return; }
    setBusy(true);
    setError(null);
    const err = await engine.setNewPassword(password);
    setBusy(false);
    if (err) setError(err); else onDone();
  }

  if (stage === 'checking') return <Splash />;
  if (stage === 'invalid') {
    return (
      <Card title="Enlace no válido">
        <p className="auth-error" role="alert"><Icon name="warning" />{error}</p>
        <button type="button" className="btn btn-primary btn-block" onClick={onDone}>Volver a entrar</button>
      </Card>
    );
  }
  return (
    <Card title="Contraseña nueva">
      <form className="auth-form" onSubmit={e => void submit(e)}>
        <label className="field-label" htmlFor={`${id}-new`}>Contraseña nueva (mínimo {MIN_PASSWORD} caracteres)</label>
        <input id={`${id}-new`} className="text-input" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} required value={password} onChange={e => setPassword(e.target.value)} />
        <label className="field-label" htmlFor={`${id}-repeat`}>Repítela</label>
        <input id={`${id}-repeat`} className="text-input" type="password" autoComplete="new-password" required value={repeat} onChange={e => setRepeat(e.target.value)} />
        {error && <p className="auth-error" role="alert"><Icon name="warning" />{error}</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Guardando…' : 'Guardar y entrar'}</button>
      </form>
    </Card>
  );
}
