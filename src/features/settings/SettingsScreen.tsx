import { useState, type ChangeEvent } from 'react';
import { LIMITS } from '../../data/schema';
import { exportJson, importJson, type ImportResult } from '../../data/transfer';
import { localDate } from '../../domain/sessions';
import type { Profile, ProfileColor, Theme } from '../../domain/types';
import { useActiveProfile, useData, useStore } from '../../state/useApp';
import { Icon } from '../../ui/Icon';
import { toast } from '../../ui/toast';
import { useSyncStatus } from '../../state/useSync';
import { CloudSection } from './CloudSection';
import './settings.css';

const COLORS: Array<{ id: ProfileColor; label: string }> = [{ id: 'lime', label: 'Lima' }, { id: 'sky', label: 'Celeste' }];
const THEMES: Array<{ id: Theme; label: string }> = [{ id: 'auto', label: 'Automático' }, { id: 'light', label: 'Claro' }, { id: 'dark', label: 'Oscuro' }];

function PersonRow({ profile, index }: { profile: Profile; index: number }) {
  const store = useStore();
  const [name, setName] = useState<string | null>(null);
  const commit = () => {
    if (name === null) return;
    store.renameProfile(profile.id, name);
    setName(null);
  };
  return (
    <li className={`person-row person-${profile.color}`}>
      <span className="avatar avatar-lg" aria-hidden="true">{(profile.name.trim()[0] ?? '?').toUpperCase()}</span>
      <div className="person-fields">
        <input
          className="text-input"
          type="text"
          aria-label={`Nombre de la persona ${index + 1}`}
          maxLength={LIMITS.nameMax}
          autoComplete="off"
          value={name ?? profile.name}
          onChange={e => setName(e.target.value)}
          onBlur={commit}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        />
        <fieldset className="choice">
          <legend className="sr-only">Color de {profile.name}</legend>
          {COLORS.map(c => (
            <label key={c.id} className={`choice-opt swatch person-${c.id}`}>
              <input type="radio" name={`color-${profile.id}`} checked={profile.color === c.id} onChange={() => store.setProfileColor(profile.id, c.id)} />
              <span><i aria-hidden="true" />{c.label}</span>
            </label>
          ))}
        </fieldset>
      </div>
    </li>
  );
}

function DataSection({ today }: { today: Date }) {
  const store = useStore();
  const data = useData();
  const active = useActiveProfile();
  const [pending, setPending] = useState<ImportResult | null>(null);
  const [wiping, setWiping] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const sync = useSyncStatus();
  const inCloud = !!sync && !['starting', 'signed-out', 'no-space', 'choice'].includes(sync.phase);

  function doExport() {
    const blob = new Blob([exportJson(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rutina-${localDate(today)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setPending({ ok: false, error: 'El archivo pasa de 5 MB.' }); return; }
    setPending(importJson(await file.text()));
  }

  function applyImport() {
    if (!pending?.ok) return;
    store.replaceAll(pending.data);
    setPending(null);
    toast('Copia importada');
  }

  function wipe() {
    store.clearAll();
    setWiping(false);
    setConfirmText('');
    toast('Datos borrados');
  }

  return (
    <section className="set-section" aria-labelledby="sec-data">
      <h2 id="sec-data" className="section-title">Datos</h2>
      <p className="set-note">
        {inCloud
          ? 'Tus datos se guardan en este navegador y en la nube. Puedes exportar una copia cuando quieras; importar una o borrar todo también cambia lo que hay en la nube para los dos.'
          : 'Tus datos están solo en este navegador. Exporta una copia de vez en cuando: si borras los datos del navegador o cambias de móvil, es la única forma de recuperarlos.'}
      </p>
      <div className="set-actions-row">
        <button type="button" className="btn" onClick={doExport}><Icon name="download-simple" />Exportar copia</button>
        <label className="btn file-btn">
          <Icon name="upload-simple" />Importar copia
          <input type="file" accept="application/json,.json" aria-label="Importar copia" onChange={onFile} />
        </label>
      </div>

      {pending && !pending.ok && <p className="set-error" role="alert"><Icon name="warning" />{pending.error}</p>}
      {pending?.ok && (
        <section className="import-preview" aria-label="Copia a importar">
          <p><strong>Esta copia tiene</strong> {pending.summary.sessions} sesiones y {pending.summary.sets} series de {pending.summary.profiles.join(' y ')}.</p>
          <p className="set-note">Reemplazará todo lo que hay ahora en este navegador.</p>
          <div className="set-actions-row">
            <button type="button" className="btn btn-primary" onClick={applyImport}>Reemplazar mis datos</button>
            <button type="button" className="btn btn-ghost" onClick={() => setPending(null)}>Cancelar</button>
          </div>
        </section>
      )}

      {!wiping ? (
        <button type="button" className="btn btn-ghost btn-danger wipe-btn" onClick={() => setWiping(true)}>
          <Icon name="trash" />Borrar todos los datos…
        </button>
      ) : (
        <div className="wipe">
          <label className="field-label" htmlFor="wipe-confirm">Escribe «{active.name}» para borrar todas las sesiones y series de las dos personas. No se puede deshacer.</label>
          <input id="wipe-confirm" className="text-input" type="text" autoComplete="off" value={confirmText} onChange={e => setConfirmText(e.target.value)} />
          <div className="set-actions-row">
            <button type="button" className="btn btn-danger" disabled={confirmText.trim() !== active.name} onClick={wipe}>Borrar todo</button>
            <button type="button" className="btn btn-ghost" onClick={() => { setWiping(false); setConfirmText(''); }}>Cancelar</button>
          </div>
        </div>
      )}
    </section>
  );
}

export function SettingsScreen({ today = new Date() }: { today?: Date }) {
  const store = useStore();
  const data = useData();
  return (
    <div className="settings">
      <header className="page-head">
        <h1 className="page-title">Ajustes</h1>
      </header>

      <section className="set-section" aria-labelledby="sec-people">
        <h2 id="sec-people" className="section-title">Personas</h2>
        <ul className="people">
          {data.profiles.map((p, i) => <PersonRow key={p.id} profile={p} index={i} />)}
        </ul>
      </section>

      <section className="set-section" aria-labelledby="sec-theme">
        <h2 id="sec-theme" className="section-title">Tema</h2>
        <fieldset className="choice">
          <legend className="sr-only">Tema</legend>
          {THEMES.map(t => (
            <label key={t.id} className="choice-opt">
              <input type="radio" name="theme" checked={data.theme === t.id} onChange={() => store.setTheme(t.id)} />
              <span>{t.label}</span>
            </label>
          ))}
        </fieldset>
      </section>

      <CloudSection />

      <DataSection today={today} />

      <p className="set-footer">Rutina {__APP_VERSION__}</p>
    </div>
  );
}
