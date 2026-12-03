import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { DAYS, defaultVariant } from '../../domain/catalog';
import type { DayPlan, Plate } from '../../domain/types';
import { FigureTile } from '../../ui/FigureTile';
import { Icon } from '../../ui/Icon';
import { fmtTarget } from '../../ui/format';

interface Props {
  selected: readonly string[];
  /** Ejercicios con series hoy: no se pueden quitar mientras tengan series. */
  locked: readonly string[];
  onSave(ids: string[]): void;
  onClose(): void;
  /** Días cuyos ejercicios se ofrecen (por defecto, los tres). */
  days?: readonly DayPlan[];
  title?: string;
  intro?: string;
  plate?: Plate;
}

/* Elegir ejercicios: para el día Libre, entre todos los del catálogo agrupados por su día de origen;
   para editar el entreno de hoy, entre los de ese día. */
export function FreeDayEditor({
  selected, locked, onSave, onClose, days = DAYS,
  title = 'Ejercicios del día Libre',
  intro = 'Elige cualquiera de los tres días. Cada uno con sus series y repeticiones de siempre.',
  plate = 'g',
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState(() => new Set([...selected, ...locked]));

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg || dlg.open) return;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }, []);

  // Separado de abrir: el padre se vuelve a pintar a menudo (cada casilla, el reloj) y el aviso de Escape
  // tiene que seguir enganchado siempre.
  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    const onCancel = (e: Event) => { e.preventDefault(); onClose(); };
    dlg.addEventListener('cancel', onCancel);
    return () => dlg.removeEventListener('cancel', onCancel);
  }, [onClose]);

  const toggle = (id: string) => setPicked(p => {
    const next = new Set(p);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const onBackdrop = (e: MouseEvent<HTMLDialogElement>) => { if (e.target === e.currentTarget) onClose(); };

  return (
    <dialog ref={ref} className={`sheet plate-${plate} free-editor`} aria-labelledby="free-title" onClick={onBackdrop}>
      <div className="sheet-in">
        <header className="free-head">
          <div>
            <h2 id="free-title" tabIndex={-1} autoFocus>{title}</h2>
            <p className="sheet-tip">{intro}</p>
          </div>
          <button type="button" className="icon-btn sheet-close" onClick={onClose} aria-label="Cerrar sin guardar"><Icon name="x" /></button>
        </header>

        {days.map(day => (
          <fieldset key={day.id} className={`free-group plate-${day.plate}`}>
            <legend className={days.length > 1 ? undefined : 'sr-only'}><span className="free-day">{day.name}</span> · {day.focus}</legend>
            <ul>
              {day.exercises.map(ex => {
                const isLocked = locked.includes(ex.id);
                return (
                  <li key={ex.id}>
                    <label className={`free-opt${picked.has(ex.id) ? ' is-on' : ''}`}>
                      <input type="checkbox" checked={picked.has(ex.id)} disabled={isLocked} onChange={() => toggle(ex.id)} />
                      <FigureTile exerciseId={ex.id} variantId={defaultVariant(ex).id} />
                      <span className="free-text">
                        <span className="free-name">{ex.name}</span>
                        <span className="free-meta"><span className="mono">{fmtTarget(ex.target)}</span> · {ex.muscles.join(', ')}</span>
                        {isLocked && <span className="free-meta">Tiene series hoy</span>}
                      </span>
                      <span className="free-check" aria-hidden="true"><Icon name="check" /></span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}

        <div className="free-foot">
          <button type="button" className="btn btn-primary btn-block" onClick={() => onSave([...picked])}>
            {picked.size ? `Guardar (${picked.size} ${picked.size === 1 ? 'ejercicio' : 'ejercicios'})` : 'Guardar sin ejercicios'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
