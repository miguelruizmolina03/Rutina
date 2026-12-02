import { DAYS } from '../../domain/catalog';
import { exerciseProgress, findSession } from '../../domain/sessions';
import type { AppData } from '../../domain/types';
import { toHash } from '../../ui/useHashRoute';

interface Props {
  data: AppData;
  profileId: string;
  date: string;
  current: string;
}

export function DayPicker({ data, profileId, date, current }: Props) {
  return (
    <nav className="day-picker" aria-label="Días de la rutina">
      <ul>
        {DAYS.map((d, i) => {
          const s = findSession(data, profileId, d.id, date);
          const done = d.exercises.filter(e => exerciseProgress(data, s?.id, e).complete).length;
          return (
            <li key={d.id}>
              <a
                className={`day-pill plate-${d.plate}`}
                href={toHash({ tab: 'entreno', dayId: d.id })}
                aria-current={d.id === current ? 'page' : undefined}
                aria-label={`${d.name}, ${done} de ${d.exercises.length} hechos hoy`}
              >
                <span className="disc" aria-hidden="true">D{i + 1}</span>
                <span className="day-pill-name" aria-hidden="true">{d.name}</span>
                <span className="day-pill-count mono" aria-hidden="true">{done}/{d.exercises.length}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
