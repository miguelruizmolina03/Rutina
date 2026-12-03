import { DAYS } from '../../domain/catalog';
import { dayMeta } from '../../domain/freeDay';
import { exerciseProgress, findSession } from '../../domain/sessions';
import type { AppData, DayPlan } from '../../domain/types';
import { toHash } from '../../ui/useHashRoute';

interface Props {
  data: AppData;
  profileId: string;
  date: string;
  current: string;
  /** Los días fijos tal y como quedan hoy (sin lo quitado para hoy). */
  days?: readonly DayPlan[];
  /** El día Libre con los ejercicios elegidos por esta persona. */
  freeDay: DayPlan;
}

export function DayPicker({ data, profileId, date, current, days = DAYS, freeDay }: Props) {
  return (
    <nav className="day-picker" aria-label="Días de la rutina">
      <ul>
        {[...days, freeDay].map(d => {
          const s = findSession(data, profileId, d.id, date);
          const done = d.exercises.filter(e => exerciseProgress(data, s?.id, e).complete).length;
          const meta = dayMeta(d.id)!;
          return (
            <li key={d.id}>
              <a
                className={`day-pill plate-${d.plate}`}
                href={toHash({ tab: 'entreno', dayId: d.id })}
                aria-current={d.id === current ? 'page' : undefined}
                aria-label={d.exercises.length ? `${d.name}, ${done} de ${d.exercises.length} hechos hoy` : `${d.name}, ${d.id === 'libre' ? 'sin ejercicios elegidos' : 'sin ejercicios hoy'}`}
              >
                <span className="disc" aria-hidden="true">{meta.disc}</span>
                <span className="day-pill-name" aria-hidden="true"><span className="day-long">{d.name}</span><span className="day-short">{meta.short}</span></span>
                {d.exercises.length > 0 && <span className="day-pill-count mono" aria-hidden="true">{done}/{d.exercises.length}</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
