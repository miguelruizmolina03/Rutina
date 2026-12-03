import { useState } from 'react';
import { DAYS, getExercise } from '../../domain/catalog';
import { bestSet, sessionsOf, setsFor } from '../../domain/sessions';
import { useData } from '../../state/useApp';
import { fmtDateShort, fmtSet } from '../../ui/format';
import { FigureTile } from '../../ui/FigureTile';

/* Últimas sesiones de un ejercicio, separadas por variante (los kilos de cada variante no son comparables). */
export function ExerciseHistory({ profileId }: { profileId: string }) {
  const data = useData();
  const [exerciseId, setExerciseId] = useState(DAYS[0]!.exercises[0]!.id);
  const ex = getExercise(exerciseId);
  if (!ex) return null;

  const rows = sessionsOf(data, profileId).flatMap(s => {
    const sets = setsFor(data, s.id, exerciseId);
    if (!sets.length) return [];
    return [...new Set(sets.map(x => x.variantId))].map(variantId => {
      const mine = sets.filter(x => x.variantId === variantId);
      return { key: `${s.id}-${variantId}`, date: s.date, variantId, best: bestSet(mine), working: mine.filter(x => x.type === 'working').length };
    });
  });

  return (
    <section className="ex-history" aria-labelledby="exh-title">
      <h2 id="exh-title" className="section-title">Por ejercicio</h2>
      <label className="field-label" htmlFor="exh-select">Ejercicio</label>
      <select id="exh-select" className="text-input" value={exerciseId} onChange={e => setExerciseId(e.target.value)}>
        {DAYS.map(d => (
          <optgroup key={d.id} label={d.name}>
            {d.exercises.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </optgroup>
        ))}
      </select>
      {ex.variants.map(v => {
        const list = rows.filter(r => r.variantId === v.id).slice(0, 8);
        if (!list.length && ex.variants.length > 1) return null;
        return (
          <div key={v.id} className="exh-variant">
            <div className="exh-variant-head">
              <FigureTile exerciseId={ex.id} variantId={v.id} />
              {ex.variants.length > 1 ? <h3 className="exh-variant-name">{v.name}</h3> : <h3 className="exh-variant-name">{ex.name}</h3>}
            </div>
            {list.length === 0 ? (
              <p className="exh-empty">Todavía no hay series de este ejercicio.</p>
            ) : (
              <table className="exh-table">
                <thead><tr><th scope="col">Fecha</th><th scope="col">Mejor serie</th><th scope="col">Efectivas</th></tr></thead>
                <tbody>
                  {list.map(r => (
                    <tr key={r.key}>
                      <td>{fmtDateShort(r.date)}</td>
                      <td className="mono">{r.best ? fmtSet(r.best) : '–'}</td>
                      <td className="mono">{r.working}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        );
      })}
      {ex.variants.length > 1 && rows.length === 0 && <p className="exh-empty">Todavía no hay series de este ejercicio.</p>}
    </section>
  );
}
