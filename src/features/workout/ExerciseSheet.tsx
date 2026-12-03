import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { getVariant } from '../../domain/catalog';
import { suggestProgression, type Suggestion } from '../../domain/progression';
import { recordFlags } from '../../domain/records';
import { newId } from '../../domain/id';
import {
  findSession, lastPerformance, localDate, preferredVariant, remainingDrafts, setsFor, suggestRows,
} from '../../domain/sessions';
import type { DayPlan, Exercise, SetDraft, SetLog } from '../../domain/types';
import { useData, useStore } from '../../state/useApp';
import { chooseVariant, chosenVariant } from '../../state/variantChoice';
import { Figure } from '../../ui/Figure';
import { Icon } from '../../ui/Icon';
import { fmtDateShort, fmtKg, fmtRest, fmtSet, fmtTarget } from '../../ui/format';
import { RestTimer } from '../../ui/RestTimer';
import { startRest } from '../../ui/restClock';
import { toast } from '../../ui/toast';
import { SetRow } from './SetRow';
import { VariantPicker } from './VariantPicker';

interface Props {
  day: DayPlan;
  ex: Exercise;
  profileId: string;
  today: Date;
  prev?: Exercise | undefined;
  next?: Exercise | undefined;
  onClose(): void;
  onGo(exerciseId: string): void;
  /** Día bloqueado o futuro: se ve lo hecho, no se apunta nada. */
  readOnly?: boolean;
}

type Draft = SetDraft & { key: string; touched: boolean };

const toDrafts = (rows: SetDraft[], touched = false): Draft[] => rows.map(r => ({ ...r, key: newId(), touched }));

function suggestionText(s: Suggestion): string {
  switch (s.kind) {
    case 'up': return `Hiciste el máximo en todas: toca subir a ${fmtKg(s.kg)} kg y empezar en ${s.reps} reps.`;
    case 'reps': return `Mismo peso, ${fmtKg(s.kg)} kg, e intenta llegar a ${s.reps} reps.`;
    case 'hold': return `Quédate en ${fmtKg(s.kg)} kg hasta llegar a ${s.reps} reps en todas.`;
  }
}

/** Sugerencia de progresión con un botón para ponerla en las series que aún no se han tocado. */
function ProgressionHint({ suggestion, canApply, onApply }: { suggestion: Suggestion; canApply: boolean; onApply(): void }) {
  return (
    <div className={`hint hint-${suggestion.kind}`}>
      <Icon name={suggestion.kind === 'up' ? 'trend-up' : suggestion.kind === 'reps' ? 'arrow-up' : 'equals'} className="hint-ico" />
      <p className="hint-text"><strong>{suggestion.kind === 'up' ? 'Sube peso' : suggestion.kind === 'reps' ? 'Sube reps' : 'Mantén'}</strong> {suggestionText(suggestion)}</p>
      {canApply && (
        <button type="button" className="btn btn-ghost hint-btn" onClick={onApply}>
          Usar {fmtKg(suggestion.kg)} × {suggestion.reps}
        </button>
      )}
    </div>
  );
}

function SetEditor({ day, ex, profileId, today, variantId, announce, readOnly = false }: Pick<Props, 'day' | 'ex' | 'profileId' | 'today' | 'readOnly'> & {
  variantId: string;
  announce(msg: string): void;
}) {
  const store = useStore();
  const data = useData();
  const date = localDate(today);
  const session = findSession(data, profileId, day.id, date);
  const saved: SetLog[] = session ? setsFor(data, session.id, ex.id) : [];
  const last = lastPerformance(data, profileId, ex.id, variantId, date);

  const [drafts, setDrafts] = useState<Draft[]>(() => toDrafts(remainingDrafts(suggestRows(ex, last), saved)));
  const [record, setRecord] = useState<string | null>(null);
  const suggestion = readOnly ? null : suggestProgression(ex, last);
  const flags = recordFlags(data, profileId);
  const untouched = drafts.filter(d => !d.touched && d.type === 'working');
  const canApply = !!suggestion && untouched.some(d => d.kg !== suggestion.kg || d.reps !== suggestion.reps);

  function applySuggestion() {
    if (!suggestion) return;
    setDrafts(ds => ds.map(d => (!d.touched && d.type === 'working' ? { ...d, kg: suggestion.kg, reps: suggestion.reps } : d)));
    announce(`Puesto ${fmtKg(suggestion.kg)} kg por ${suggestion.reps} en las series pendientes.`);
  }

  const patchDraft = (key: string, patch: Partial<Draft>) =>
    setDrafts(ds => ds.map(d => (d.key === key ? { ...d, ...patch, touched: true } : d)));

  function saveDraft(d: Draft) {
    const set = store.logSet({ profileId, dayId: day.id, exerciseId: ex.id, variantId, type: d.type, kg: d.kg, reps: d.reps });
    setDrafts(ds => ds.filter(x => x.key !== d.key));
    const working = saved.filter(s => s.type === 'working').length + (set.type === 'working' ? 1 : 0);
    const label = set.type === 'warmup' ? 'Calentamiento guardado' : `Serie ${working} guardada`;
    const kind = recordFlags(store.getSnapshot().data, profileId).get(set.id);
    const pr = kind ? (kind === 'kg' ? `¡Récord de peso! ${fmtSet(set)}` : `¡Récord de 1RM estimado! ${fmtSet(set)}`) : null;
    if (pr) setRecord(pr);
    announce(`${label}: ${fmtSet(set)}.${set.type === 'working' && working === ex.target.sets ? ' Ejercicio completo.' : ''}${pr ? ` ${pr}.` : ''}`);
    if (set.type === 'working' && store.getSnapshot().data.restTimer) startRest(ex.target.restSec);
  }

  function removeDraft(d: Draft) {
    let index = -1;
    setDrafts(ds => { index = ds.findIndex(x => x.key === d.key); return ds.filter(x => x.key !== d.key); });
    toast('Fila quitada', {
      undo: () => setDrafts(ds => (ds.some(x => x.key === d.key) ? ds : [...ds.slice(0, Math.max(index, 0)), d, ...ds.slice(Math.max(index, 0))])),
    });
  }

  function unsave(s: SetLog) {
    const draft: Draft = { type: s.type, kg: s.kg, reps: s.reps, key: newId(), touched: true };
    const undo = store.deleteSet(s.id);
    setDrafts(ds => [draft, ...ds]);
    toast('Serie quitada', {
      undo: () => { undo(); setDrafts(ds => ds.filter(x => x.key !== draft.key)); },
    });
  }

  let n = 0;
  const number = (type: SetDraft['type']) => (type === 'working' ? ++n : null);

  return (
    <>
      {suggestion && <ProgressionHint suggestion={suggestion} canApply={canApply} onApply={applySuggestion} />}
      {record && <p className="pr-banner" aria-hidden="true"><Icon name="trophy" />{record}</p>}
      <div className="set-head" aria-hidden="true">
        <span>Serie</span><span>Kg</span><span>Reps</span><span />
      </div>
      <ol className="set-table" aria-label="Series">
        {saved.map(s => (
          <SetRow
            key={s.id}
            number={number(s.type)}
            type={s.type}
            kg={s.kg}
            reps={s.reps}
            saved
            variantTag={s.variantId !== variantId ? getVariant(ex.id, s.variantId)?.name : undefined}
            onToggleType={() => store.updateSet(s.id, { type: s.type === 'warmup' ? 'working' : 'warmup' })}
            onKg={kg => store.updateSet(s.id, { kg })}
            onReps={reps => store.updateSet(s.id, { reps })}
            onCheck={() => unsave(s)}
            onDelete={() => unsave(s)}
            locked={readOnly}
            record={flags.get(s.id)}
          />
        ))}
        {!readOnly && drafts.map(d => (
          <SetRow
            key={d.key}
            number={number(d.type)}
            type={d.type}
            kg={d.kg}
            reps={d.reps}
            saved={false}
            suggested={!d.touched && (d.kg !== null || last.length > 0)}
            onToggleType={() => patchDraft(d.key, { type: d.type === 'warmup' ? 'working' : 'warmup' })}
            onKg={kg => patchDraft(d.key, { kg })}
            onReps={reps => patchDraft(d.key, { reps })}
            onCheck={() => saveDraft(d)}
            onDelete={() => removeDraft(d)}
          />
        ))}
      </ol>
      {readOnly && saved.length === 0 && <p className="sheet-note">No hay series apuntadas este día.</p>}
      {!readOnly && <div className="set-actions">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setDrafts(ds => [{ type: 'warmup', kg: null, reps: null, key: newId(), touched: true }, ...ds])}
        >
          <Icon name="plus" />Calentamiento
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setDrafts(ds => {
            const lastRow = [...saved, ...ds].reverse().find(r => r.type === 'working');
            return [...ds, { type: 'working', kg: lastRow?.kg ?? null, reps: lastRow?.reps ?? ex.target.repsMax, key: newId(), touched: true }];
          })}
        >
          <Icon name="plus" />Serie
        </button>
      </div>}
    </>
  );
}

export function ExerciseSheet({ day, ex, profileId, today, prev, next, onClose, onGo, readOnly = false }: Props) {
  const data = useData();
  const ref = useRef<HTMLDialogElement>(null);
  const date = localDate(today);
  const session = findSession(data, profileId, day.id, date);
  const saved = session ? setsFor(data, session.id, ex.id) : [];
  const [variantId, setVariantIdRaw] = useState(() => {
    const chosen = chosenVariant(profileId, ex.id, date);
    return chosen && ex.variants.some(v => v.id === chosen) ? chosen : preferredVariant(data, profileId, ex, session?.id);
  });
  const setVariantId = (id: string) => {
    if (readOnly) return;
    setVariantIdRaw(id);
    chooseVariant(profileId, ex.id, id, date);
  };
  const [message, setMessage] = useState('');
  const variant = getVariant(ex.id, variantId) ?? ex.variants[0]!;
  const last = lastPerformance(data, profileId, ex.id, variantId, date);
  const lastDate = last[0] && data.sessions.find(s => s.id === last[0]!.sessionId)?.date;
  const otherVariantSaved = saved.some(s => s.variantId !== variantId);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg || dlg.open) return;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }, []);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    const onCancel = (e: Event) => { e.preventDefault(); onClose(); };
    dlg.addEventListener('cancel', onCancel);
    return () => dlg.removeEventListener('cancel', onCancel);
  }, [onClose]);

  const onBackdrop = (e: MouseEvent<HTMLDialogElement>) => { if (e.target === e.currentTarget) onClose(); };

  return (
    <dialog ref={ref} className={`sheet plate-${day.plate}`} aria-labelledby="sheet-title" onClick={onBackdrop}>
      <div className="sheet-in">
        <header className="sheet-head">
          <div className="sheet-fig"><Figure fig={variant.fig} /></div>
          <div className="sheet-title">
            <h2 id="sheet-title" tabIndex={-1} autoFocus>{ex.name}</h2>
            <p className="sheet-tip">{ex.tip}</p>
            <p className="sheet-target">
              <span className="mono">{fmtTarget(ex.target)}</span>
              <span className="dot" aria-hidden="true">·</span>
              <span><span className="mono">{fmtRest(ex.target.restSec)}</span> de descanso</span>
            </p>
          </div>
          <button type="button" className="icon-btn sheet-close" onClick={onClose} aria-label="Cerrar">
            <Icon name="x" />
          </button>
        </header>

        {readOnly
          ? ex.variants.length > 1 && <p className="sheet-target">Variante: <strong>{variant.name}</strong></p>
          : <VariantPicker ex={ex} value={variantId} onChange={setVariantId} />}
        {otherVariantSaved && <p className="sheet-note">Las series ya guardadas mantienen su variante.</p>}

        <p className="sheet-last">
          {last.length > 0 && lastDate
            ? <>Última vez{ex.variants.length > 1 ? ` con ${variant.name.toLowerCase()}` : ''}, {fmtDateShort(lastDate)}: <wbr />{last.map((x, i) => <span key={x.id} className="mono last-set">{i > 0 && <span className="sep" aria-hidden="true">· </span>}{fmtSet(x)}</span>)}</>
            : `Sin registros${ex.variants.length > 1 ? ` con ${variant.name.toLowerCase()}` : ''}. Apunta tu primera serie.`}
        </p>

        <SetEditor key={variantId} day={day} ex={ex} profileId={profileId} today={today} variantId={variantId} announce={setMessage} readOnly={readOnly} />

        <p className="sr-only" role="status" aria-live="polite">{message}</p>

        <RestTimer where="sheet" />

        <nav className="sheet-nav" aria-label="Otros ejercicios">
          {prev
            ? <button type="button" className="btn btn-ghost" onClick={() => onGo(prev.id)}><Icon name="caret-left" /><span className="sheet-nav-name">{prev.name}</span></button>
            : <span />}
          {next
            ? <button type="button" className="btn btn-ghost" onClick={() => onGo(next.id)}><span className="sheet-nav-name">{next.name}</span><Icon name="caret-right" /></button>
            : <button type="button" className="btn btn-ghost" onClick={onClose}>Volver al día</button>}
        </nav>
      </div>
    </dialog>
  );
}
