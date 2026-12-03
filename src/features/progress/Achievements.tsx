/* Rachas y logros, calculados de los entrenos. Cada logro dice qué desbloquea (colores y marcos). */
import { ACHIEVEMENTS, isUnlocked, profileStats, progressOf, sameUnlock, unlockText, type Unlock } from '../../domain/achievements';
import { SPECIAL_COLORS, personClass } from '../../domain/colors';
import { FRAMES } from '../../domain/frames';
import type { Profile } from '../../domain/types';
import { useData } from '../../state/useApp';
import { PersonName } from '../../ui/Avatar';
import { Frame } from '../../ui/Frame';
import { Icon } from '../../ui/Icon';

const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

function rewardsOf(u: Unlock): string[] {
  return [
    ...SPECIAL_COLORS.filter(c => sameUnlock(c.unlock, u)).map(c => `color ${c.label}`),
    ...FRAMES.filter(f => sameUnlock(f.unlock, u)).map(f => `marco ${f.label}`),
  ];
}

/** Racha de semanas y totales, con la foto y el marco de la persona. */
export function StreakCard({ profile, today }: { profile: Profile; today: string }) {
  const data = useData();
  const s = profileStats(data, profile.id, today);
  const weeks = (n: number) => (n === 1 ? '1 semana' : `${n} semanas`);
  return (
      <section className={`streak card ${personClass(profile.color)}`} aria-labelledby="streak-title">
        <Frame id={profile.frame ?? ''} profile={profile} />
        <div className="streak-main">
          <h2 id="streak-title" className="streak-title"><Icon name="flame" />Racha</h2>
          <p className="streak-value">
            <strong className="mono">{s.weekStreak}</strong>
            <span>{s.weekStreak === 1 ? 'semana seguida' : 'semanas seguidas'}</span>
          </p>
          <p className="streak-note">
            {s.thisWeek > 0
              ? `Esta semana: ${s.thisWeek} ${s.thisWeek === 1 ? 'entreno' : 'entrenos'}.`
              : s.weekStreak > 0 ? 'Entrena esta semana para no perderla.' : 'Entrena esta semana para empezar una.'}
            {s.bestWeekStreak > s.weekStreak && ` Tu mejor racha: ${weeks(s.bestWeekStreak)}.`}
          </p>
          <p className="streak-who"><PersonName profile={profile} /></p>
        </div>
        <ul className="streak-stats" aria-label="Totales">
          <li><strong className="mono">{thousands(s.sessions)}</strong><span>Entrenos</span></li>
          <li><strong className="mono">{thousands(s.sets)}</strong><span>Series</span></li>
          <li><strong className="mono">{thousands(s.days)}</strong><span>Días</span></li>
          <li><strong className="mono">{thousands(s.records)}</strong><span>Récords</span></li>
        </ul>
      </section>
  );
}

/** Lista de logros con su avance y lo que desbloquea cada uno. */
export function AchievementList({ profile, today }: { profile: Profile; today: string }) {
  const data = useData();
  const s = profileStats(data, profile.id, today);
  const done = ACHIEVEMENTS.filter(a => isUnlocked(a.unlock, s)).length;
  return (
      <section className="ach" aria-labelledby="ach-title">
        <h2 id="ach-title" className="section-title">Logros <span className="ach-count mono">{done}/{ACHIEVEMENTS.length}</span></h2>
        <ul className="ach-list">
          {ACHIEVEMENTS.map(a => {
            const ok = isUnlocked(a.unlock, s);
            const p = progressOf(a.unlock, s)!;
            const rewards = rewardsOf(a.unlock);
            return (
              <li key={a.id} className={`ach-item${ok ? ' is-done' : ''}`}>
                <span className="ach-badge" aria-hidden="true"><Icon name={ok ? 'trophy' : 'lock'} /></span>
                <span className="ach-text">
                  <strong className="ach-name">{a.title}<span className="sr-only">{ok ? ', conseguido' : ', pendiente'}</span></strong>
                  <span className="ach-how">{unlockText(a.unlock)}</span>
                  {!ok && (
                    <span className="ach-progress">
                      <span className="unlock-bar" aria-hidden="true"><span style={{ width: `${(p.value / p.target) * 100}%` }} /></span>
                      <span className="mono">{thousands(p.value)}/{thousands(p.target)}</span>
                    </span>
                  )}
                  {rewards.length > 0 && <span className="ach-reward"><Icon name="sparkle" />{ok ? 'Desbloqueado' : 'Desbloquea'}: {rewards.join(', ')}</span>}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="set-note">Los colores y marcos que desbloqueas se eligen en Ajustes › Personas. Las rachas cuentan semanas (de lunes a domingo) con al menos un entreno.</p>
      </section>
  );
}
