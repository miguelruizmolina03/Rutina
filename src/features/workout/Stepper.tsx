import { useState, type KeyboardEvent } from 'react';
import { parseKg, parseReps } from '../../data/schema';
import { Icon } from '../../ui/Icon';
import { fmtKg } from '../../ui/format';

interface Props {
  label: string;
  value: number | null;
  step: number;
  min: number;
  max: number;
  /** kg admite decimales (pasos de 0,25); reps, no. */
  decimals: boolean;
  /** Valor atenuado: sugerencia de la última vez aún sin tocar. */
  suggested?: boolean;
  readOnly?: boolean;
  onChange(v: number | null): void;
  onEnter?(): void;
}

const show = (v: number | null, decimals: boolean) => (v === null ? '' : decimals ? fmtKg(v) : String(v));

export function Stepper({ label, value, step, min, max, decimals, suggested, readOnly, onChange, onEnter }: Props) {
  const [text, setText] = useState<string | null>(null); // null = no se está editando
  const shown = text ?? show(value, decimals);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const low = label.toLowerCase();

  function commit() {
    if (text === null) return;
    setText(null);
    if (text.trim() === '') { if (value !== null) onChange(null); return; }
    const n = decimals ? parseKg(text) : parseReps(text);
    if (n === null) return; // se descarta y vuelve el valor anterior
    const v = clamp(n);
    if (v !== value) onChange(v);
  }

  function bump(dir: 1 | -1) {
    const base = value ?? (dir === 1 ? 0 : min);
    onChange(clamp(Math.round((base + dir * step) * 100) / 100));
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
      onEnter?.();
    } else if (e.key === 'Escape' && text !== null) {
      e.stopPropagation();
      setText(null);
    }
  }

  return (
    <div className={`stepper${suggested ? ' is-suggested' : ''}${readOnly ? ' is-readonly' : ''}`}>
      {!readOnly && (
        <button type="button" className="stepper-btn" aria-label={`Menos ${low}`} onClick={() => bump(-1)} tabIndex={-1}>
          <Icon name="minus" />
        </button>
      )}
      <input
        className="stepper-input mono"
        type="text"
        inputMode={decimals ? 'decimal' : 'numeric'}
        autoComplete="off"
        enterKeyHint="done"
        maxLength={decimals ? 6 : 3}
        aria-label={label}
        placeholder={readOnly ? '–' : low}
        readOnly={readOnly}
        value={shown}
        onChange={e => setText(e.target.value)}
        onFocus={e => e.currentTarget.select()}
        onBlur={commit}
        onKeyDown={onKeyDown}
      />
      {!readOnly && (
        <button type="button" className="stepper-btn" aria-label={`Más ${low}`} onClick={() => bump(1)} tabIndex={-1}>
          <Icon name="plus" />
        </button>
      )}
    </div>
  );
}
