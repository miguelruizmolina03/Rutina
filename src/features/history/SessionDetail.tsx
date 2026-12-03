import { useState } from 'react';
import { getExercise, getVariant } from '../../domain/catalog';
import { dayMeta } from '../../domain/freeDay';
import { recordFlags } from '../../domain/records';
import { replacedDay, sessionSummary, setsOfSession } from '../../domain/sessions';
import type { SetLog } from '../../domain/types';
import { useData, useStore } from '../../state/useApp';
import { useCanEdit } from '../../state/useSync';
import { PersonName } from '../../ui/Avatar';
import { Icon } from '../../ui/Icon';
import { fmtDateLong, fmtDuration, fmtSet, fmtVolume } from '../../ui/format';
import { toast } from '../../ui/toast';
import { navigate, toHash } from '../../ui/useHashRoute';
import { SetRow } from '../workout/SetRow';
import { FigureTile } from '../../ui/FigureTile';
import { Reactions } from './Reactions';

export function SessionDetail({ sessionId }: { sessionId: string }) {
  const data = useData();
  const store = useStore();
  const session = data.sessions.find(s => s.id === sessionId);
  const [editing, setEditing] = useState(false);
  const canEdit = useCanEdit(session?.profileId ?? '');
  const owner = data.profiles.find(p => p.id === session?.profileId);

  if (!session) {
    return (
      <div className="history">
        <p className="empty"><strong>Esta sesión ya no existe.</strong>Puede que se haya borrado.</p>
        <a className="btn btn-ghost back-link" href={toHash({ tab: 'historial' })}><Icon name="caret-left" />Volver al historial</a>
      </div>
    );
  }

  const day = dayMeta(session.dayId);
  const sets = setsOfSession(data, session.id);
  const byExercise = new Map<string, SetLog[]>();
  for (const x of sets) byExercise.set(x.exerciseId, [...(byExercise.get(x.exerciseId) ?? []), x]);
  const sum = sessionSummary(data, session.id);
  const flags = recordFlags(data, session.profileId);
  const records = sets.filter(x => flags.has(x.id)).length;

  function removeSet(x: SetLog) {
    const last = data.sets.filter(y => y.sessionId === sessionId).length === 1;
    const undo = store.deleteSet(x.id);
    if (last) navigate({ tab: 'historial' }, { replace: true });
    toast(last ? 'Sesión vacía borrada' : 'Serie borrada', {
      undo: () => { undo(); if (last) navigate({ tab: 'historial', sessionId }); },
    });
  }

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
        <p className="page-sub detail-date">
          {fmtDateLong(session.date)}
          {replacedDay(data, session) && `, en vez de ${replacedDay(data, session)!.name}`}
        </p>
        {session.source === 'legacy' && <p className="tag">Importada de la versión anterior</p>}
      </header>

      <ul className="detail-stats" aria-label="Resumen">
        <li><strong className="mono">{sum.workingSets}</strong><span>Series efectivas</span></li>
        <li><strong className="mono">{fmtVolume(sum.volume)}<small> kg</small></strong><span>Volumen</span></li>
        {records > 0 && <li className="stat-pr"><strong className="mono"><Icon name="trophy" />{records}</strong><span>{records === 1 ? 'Récord' : 'Récords'}</span></li>}
        {session.source === 'app' && (
          <li><strong className="mono">{session.finishedAt ? fmtDuration(session.startedAt, session.finishedAt, true) : 'En curso'}</strong><span>Duración</span></li>
        )}
      </ul>

      {canEdit ? (
      <div className="detail-tools">
        <button type="button" className={`btn${editing ? ' btn-primary' : ''}`} aria-pressed={editing} onClick={() => setEditing(e => !e)}>
          <Icon name={editing ? 'check' : 'pencil-simple'} />{editing ? 'Listo' : 'Editar series'}
        </button>
      </div>
      ) : (
        <p className="day-note"><Icon name="lock" />Sesión de {owner ? <PersonName profile={owner} /> : 'otra persona'}: solo puede cambiarla su cuenta.</p>
      )}

      <div className="detail-blocks">
        {[...byExercise.entries()].map(([exerciseId, list]) => {
          const ex = getExercise(exerciseId);
          const multi = !!ex && ex.variants.length > 1;
          // Una fila por variante: lo que se ve es lo que se hizo (nombre y figura).
          const groups = [...new Set(list.map(x => x.variantId))].map(variantId => ({ variantId, sets: list.filter(x => x.variantId === variantId) }));
          let n = 0;
          return (
            <section key={exerciseId} className="detail-block card">
              <div className="detail-head">
                {groups.length === 1 && <FigureTile exerciseId={exerciseId} variantId={groups[0]!.variantId} size="md" />}
                <div>
                  <h2 className="detail-name">{ex?.name ?? exerciseId}</h2>
                  {multi && groups.length === 1 && <p className="detail-variant">{getVariant(exerciseId, groups[0]!.variantId)?.name}</p>}
                </div>
              </div>
              {editing && canEdit ? (
                <>
                  <ol className="set-table detail-edit" aria-label={`Series de ${ex?.name ?? exerciseId}`}>
                    {list.map(x => (
                      <SetRow
                        key={x.id}
                        number={x.type === 'working' ? ++n : null}
                        type={x.type}
                        kg={x.kg}
                        reps={x.reps}
                        saved
                        variantTag={multi && groups.length > 1 ? getVariant(exerciseId, x.variantId)?.name : undefined}
                        onToggleType={() => store.updateSet(x.id, { type: x.type === 'warmup' ? 'working' : 'warmup' })}
                        onKg={kg => store.updateSet(x.id, { kg })}
                        onReps={reps => store.updateSet(x.id, { reps })}
                        onCheck={() => removeSet(x)}
                        onDelete={() => removeSet(x)}
                        record={flags.get(x.id)}
                      />
                    ))}
                  </ol>
                  <button
                    type="button"
                    className="btn btn-ghost add-set"
                    onClick={() => {
                      const prev = [...list].reverse().find(x => x.type === 'working') ?? list[list.length - 1];
                      if (prev) store.addSet(session.id, exerciseId, prev.variantId, { type: 'working', kg: prev.kg, reps: prev.reps });
                    }}
                  >
                    <Icon name="plus" />Serie
                  </button>
                </>
              ) : (
                groups.map(g => (
                  <div key={g.variantId} className="detail-group">
                    {groups.length > 1 && (
                      <div className="detail-group-head">
                        <FigureTile exerciseId={exerciseId} variantId={g.variantId} />
                        <span className="detail-variant">{getVariant(exerciseId, g.variantId)?.name ?? g.variantId}</span>
                      </div>
                    )}
                    <ol className="detail-sets">
                      {g.sets.map(x => (
                        <li key={x.id} className={x.type === 'warmup' ? 'is-warmup' : flags.has(x.id) ? 'is-pr' : undefined}>
                          <span className="detail-type mono" aria-label={x.type === 'warmup' ? 'Calentamiento' : `Serie ${n + 1}`}>
                            {x.type === 'warmup' ? 'C' : ++n}
                          </span>
                          <span className="mono">{fmtSet(x)}</span>
                          {flags.has(x.id) && (
                            <span className="detail-pr" title={flags.get(x.id) === 'kg' ? 'Récord de peso' : 'Récord de 1RM estimado'}>
                              <Icon name="trophy" /><span className="sr-only">{flags.get(x.id) === 'kg' ? 'Récord de peso' : 'Récord de 1RM estimado'}</span>
                            </span>
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>
                ))
              )}
            </section>
          );
        })}
      </div>

      <Reactions session={session} />

      {canEdit && (
        <button type="button" className="btn btn-ghost btn-danger" onClick={remove}>
          <Icon name="trash" />Borrar sesión
        </button>
      )}
    </div>
  );
}
