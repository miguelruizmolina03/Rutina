import { useSyncExternalStore, type CSSProperties } from 'react';
import { Icon } from './Icon';
import { addRest, restLeft, restStore, skipRest } from './restClock';
import { useNow } from './useNow';
import './RestTimer.css';

const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

function Running({ endsAt, total }: { endsAt: number; total: number }) {
  const now = useNow(250).getTime();
  const left = restLeft({ endsAt, total, done: false }, now);
  const pct = total > 0 ? Math.min(100, Math.max(0, (left / total) * 100)) : 0;
  return (
    <>
      <span className="rest-ring" style={{ '--pct': `${pct}%` } as CSSProperties} aria-hidden="true">
        <Icon name="timer" />
      </span>
      <span className="rest-text">
        <span className="rest-label">Descanso</span>
        <span className="rest-time mono" role="timer" aria-label={`Quedan ${fmt(left)} de descanso`}>{fmt(left)}</span>
      </span>
      <span className="rest-actions">
        <button type="button" className="rest-btn" onClick={() => addRest(-15)} aria-label="Quitar 15 segundos">−15</button>
        <button type="button" className="rest-btn" onClick={() => addRest(15)} aria-label="Añadir 15 segundos">+15</button>
        <button type="button" className="rest-btn rest-skip" onClick={skipRest} aria-label="Saltar descanso"><Icon name="skip-forward" /></button>
      </span>
    </>
  );
}

/**
 * Barra del descanso en marcha. `where` distingue la de la ficha del ejercicio (dentro del diálogo)
 * de la general (encima de las pestañas), que se esconde mientras la ficha está abierta.
 */
export function RestTimer({ where }: { where: 'sheet' | 'app' }) {
  const s = useSyncExternalStore(restStore.subscribe, restStore.getSnapshot, restStore.getSnapshot);
  if (s.endsAt === null && !s.done) return null;
  return (
    <div className={`rest rest-${where}${s.done ? ' is-done' : ''}`} role="region" aria-label="Temporizador de descanso">
      {s.endsAt !== null
        ? <Running endsAt={s.endsAt} total={s.total} />
        : (
          <>
            <span className="rest-ring is-full" aria-hidden="true"><Icon name="check" /></span>
            <span className="rest-text" role="status"><span className="rest-label">Descanso terminado</span><strong className="rest-time">¡A por la siguiente!</strong></span>
            <span className="rest-actions">
              <button type="button" className="rest-btn" onClick={skipRest} aria-label="Cerrar aviso"><Icon name="x" /></button>
            </span>
          </>
        )}
    </div>
  );
}
