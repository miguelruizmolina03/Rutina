import { getExercise, getVariant } from '../../domain/catalog';
import { bestSet, compareWithPrevious, sessionSummary, setsFor, type Trend } from '../../domain/sessions';
import { useData, useStore } from '../../state/useApp';
import { Icon, type IconName } from '../../ui/Icon';
import { fmtSet, fmtVolume } from '../../ui/format';
import { FigureTile } from '../../ui/FigureTile';

const TREND: Record<Trend, { icon: IconName; text: string }> = {
  up: { icon: 'arrow-up', text: 'mejor que la última vez' },
  down: { icon: 'arrow-down', text: 'peor que la última vez' },
  same: { icon: 'equals', text: 'igual que la última vez' },
  new: { icon: 'plus', text: 'primera vez' },
};

/* Cierre del entreno: lo hecho y cómo va respecto a la última vez. Sin confeti. */
export function SessionSummary({ sessionId, canReopen = true }: { sessionId: string; canReopen?: boolean }) {
  const store = useStore();
  const data = useData();
  const { exercises, workingSets, volume } = sessionSummary(data, sessionId);
  const trends = compareWithPrevious(data, sessionId);

  return (
    <section className="summary card" aria-labelledby={`sum-${sessionId}`}>
      <h2 id={`sum-${sessionId}`} className="summary-title">Entreno terminado</h2>
      <ul className="summary-stats" aria-label="Resumen">
        <li><strong className="mono">{exercises}</strong><span>Ejercicios</span></li>
        <li><strong className="mono">{workingSets}</strong><span>Series efectivas</span></li>
        <li><strong className="mono">{fmtVolume(volume)}<small> kg</small></strong><span>Volumen</span></li>
      </ul>
      <ul className="summary-list">
        {Object.entries(trends).map(([exerciseId, trend]) => {
          const ex = getExercise(exerciseId);
          const sets = setsFor(data, sessionId, exerciseId);
          const best = bestSet(sets);
          const variant = best && ex && ex.variants.length > 1 ? getVariant(exerciseId, best.variantId)?.name : undefined;
          const t = TREND[trend];
          return (
            <li key={exerciseId} className={`summary-row trend-${trend}`}>
              {best ? <FigureTile exerciseId={exerciseId} variantId={best.variantId} /> : <span />}
              <span className="summary-name">
                <span>{ex?.name ?? exerciseId}</span>
                {variant && <span className="summary-variant">{variant}</span>}
              </span>
              <span className="summary-best mono">{best ? fmtSet(best) : '–'}</span>
              <span className="summary-trend"><Icon name={t.icon} /><span className="sr-only">{t.text}</span></span>
            </li>
          );
        })}
      </ul>
      {canReopen && (
        <button type="button" className="btn btn-ghost" onClick={() => store.reopenSession(sessionId)}>
          <Icon name="arrow-counter-clockwise" />Reabrir entreno
        </button>
      )}
    </section>
  );
}
