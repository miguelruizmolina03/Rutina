import type { MouseEvent } from 'react';
import { getVariant } from '../../domain/catalog';
import { bestSet, exerciseProgress, lastPerformance, preferredVariant } from '../../domain/sessions';
import type { AppData, DayPlan, Exercise, Session } from '../../domain/types';
import { Figure } from '../../ui/Figure';
import { chosenVariant, useVariantChoices } from '../../state/variantChoice';
import { Icon } from '../../ui/Icon';
import { fmtSet, fmtTarget } from '../../ui/format';
import { toHash } from '../../ui/useHashRoute';

interface Props {
  data: AppData;
  day: DayPlan;
  ex: Exercise;
  index: number;
  profileId: string;
  session: Session | undefined;
  date: string;
  onOpen(e: MouseEvent<HTMLAnchorElement>): void;
}

export function ExerciseCard({ data, day, ex, index, profileId, session, date, onOpen }: Props) {
  useVariantChoices();
  const chosen = chosenVariant(profileId, ex.id, date);
  const variantId = chosen && ex.variants.some(v => v.id === chosen) ? chosen : preferredVariant(data, profileId, ex, session?.id);
  const variant = getVariant(ex.id, variantId) ?? ex.variants[0]!;
  const { working, target, complete } = exerciseProgress(data, session?.id, ex);
  const best = bestSet(lastPerformance(data, profileId, ex.id, variantId, date));

  return (
    <li>
      <a
        className={`ex-card plate-${day.plate}${complete ? ' is-done' : ''}`}
        href={toHash({ tab: 'entreno', dayId: day.id, exerciseId: ex.id })}
        onClick={onOpen}
      >
        <span className="ex-fig"><Figure fig={variant.fig} still={complete} offset={index} /></span>
        <span className="ex-body">
          <span className="ex-name">
            {ex.name}
            {ex.isNew && <span className="badge-new">Nuevo</span>}
          </span>
          <span className="ex-meta">
            {ex.variants.length > 1 && <>{variant.name}<span aria-hidden="true"> · </span></>}
            <span className="mono">{fmtTarget(ex.target)}</span>
          </span>
          <span className="ex-last">
            {best ? <>Última vez <span className="mono">{fmtSet(best)}</span></> : 'Sin registros'}
          </span>
        </span>
        <span className="ex-prog" aria-label={complete ? 'Completo' : `${working} de ${target} series efectivas`}>
          {complete
            ? <span className="ex-done"><Icon name="check" /></span>
            : <>
                <span className="mono ex-count" aria-hidden="true">{working}/{target}</span>
                <span className="pips" aria-hidden="true">
                  {Array.from({ length: target }, (_, i) => <i key={i} className={i < working ? 'on' : undefined} />)}
                </span>
              </>}
        </span>
      </a>
    </li>
  );
}
