import { useState, type ChangeEvent } from 'react';
import { exportJson, importJson, type ImportResult } from '../../data/transfer';
import { localDate } from '../../domain/sessions';
import type { Theme } from '../../domain/types';
import { useActiveProfile, useData, useStore } from '../../state/useApp';
import { Icon } from '../../ui/Icon';
import { toast } from '../../ui/toast';
import { useMe, useSyncEngine, useSyncStatus } from '../../state/useSync';
import { CloudSection } from './CloudSection';
import { PersonRow } from './PersonRow';
import './settings.css';

const THEMES: Array<{ id: Theme; label: string }> = [{ id: 'auto', label: 'Automático' }, { id: 'light', label: 'Claro' }, { id: 'dark', label: 'Oscuro' }];

function DataSection({ today }: { today: Date }) {
  const store = useStore();
  const data = useData();
  const active = useActiveProfile();
  const [pending, setPending] = useState<ImportResult | null>(null);
  const [wiping, setWiping] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const sync = useSyncStatus();
  const inCloud = !!sync && !['starting', 'signed-out', 'no-space', 'choice'].includes(sync.phase);
  const me = useMe();
  // Con la nube solo se borran los entrenos propios; sin ella, los de todas las personas del móvil.
  const own = inCloud && me ? data.profiles.find(p => p.id === me) ?? null : null;
  const who = own ?? active;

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
    store.clearAll(own?.id);
    setWiping(false);
    setConfirmText('');
    toast('Datos borrados');
  }

  return (
    <section className="set-section" aria-labelledby="sec-data">
      <h2 id="sec-data" className="section-title">Datos</h2>
      <p className="set-note">
        {inCloud
          ? 'Tus datos se guardan en este navegador y en la nube. Puedes exportar una copia de todo cuando quieras. Con la nube no se importan copias: cada cuenta sube lo suyo.'
          : 'Tus datos están solo en este navegador. Exporta una copia de vez en cuando: si borras los datos del navegador o cambias de móvil, es la única forma de recuperarlos.'}
      </p>
      <div className="set-actions-row">
        <button type="button" className="btn" onClick={doExport}><Icon name="download-simple" />Exportar copia</button>
        {!inCloud && (
          <label className="btn file-btn">
            <Icon name="upload-simple" />Importar copia
            <input type="file" accept="application/json,.json" aria-label="Importar copia" onChange={onFile} />
          </label>
        )}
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
          <Icon name="trash" />{own ? 'Borrar mis entrenos…' : 'Borrar todos los datos…'}
        </button>
      ) : (
        <div className="wipe">
          <label className="field-label" htmlFor="wipe-confirm">Escribe «{who.name}» para borrar {own ? 'todas tus sesiones y series, también de la nube' : 'todas las sesiones y series de todas las personas'}. No se puede deshacer.</label>
          <input id="wipe-confirm" className="text-input" type="text" autoComplete="off" value={confirmText} onChange={e => setConfirmText(e.target.value)} />
          <div className="set-actions-row">
            <button type="button" className="btn btn-danger" disabled={confirmText.trim() !== who.name} onClick={wipe}>Borrar todo</button>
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
  const cloud = !!useSyncEngine();
  const me = useMe();
  return (
    <div className="settings">
      <header className="page-head">
        <h1 className="page-title">Ajustes</h1>
      </header>

      <section className="set-section" aria-labelledby="sec-people">
        <h2 id="sec-people" className="section-title">Personas</h2>
        {cloud && <p className="set-note">Cada cuenta del espacio es una persona. Ves los entrenos de todos, pero solo cambias los tuyos.</p>}
        <ul className="people">
          {data.profiles.map((p, i) => (
            <PersonRow key={p.id} profile={p} index={i} editable={!cloud || p.id === me} isMe={cloud && p.id === me} />
          ))}
        </ul>
      </section>

      <section className="set-section" aria-labelledby="sec-workout">
        <h2 id="sec-workout" className="section-title">Entreno</h2>
        <label className="toggle-row">
          <span className="toggle-text">
            <strong>Temporizador de descanso</strong>
            <span className="set-note">Empieza solo al guardar una serie, con el descanso de cada ejercicio. Vibra y suena al acabar. Solo en este móvil.</span>
          </span>
          <input type="checkbox" role="switch" className="switch" checked={!!data.restTimer} onChange={e => store.setRestTimer(e.target.checked)} />
        </label>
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

      <p className="set-footer">Forge {__APP_VERSION__}</p>
    </div>
  );
}
