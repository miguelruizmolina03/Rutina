import { getDay, getExercise, getVariant } from '../../domain/catalog';
import { sessionSummary, setsOfSession } from '../../domain/sessions';
import type { SetLog } from '../../domain/types';
import { useData, useStore } from '../../state/useApp';
import { Icon } from '../../ui/Icon';
import { fmtDateLong, fmtDuration, fmtSet, fmtVolume } from '../../ui/format';
import { toast } from '../../ui/toast';
import { navigate, toHash } from '../../ui/useHashRoute';

export function SessionDetail({ sessionId }: { sessionId: string }) {
  const data = useData();
  const store = useStore();
  const session = data.sessions.find(s => s.id === sessionId);

  if (!session) {
    return (
      <div className="history">
        <p className="empty"><strong>Esta sesión ya no existe.</strong>Puede que se haya borrado.</p>
        <a className="btn btn-ghost back-link" href={toHash({ tab: 'historial' })}><Icon name="caret-left" />Volver al historial</a>
      </div>
    );
  }

  const day = getDay(session.dayId);
  const sets = setsOfSession(data, session.id);
  const byExercise = new Map<string, SetLog[]>();
  for (const x of sets) byExercise.set(x.exerciseId, [...(byExercise.get(x.exerciseId) ?? []), x]);
  const sum = sessionSummary(data, session.id);

  function remove() {
    const undo = store.deleteSession(sessionId);
    navigate({ tab: 'historial' }, { replace: true });
    toast('Sesión borrada', { undo: () => { undo(); navigate({ tab: 'historial', sessionId }); } });
  }

  return (
    <div className={`history plate-${day?.plate ?? 'r'}`}>
      <a className="btn btn-ghost back-link" href={toHash({ tab: 'historial' })}><Icon name="caret-left" />Historial</a>
      <header className="page-head">
        <h1 className="page-title">{day?.name ?? session.dayId}</h1>
        <p className="page-sub detail-date">{fmtDateLong(session.date)}</p>
        {session.source === 'legacy' && <p className="tag">Importada de la versión anterior</p>}
      </header>

      <ul className="detail-stats" aria-label="Resumen">
        <li><strong className="mono">{sum.workingSets}</strong><span>Series efectivas</span></li>
        <li><strong className="mono">{fmtVolume(sum.volume)}<small> kg</small></strong><span>Volumen</span></li>
        {session.source === 'app' && (
          <li><strong className="mono">{session.finishedAt ? fmtDuration(session.startedAt, session.finishedAt, true) : 'En curso'}</strong><span>Duración</span></li>
        )}
      </ul>

      <div className="detail-blocks">
        {[...byExercise.entries()].map(([exerciseId, list]) => {
          const ex = getExercise(exerciseId);
          const variants = [...new Set(list.map(x => x.variantId))]
            .map(v => getVariant(exerciseId, v)?.name).filter(Boolean);
          let n = 0;
          return (
            <section key={exerciseId} className="detail-block card">
              <h2 className="detail-name">{ex?.name ?? exerciseId}</h2>
              {ex && ex.variants.length > 1 && <p className="detail-variant">{variants.join(', ')}</p>}
              <ol className="detail-sets">
                {list.map(x => (
                  <li key={x.id} className={x.type === 'warmup' ? 'is-warmup' : undefined}>
                    <span className="detail-type mono" aria-label={x.type === 'warmup' ? 'Calentamiento' : `Serie ${n + 1}`}>
                      {x.type === 'warmup' ? 'C' : ++n}
                    </span>
                    <span className="mono">{fmtSet(x)}</span>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>

      <button type="button" className="btn btn-ghost btn-danger" onClick={remove}>
        <Icon name="trash" />Borrar sesión
      </button>
    </div>
  );
}
