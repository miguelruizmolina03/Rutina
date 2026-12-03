import { dayMeta, isFreeDay } from '../../domain/freeDay';
import { sessionsOf, sessionSummary, weekdayDay } from '../../domain/sessions';
import { useActiveProfile, useData } from '../../state/useApp';
import { Icon } from '../../ui/Icon';
import { fmtDateDay, fmtDuration, fmtVolume } from '../../ui/format';
import { toHash, type Route } from '../../ui/useHashRoute';
import { ExerciseHistory } from './ExerciseHistory';
import { SessionDetail } from './SessionDetail';
import './history.css';

export function HistoryScreen({ route }: { route: Extract<Route, { tab: 'historial' }> }) {
  const data = useData();
  const profile = useActiveProfile();
  if (route.sessionId) return <SessionDetail sessionId={route.sessionId} />;

  const sessions = sessionsOf(data, profile.id).filter(s => data.sets.some(x => x.sessionId === s.id));

  return (
    <div className="history">
      <header className="page-head">
        <h1 className="page-title">Historial</h1>
        <p className="page-sub">Entrenos de {profile.name}</p>
      </header>

      {sessions.length === 0 ? (
        <p className="empty">
          <strong>Aún no hay sesiones</strong>
          Abre un ejercicio y marca tu primera serie: el entreno aparecerá aquí con su fecha.
        </p>
      ) : (
        <ul className="hist-list" aria-label="Sesiones">
          {sessions.map(s => {
            const day = dayMeta(s.dayId);
            const sum = sessionSummary(data, s.id);
            return (
              <li key={s.id}>
                <a className={`hist-item plate-${day?.plate ?? 'r'}`} href={toHash({ tab: 'historial', sessionId: s.id })}>
                  <span className="disc" aria-hidden="true">{day?.disc ?? '?'}</span>
                  <span className="hist-text">
                    <span className="hist-day">{day?.name ?? s.dayId}</span>
                    <span className="hist-date">
                      {fmtDateDay(s.date)}
                      {isFreeDay(s.dayId) && weekdayDay(s.date) && <span className="tag">en vez de {weekdayDay(s.date)!.name}</span>}
                      {s.source === 'legacy' && <span className="tag">Importada de la versión anterior</span>}
                      {s.source === 'app' && !s.finishedAt && <span className="tag tag-live">En curso</span>}
                    </span>
                  </span>
                  <span className="hist-stats mono">
                    <span>{sum.workingSets} series</span>
                    {sum.volume > 0 && <span>{fmtVolume(sum.volume)} kg</span>}
                    {s.source === 'app' && s.finishedAt && <span>{fmtDuration(s.startedAt, s.finishedAt)}</span>}
                  </span>
                  <Icon name="caret-right" className="hist-caret" />
                </a>
              </li>
            );
          })}
        </ul>
      )}

      <ExerciseHistory profileId={profile.id} />
    </div>
  );
}
