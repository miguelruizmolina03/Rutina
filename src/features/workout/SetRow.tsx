import type { SetType } from '../../domain/types';
import { LIMITS } from '../../data/schema';
import { Icon } from '../../ui/Icon';
import { Stepper } from './Stepper';
import { useSwipeToDelete } from './useSwipeToDelete';
import './sets.css';

export interface SetRowProps {
  /** Número de serie efectiva (1, 2…); null si es de calentamiento. */
  number: number | null;
  type: SetType;
  kg: number | null;
  reps: number | null;
  saved: boolean;
  suggested?: boolean;
  /** Nombre de la variante si la serie guardada es de otra distinta a la elegida ahora. */
  variantTag?: string | undefined;
  onToggleType(): void;
  onKg(v: number | null): void;
  onReps(v: number | null): void;
  onCheck(): void;
  /** Borrar la fila: deslizándola a la izquierda o con la papelera (ratón y lectores de pantalla). */
  onDelete?(): void;
  /** Día bloqueado o futuro: todo de solo lectura. */
  locked?: boolean;
  /** Fue récord personal al hacerla (peso máximo o 1RM estimado). */
  record?: 'kg' | 'e1rm' | undefined;
}

export function SetRow(p: SetRowProps) {
  const warm = p.type === 'warmup';
  const what = warm ? 'Calentamiento' : `Serie ${p.number}`;
  const onDelete = p.locked ? undefined : p.onDelete;
  const swipe = useSwipeToDelete(onDelete);
  return (
    <li className={`set-swipe${onDelete ? ' can-swipe' : ''}`} {...swipe}>
      {onDelete && <span className="set-swipe-bg" aria-hidden="true"><Icon name="trash" />Borrar</span>}
      <div className={`set-row${p.saved ? ' is-saved' : ''}${warm ? ' is-warmup' : ''}`}>
      <button
        type="button"
        className="set-type mono"
        disabled={p.locked}
        onClick={p.onToggleType}
        aria-label={warm ? 'C, calentamiento. Cambiar a efectiva' : `${p.number}, serie efectiva. Cambiar a calentamiento`}
        title={warm ? 'Calentamiento: pulsa para hacerla efectiva' : 'Efectiva: pulsa para hacerla de calentamiento'}
      >
        {warm ? 'C' : p.number}
      </button>
      <Stepper label="Kg" value={p.kg} step={2.5} min={0} max={LIMITS.kgMax} decimals suggested={!!p.suggested} readOnly={!!p.locked} onChange={p.onKg} onEnter={p.saved ? undefined : p.onCheck} />
      <Stepper label="Reps" value={p.reps} step={1} min={0} max={LIMITS.repsMax} decimals={false} suggested={!!p.suggested} readOnly={!!p.locked} onChange={p.onReps} onEnter={p.saved ? undefined : p.onCheck} />
      {p.locked ? (
        <span className={`set-check is-static${p.saved ? ' is-on' : ''}`} role="img" aria-label={p.saved ? `${what} hecha` : `${what} sin hacer`}>
          {p.saved && <Icon name="check" />}
        </span>
      ) : (
        <button
          type="button"
          className="set-check"
          aria-pressed={p.saved}
          aria-label={p.saved ? `${what} guardada. Quitar` : `Guardar ${what.toLowerCase()}`}
          onClick={p.onCheck}
        >
          <Icon name="check" />
        </button>
      )}
      {onDelete && (
        <button type="button" className="set-del" aria-label={`Borrar ${what.toLowerCase()}`} title="Borrar fila" onClick={onDelete}>
          <Icon name="trash" />
        </button>
      )}
      {p.variantTag && <span className="set-variant">{p.variantTag}</span>}
      {p.record && (
        <span className="set-pr" title={p.record === 'kg' ? 'Récord de peso' : 'Récord de 1RM estimado'}>
          <Icon name="trophy" />{p.record === 'kg' ? 'Récord' : 'Récord 1RM'}
        </span>
      )}
      </div>
    </li>
  );
}
