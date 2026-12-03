import { dayMeta } from '../../domain/freeDay';
import { localDate, replacedDay, sessionsOf, sessionSummary } from '../../domain/sessions';
import { addDays, weekStart } from '../../domain/week';
import type { Session } from '../../domain/types';
import { useActiveProfile, useData } from '../../state/useApp';
import { Icon } from '../../ui/Icon';
import { fmtDateDay, fmtDateShort, fmtDuration, fmtVolume } from '../../ui/format';
import { toHash, type Route } from '../../ui/useHashRoute';
import { ExerciseHistory } from './ExerciseHistory';
import { ReactionChips } from './Reactions';
import { SessionDetail } from './SessionDetail';
import './history.css';
import { PersonName } from '../../ui/Avatar';

export function HistoryScreen({ route }: { route: Extract<Route, { tab: 'historial' }> }) {
  const data = useData();
  const profile = useActiveProfile();
  if (route.sessionId) return <SessionDetail sessionId={route.sessionId} />;

  const sessions = sessionsOf(data, profile.id).filter(s => data.sets.some(x => x.sessionId === s.id));
  // Agrupadas por semana (lunes a domingo), la más reciente primero.
  const thisWeek = weekStart(localDate(new Date()));
  const weeks: Array<{ start: string; label: string; items: Session[] }> = [];
  for (const s of sessions) {
    const start = weekStart(s.date);
    let w = weeks.find(x => x.start === start);
    if (!w) {
      const label = start === thisWeek ? 'Esta semana' : `Semana del ${fmtDateShort(start)} al ${fmtDateShort(addDays(start, 6))}`;
      w = { start, label, items: [] };
      weeks.push(w);
    }
    w.items.push(s);
  }

  return (
    <div className="history">
      <header className="page-head">
        <h1 className="page-title">Historial</h1>
        <p className="page-sub">Entrenos de <PersonName profile={profile} /></p>
      </header>

      {sessions.length === 0 ? (
        <p className="empty">
          <strong>Aún no hay sesiones</strong>
          Abre un ejercicio y marca tu primera serie: el entreno aparecerá aquí con su fecha.
        </p>
      ) : (
        <div className="hist-weeks">
          {weeks.map(w => (
            <section key={w.start} className="hist-week" aria-labelledby={`semana-${w.start}`}>
              <h2 id={`semana-${w.start}`} className="hist-week-title">{w.label}</h2>
              <ul className="hist-list" aria-label={`Sesiones · ${w.label}`}>
              {w.items.map(s => {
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
                          {replacedDay(data, s) && <span className="tag">en vez de {replacedDay(data, s)!.name}</span>}
                          {s.source === 'legacy' && <span className="tag">Importada de la versión anterior</span>}
                          {s.source === 'app' && !s.finishedAt && <span className="tag tag-live">En curso</span>}
                        </span>
                      </span>
                      <span className="hist-stats mono">
                        <span>{sum.workingSets} series</span>
                        {sum.volume > 0 && <span>{fmtVolume(sum.volume)} kg</span>}
                        {s.source === 'app' && s.finishedAt && <span>{fmtDuration(s.startedAt, s.finishedAt)}</span>}
                        <ReactionChips sessionId={s.id} />
                      </span>
                      <Icon name="caret-right" className="hist-caret" />
                    </a>
                  </li>
                );
              })}
            </ul>
            </section>
          ))}
        </div>
      )}

      <ExerciseHistory profileId={profile.id} />
    </div>
  );
}
