/* Gráfica por ejercicio: una línea con la evolución de una variante (peso máximo, 1RM estimado o volumen).
   Una sola serie: sin leyenda, el título la nombra. Los récords llevan un punto dorado.
   Al pasar el dedo o el ratón (o con las flechas) se ve el valor de cada sesión; debajo, la tabla. */
import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { DAYS, getExercise } from '../../domain/catalog';
import { exerciseSeries, type SeriesPoint } from '../../domain/records';
import { useData } from '../../state/useApp';
import { Icon } from '../../ui/Icon';
import { fmtDateShort, fmtKg, fmtVolume } from '../../ui/format';

type Metric = 'kg' | 'e1rm' | 'volume';
const METRICS: ReadonlyArray<{ id: Metric; label: string; title: string }> = [
  { id: 'kg', label: 'Peso máx.', title: 'Peso máximo por sesión' },
  { id: 'e1rm', label: '1RM est.', title: '1RM estimado por sesión' },
  { id: 'volume', label: 'Volumen', title: 'Volumen por sesión' },
];

const fmtValue = (m: Metric, v: number) => (m === 'volume' ? `${fmtVolume(v)} kg` : `${fmtKg(Math.round(v * 10) / 10)} kg`);

/** Marcas del eje redondas (1, 2, 2,5 o 5 × 10ⁿ). */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (max <= min) { const pad = Math.max(1, Math.abs(max) * 0.1); min -= pad; max += pad; }
  const raw = (max - min) / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * pow).find(s => s >= raw) ?? 10 * pow;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.001; v += step) ticks.push(Math.round(v * 1000) / 1000);
  if (ticks[ticks.length - 1]! < max) ticks.push(Math.round((ticks[ticks.length - 1]! + step) * 1000) / 1000);
  return ticks;
}

const W = 340;
const H = 190;
const PAD = { top: 14, right: 14, bottom: 26, left: 44 };

function Chart({ points, metric, title }: { points: SeriesPoint[]; metric: Metric; title: string }) {
  const [active, setActive] = useState<number | null>(null);
  const values = points.map(p => p[metric]);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const lo = ticks[0]!;
  const hi = ticks[ticks.length - 1]!;
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v: number) => PAD.top + ih - ((v - lo) / (hi - lo || 1)) * ih;
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[metric]).toFixed(1)}`).join('');
  const last = points.length - 1;
  const shown = active ?? null;

  function onMove(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    for (let i = 1; i < points.length; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    setActive(best);
  }
  function onKey(e: KeyboardEvent<SVGSVGElement>) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setActive(a => Math.max(0, Math.min(last, (a ?? last) + (e.key === 'ArrowRight' ? 1 : -1))));
    } else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(last); }
    else if (e.key === 'Escape') setActive(null);
  }

  const tip = shown !== null ? points[shown]! : null;
  // Sin salirse por los lados.
  const tipLeft = shown !== null ? Math.min(86, Math.max(14, (x(shown) / W) * 100)) : 0;

  return (
    <div className="chart">
      <svg
        className="chart-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${title}: de ${fmtValue(metric, values[0]!)} el ${fmtDateShort(points[0]!.date)} a ${fmtValue(metric, values[last]!)} el ${fmtDateShort(points[last]!.date)}. Usa las flechas para ver cada sesión.`}
        tabIndex={0}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
      >
        {ticks.map(t => (
          <g key={t} className="chart-grid">
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end">{metric === 'volume' ? fmtVolume(t) : fmtKg(t)}</text>
          </g>
        ))}
        <text className="chart-x" x={x(0)} y={H - 6} textAnchor={points.length === 1 ? 'middle' : 'start'}>{fmtDateShort(points[0]!.date)}</text>
        {points.length > 1 && <text className="chart-x" x={x(last)} y={H - 6} textAnchor="end">{fmtDateShort(points[last]!.date)}</text>}
        {shown !== null && <line className="chart-cross" x1={x(shown)} x2={x(shown)} y1={PAD.top} y2={PAD.top + ih} />}
        <path className="chart-line" d={path} />
        {points.map((p, i) => (p.record || i === last || i === shown) && (
          <circle
            key={p.sessionId}
            className={`chart-dot${p.record ? ' is-pr' : ''}${i === shown ? ' is-active' : ''}`}
            cx={x(i)} cy={y(p[metric])} r={i === shown ? 5.5 : 4.5}
          />
        ))}
      </svg>
      {tip && (
        <div className="chart-tip" style={{ left: `${tipLeft}%` }} aria-live="polite">
          <span className="chart-tip-date">{fmtDateShort(tip.date)}</span>
          <strong className="mono">{fmtValue(metric, tip[metric])}</strong>
          {tip.record && <span className="chart-tip-pr"><Icon name="trophy" />Récord</span>}
        </div>
      )}
    </div>
  );
}

export function ExerciseChart({ profileId }: { profileId: string }) {
  const data = useData();
  const ids = useId();
  // Por defecto, el último ejercicio que ha entrenado esta persona.
  const lastDone = useMemo(() => {
    const sessions = new Map(data.sessions.filter(s => s.profileId === profileId).map(s => [s.id, s]));
    let best: { ex: string; at: string } | null = null;
    for (const x of data.sets) {
      const s = sessions.get(x.sessionId);
      if (s && x.type === 'working' && (!best || s.date > best.at)) best = { ex: x.exerciseId, at: s.date };
    }
    return best?.ex ?? DAYS[0]!.exercises[0]!.id;
  }, [data, profileId]);
  const [picked, setPicked] = useState<string | null>(null);
  const [metric, setMetric] = useState<Metric>('kg');
  const [variantPick, setVariantPick] = useState<string | null>(null);
  const exerciseId = picked ?? lastDone;
  const ex = getExercise(exerciseId);
  if (!ex) return null;

  const withData = ex.variants
    .map(v => ({ v, points: exerciseSeries(data, profileId, ex.id, v.id) }))
    .filter(x => x.points.length > 0);
  const current = withData.find(x => x.v.id === variantPick) ?? withData.sort((a, b) => b.points.length - a.points.length)[0];
  const def = METRICS.find(m => m.id === metric)!;
  const points = current?.points ?? [];
  const first = points[0];
  const lastP = points[points.length - 1];
  const delta = first && lastP ? lastP[metric] - first[metric] : 0;

  return (
    <section className="ex-chart" aria-labelledby={`${ids}-t`}>
      <h2 id={`${ids}-t`} className="section-title">Por ejercicio</h2>
      <div className="ex-chart-controls">
        <label className="sr-only" htmlFor={`${ids}-ex`}>Ejercicio</label>
        <select id={`${ids}-ex`} className="text-input" value={exerciseId} onChange={e => { setPicked(e.target.value); setVariantPick(null); }}>
          {DAYS.map(d => (
            <optgroup key={d.id} label={d.name}>
              {d.exercises.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </optgroup>
          ))}
        </select>
        <fieldset className="choice choice-sm">
          <legend className="sr-only">Qué medir</legend>
          {METRICS.map(m => (
            <label key={m.id} className="choice-opt">
              <input type="radio" name={`${ids}-metric`} checked={metric === m.id} onChange={() => setMetric(m.id)} />
              <span>{m.label}</span>
            </label>
          ))}
        </fieldset>
      </div>
      {withData.length > 1 && (
        <fieldset className="choice choice-sm">
          <legend className="sr-only">Variante</legend>
          {withData.map(({ v }) => (
            <label key={v.id} className="choice-opt">
              <input type="radio" name={`${ids}-variant`} checked={current?.v.id === v.id} onChange={() => setVariantPick(v.id)} />
              <span>{v.name}</span>
            </label>
          ))}
        </fieldset>
      )}

      <div className="card ex-chart-card">
        {points.length === 0 ? (
          <p className="empty"><strong>Sin datos de {ex.name.toLowerCase()}</strong>Cuando lo entrenes, aquí verás cómo evoluciona.</p>
        ) : (
          <>
            <div className="ex-chart-head">
              <p className="ex-chart-title">{def.title}{ex.variants.length > 1 && current ? ` · ${current.v.name}` : ''}</p>
              <p className="ex-chart-value">
                <strong className="mono">{fmtValue(metric, lastP![metric])}</strong>
                {points.length > 1 && (
                  <span className={`ex-chart-delta ${delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : ''}`}>
                    {delta === 0 ? `Igual que el ${fmtDateShort(first!.date)}` : `${delta > 0 ? '+' : '−'}${fmtValue(metric, Math.abs(delta))} desde el ${fmtDateShort(first!.date)}`}
                  </span>
                )}
              </p>
            </div>
            {points.length === 1
              ? <p className="set-note">Solo hay una sesión. Con la siguiente empieza la línea.</p>
              : <Chart points={points} metric={metric} title={def.title} />}
            {points.some(p => p.record) && <p className="ex-chart-key"><span className="chart-key-dot" aria-hidden="true" />Sesión con récord</p>}
            <details className="ex-chart-table">
              <summary>Ver tabla</summary>
              <table className="exh-table">
                <thead><tr><th scope="col">Fecha</th><th scope="col">{def.label}</th><th scope="col"><span className="sr-only">Récord</span></th></tr></thead>
                <tbody>
                  {[...points].reverse().map(p => (
                    <tr key={p.sessionId}>
                      <td>{fmtDateShort(p.date)}</td>
                      <td className="mono">{fmtValue(metric, p[metric])}</td>
                      <td>{p.record && <span className="detail-pr" title="Récord"><Icon name="trophy" /><span className="sr-only">Récord</span></span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </div>
    </section>
  );
}
