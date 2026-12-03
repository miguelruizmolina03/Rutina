import { exerciseProgress } from '../../domain/sessions';
import { fromLocalDate } from '../../domain/sessions';
import type { AppData } from '../../domain/types';
import type { DatePlan } from '../../domain/plan';
import { Icon } from '../../ui/Icon';
import { toHash } from '../../ui/useHashRoute';

const LETTER = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

interface Props { data: AppData; plans: DatePlan[]; current: string }

/* La semana de lunes a domingo: qué toca cada día, lo hecho y si está bloqueado. */
export function WeekStrip({ data, plans, current }: Props) {
  return (
    <nav className="week-strip" aria-label="Esta semana">
      <ol>
        {plans.map(p => {
          const d = fromLocalDate(p.date);
          const total = p.day?.exercises.length ?? 0;
          const complete = p.day ? p.day.exercises.filter(e => exerciseProgress(data, p.session?.id, e).complete).length : 0;
          const label = p.kind === 'libre' ? 'Libre' : p.kind === 'routine' ? p.day!.name.slice(0, 3) : '—';
          const plate = p.kind === 'libre' ? 'g' : p.day?.plate ?? 'none';
          const state = p.status === 'past' ? 'bloqueado' : p.status === 'today' ? 'hoy' : 'próximo';
          const long = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' });
          return (
            <li key={p.date}>
              <a
                className={`week-day plate-${plate} is-${p.status}${p.kind === 'rest' ? ' is-rest' : ''}`}
                href={toHash({ tab: 'entreno', dayId: p.date })}
                aria-current={p.date === current ? 'page' : undefined}
                aria-label={`${long}: ${p.kind === 'rest' ? 'descanso' : p.kind === 'libre' ? 'Libre' : p.day!.name}${total ? `, ${complete} de ${total}` : ''}, ${state}`}
              >
                <span className="week-letter" aria-hidden="true">{LETTER[d.getDay()]}</span>
                <span className="week-num mono" aria-hidden="true">{d.getDate()}</span>
                <span className="week-kind" aria-hidden="true">{label}</span>
                <span className="week-mark" aria-hidden="true">
                  {p.status === 'past'
                    ? (p.done.length ? <Icon name="check" /> : <Icon name="lock" />)
                    : total ? <span className="mono">{complete}/{total}</span> : null}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
