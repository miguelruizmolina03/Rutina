import { fromLocalDate, localDate, weekdayDay } from '../../domain/sessions';
import { toggleFreeDate, useFreeDates } from '../../state/freeDay';

const WEEKDAY = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/* Los próximos siete días: en cuáles se hace el Libre en lugar de la rutina que toque. */
export function FreeDaysPicker({ profileId, today }: { profileId: string; today: Date }) {
  const assigned = useFreeDates(profileId);
  const todayStr = localDate(today);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i, 12);
    return localDate(d);
  });

  return (
    <fieldset className="free-days">
      <legend className="field-label">Qué días haces el Libre</legend>
      <ul>
        {days.map((date, i) => {
          const d = fromLocalDate(date);
          const replaces = weekdayDay(date);
          const on = assigned.includes(date);
          const label = i === 0 ? 'Hoy' : WEEKDAY[d.getDay()];
          return (
            <li key={date}>
              <button
                type="button"
                className="free-day-chip"
                aria-pressed={on}
                aria-label={`${i === 0 ? 'Hoy' : d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })}${replaces ? `, en lugar de ${replaces.name}` : ''}`}
                onClick={() => toggleFreeDate(profileId, date, todayStr)}
              >
                <span className="free-day-label">{label}</span>
                <span className="free-day-num mono">{d.getDate()}</span>
                <span className="free-day-sub">{replaces ? `por ${replaces.name.slice(0, 3)}` : '—'}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="set-note">Ese día la app abre en Libre. La rutina que tocaba se salta y el siguiente día sigue lo normal.</p>
    </fieldset>
  );
}
