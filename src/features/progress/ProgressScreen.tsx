import { useState } from 'react';
import { getExercise, getVariant } from '../../domain/catalog';
import { exercisesFor, level, MUSCLES, muscleStats, WEEK_TARGET, type MuscleId } from '../../domain/muscles';
import { localDate } from '../../domain/sessions';
import { addDays, weekStart } from '../../domain/week';
import { useActiveProfile, useData } from '../../state/useApp';
import { FigureTile } from '../../ui/FigureTile';
import { fmtDateLong, fmtDateShort, fmtKg, fmtSet } from '../../ui/format';
import { useNow } from '../../ui/useNow';
import { AchievementList, StreakCard } from './Achievements';
import { BodyMap } from './BodyMap';
import { ExerciseChart } from './ExerciseChart';
import './progress.css';
import { PersonName } from '../../ui/Avatar';

type Period = 'week' | '4weeks';
const ORDER = Object.keys(MUSCLES) as MuscleId[];
const num = (n: number) => fmtKg(n); // coma decimal: 7,5

/* Dashboard: mapa de músculos coloreado por series efectivas, con el detalle del músculo elegido. */
export function ProgressScreen() {
  const data = useData();
  const profile = useActiveProfile();
  const now = useNow();
  const today = localDate(now);
  const [period, setPeriod] = useState<Period>('week');
  const [selected, setSelected] = useState<MuscleId>('pecho');
  const [hoverBar, setHoverBar] = useState<number | null>(null);
  const stats = muscleStats(data, profile.id, today);
  const value = (id: MuscleId) => (period === 'week' ? stats[id].thisWeek : stats[id].last4);
  const levels = Object.fromEntries(ORDER.map(id => [id, level(value(id), period)])) as Record<MuscleId, 0 | 1 | 2 | 3>;
  const labels = Object.fromEntries(ORDER.map(id => [id, `${MUSCLES[id]}: ${num(value(id))} series`])) as Record<MuscleId, string>;
  const st = stats[selected];
  const target = period === 'week' ? `${WEEK_TARGET.min}-${WEEK_TARGET.max}` : `${WEEK_TARGET.min * 4}-${WEEK_TARGET.max * 4}`;
  const max = Math.max(WEEK_TARGET.max + 4, ...st.weekly);
  const starts = st.weekly.map((_, i) => addDays(weekStart(today), -7 * (st.weekly.length - 1 - i)));
  const exs = exercisesFor(selected);
  const status = ['Sin trabajar', 'Por debajo del objetivo', 'En el objetivo', 'Por encima del objetivo'][levels[selected]];

  return (
    <div className="progress">
      <header className="page-head">
        <h1 className="page-title">Progreso</h1>
        <p className="page-sub">Racha, músculos, ejercicios y logros · <PersonName profile={profile} /></p>
      </header>

      <StreakCard profile={profile} today={today} />

      <div className="pg-controls">
        <fieldset className="choice">
          <legend className="sr-only">Periodo</legend>
          {([['week', 'Esta semana'], ['4weeks', 'Últimas 4 semanas']] as const).map(([id, label]) => (
            <label key={id} className="choice-opt">
              <input type="radio" name="periodo" checked={period === id} onChange={() => setPeriod(id)} />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <ul className="pg-legend" aria-label="Leyenda">
          <li><i className="lv-0" />Sin trabajar</li>
          <li><i className="lv-1" />Bajo</li>
          <li><i className="lv-2" />Objetivo {target}</li>
          <li><i className="lv-3" />Por encima</li>
        </ul>
      </div>

      <div className="pg-grid">
        <div className="pg-map card">
          <BodyMap levels={levels} labels={labels} selected={selected} onSelect={setSelected} />
        </div>

        <section className="pg-panel card" aria-live="polite" aria-labelledby="pg-name">
          <div className="pg-head">
            <h2 id="pg-name" className="section-title">{st.name}</h2>
            <span className={`pg-status lv-${levels[selected]}`}>{status}</span>
          </div>
          <ul className="pg-stats" aria-label="Datos">
            <li><strong className="mono">{num(st.thisWeek)}<small> / {WEEK_TARGET.min}-{WEEK_TARGET.max}</small></strong><span>Esta semana</span></li>
            <li><strong className="mono">{num(st.last4)}</strong><span>4 semanas</span></li>
            <li><strong>{st.lastDate ? fmtDateShort(st.lastDate) : '—'}</strong><span>Último entreno</span></li>
          </ul>

          <h3 className="pg-sub">Series por semana</h3>
          <div className="pg-chart" role="img" aria-label={`Series por semana, de la más antigua a esta: ${st.weekly.map(num).join(', ')}`}>
            <span className="pg-band" style={{ bottom: `${(WEEK_TARGET.min / max) * 100}%`, height: `${((WEEK_TARGET.max - WEEK_TARGET.min) / max) * 100}%` }} aria-hidden="true" />
            {st.weekly.map((v, i) => (
              <span
                key={i}
                className={`pg-bar${i === st.weekly.length - 1 ? ' is-now' : ''}`}
                onMouseEnter={() => setHoverBar(i)}
                onMouseLeave={() => setHoverBar(null)}
                onClick={() => setHoverBar(hoverBar === i ? null : i)}
              >
                <span className="pg-bar-fill" style={{ height: `${Math.max(v > 0 ? 3 : 0, (v / max) * 100)}%` }} />
                {hoverBar === i && <span className="pg-tip" role="tooltip">{fmtDateShort(starts[i]!)} · {num(v)} series</span>}
              </span>
            ))}
          </div>
          <p className="pg-axis"><span>{fmtDateShort(starts[0]!)}</span><span>Esta semana</span></p>

          <h3 className="pg-sub">Ejercicios que lo trabajan</h3>
          {exs.length === 0 ? (
            <p className="set-note">Ningún ejercicio de la rutina lo trabaja todavía.</p>
          ) : (
            <ul className="pg-ex">
              {exs.map(ex => {
                const best = st.best.find(b => b.exerciseId === ex.id)?.set;
                return (
                  <li key={ex.id}>
                    <FigureTile exerciseId={ex.id} variantId={best?.variantId ?? ex.variants[0]!.id} />
                    <span className="pg-ex-text">
                      <span className="pg-ex-name">{getExercise(ex.id)?.name}</span>
                      <span className="pg-ex-meta">{best ? <>Mejor: <span className="mono">{fmtSet(best)}</span>{ex.variants.length > 1 ? ` · ${getVariant(ex.id, best.variantId)?.name}` : ''}</> : 'Sin registros'}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {st.lastDate && <p className="set-note">Último entreno de {st.name.toLowerCase()}: {fmtDateLong(st.lastDate)}.</p>}
        </section>
      </div>

      <section className="pg-all" aria-labelledby="pg-all-title">
        <h2 id="pg-all-title" className="section-title">Todos los músculos</h2>
        <ul>
          {ORDER.map(id => (
            <li key={id}>
              <button type="button" className={`pg-row${id === selected ? ' is-selected' : ''}`} aria-pressed={id === selected} onClick={() => setSelected(id)}>
                <span className="pg-row-name">{MUSCLES[id]}</span>
                <span className="pg-row-bar" aria-hidden="true"><span className={`lv-${levels[id]}`} style={{ width: `${Math.min(100, (value(id) / (WEEK_TARGET.max * (period === 'week' ? 1 : 4))) * 100)}%` }} /></span>
                <span className="pg-row-val mono">{num(value(id))}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="set-note">Cada serie efectiva cuenta 1 para el músculo principal del ejercicio y 0,5 para los secundarios. Objetivo orientativo: {WEEK_TARGET.min}-{WEEK_TARGET.max} series por músculo y semana.</p>
      </section>

      <ExerciseChart profileId={profile.id} />

      <AchievementList profile={profile} today={today} />
    </div>
  );
}
