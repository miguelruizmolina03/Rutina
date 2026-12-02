import { useId, useState, type FormEvent } from 'react';
import type { SyncEngine, SyncStatus } from '../../data/sync/engine';

export function JoinForm({ engine, status, compact = false }: { engine: SyncEngine; status: SyncStatus; compact?: boolean }) {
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
