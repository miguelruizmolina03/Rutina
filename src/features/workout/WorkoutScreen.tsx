import { useRef, useState, type MouseEvent } from 'react';
import { DAYS, getDay } from '../../domain/catalog';
import { FREE_DAY_ID, freeDayPlan, isFreeDay } from '../../domain/freeDay';
import { setFreeDayExercises, toggleFreeDate, useFreeDates, useFreeDayExercises } from '../../state/freeDay';
import { FreeDaysPicker } from './FreeDaysPicker';
import { Icon } from '../../ui/Icon';
import { FreeDayEditor } from './FreeDayEditor';
import { findSession, initialDay, localDate, setsOfSession, weekdayDay } from '../../domain/sessions';
import { useActiveProfile, useData } from '../../state/useApp';
import { fmtDateLong, fmtDuration } from '../../ui/format';
import { useNow } from '../../ui/useNow';
import { navigate, type Route } from '../../ui/useHashRoute';
import { DayPicker } from './DayPicker';
import { ExerciseCard } from './ExerciseCard';
import { ExerciseSheet } from './ExerciseSheet';
import { SessionBar } from './SessionBar';
import { SessionSummary } from './SessionSummary';
import './workout.css';

export function WorkoutScreen({ route }: { route: Extract<Route, { tab: 'entreno' }> }) {
  const data = useData();
  const profile = useActiveProfile();
  const now = useNow();
  const date = localDate(now);
  const chosen = useFreeDayExercises(profile.id);
  const [editingFree, setEditingFree] = useState(false);
  // Al abrir la ficha desde la lista se añade una entrada al historial; cerrarla vuelve atrás
  // para que el botón «atrás» del móvil no la reabra.
  const openedFromList = useRef(false);
  // Libre: lo elegido más lo que ya tenga series hoy (por si se quitó de la lista o viene de otro móvil).
  const freeSession = findSession(data, profile.id, FREE_DAY_ID, date);
  const freeDone = freeSession ? [...new Set(setsOfSession(data, freeSession.id).map(x => x.exerciseId))] : [];
  const freeDay = freeDayPlan([...chosen, ...freeDone]);
  const assignedDates = useFreeDates(profile.id);
  const wanted = route.dayId ?? initialDay(data, profile.id, now, assignedDates);
  const freeToday = assignedDates.includes(date);
  const todaysRoutine = weekdayDay(date);
  const day = isFreeDay(wanted) ? freeDay : getDay(wanted) ?? DAYS[0]!;
  const session = findSession(data, profile.id, day.id, date);
  const sessionSets = session ? setsOfSession(data, session.id) : [];
  const exIndex = route.exerciseId ? day.exercises.findIndex(e => e.id === route.exerciseId) : -1;
  const ex = day.exercises[exIndex];

  const status = !session || sessionSets.length === 0
    ? 'Sin empezar'
    : session.finishedAt
      ? `Terminado · ${fmtDuration(session.startedAt, session.finishedAt)}`
      : `En curso · ${fmtDuration(session.startedAt, now.toISOString())}`;

  const close = () => {
    if (openedFromList.current) { openedFromList.current = false; history.back(); }
    else navigate({ tab: 'entreno', dayId: day.id }, { replace: true });
  };

  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    openedFromList.current = true;
  };

  return (
    <div className={`workout plate-${day.plate}`}>
      <header className="day-head">
        <h1 className="day-title">{day.name}</h1>
        <p className="day-focus">{day.focus}</p>
        <p className="day-meta">
          <span className="day-date">{fmtDateLong(date)}</span>
          <span className={`day-status${session && !session.finishedAt && sessionSets.length ? ' is-live' : ''}`}>{status}</span>
        </p>
      </header>

      <DayPicker data={data} profileId={profile.id} date={date} current={day.id} freeDay={freeDay} />

      {isFreeDay(day.id) && freeToday && (
        <p className="free-today" role="status">
          <Icon name="calendar-blank" />
          <span>{todaysRoutine ? <>Hoy haces el Libre en lugar de <strong>{todaysRoutine.name}</strong>.</> : 'Hoy haces el Libre.'}</span>
          <button
            type="button"
            className="btn free-today-action"
            onClick={() => {
              toggleFreeDate(profile.id, date, date);
              if (todaysRoutine) navigate({ tab: 'entreno', dayId: todaysRoutine.id });
            }}
          >
            {todaysRoutine ? `Volver a ${todaysRoutine.name}` : 'Quitar'}
          </button>
        </p>
      )}

      {!isFreeDay(day.id) && !freeToday && sessionSets.length === 0 && (
        <div className="free-bar">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => { toggleFreeDate(profile.id, date, date); navigate({ tab: 'entreno', dayId: FREE_DAY_ID }); }}
          >
            <Icon name="calendar-blank" />Hoy hago el Libre
          </button>
        </div>
      )}

      {isFreeDay(day.id) && !freeToday && (
        <div className="free-bar">
          <button type="button" className="btn" onClick={() => toggleFreeDate(profile.id, date, date)}>
            <Icon name="calendar-blank" />Hacer el Libre hoy{todaysRoutine ? ` (en vez de ${todaysRoutine.name})` : ''}
          </button>
        </div>
      )}

      {isFreeDay(day.id) && (
        day.exercises.length === 0 ? (
          <div className="empty free-empty">
            <strong>Monta tu entreno</strong>
            Elige ejercicios de cualquiera de los tres días. La lista se guarda en este móvil para la próxima vez.
            <button type="button" className="btn btn-primary" onClick={() => setEditingFree(true)}><Icon name="plus" />Elegir ejercicios</button>
          </div>
        ) : (
          <div className="free-bar">
            <button type="button" className="btn" onClick={() => setEditingFree(true)}><Icon name="pencil-simple" />Editar ejercicios</button>
          </div>
        )
      )}

      {session?.finishedAt && sessionSets.length > 0 && <SessionSummary sessionId={session.id} />}

      <h2 className="sr-only">Ejercicios</h2>
      <ul className="ex-list">
        {day.exercises.map((e, i) => (
          <ExerciseCard key={e.id} data={data} day={day} ex={e} index={i} profileId={profile.id} session={session} date={date} onOpen={open} />
        ))}
      </ul>

      <SessionBar session={session} hasSets={sessionSets.length > 0} />

      {isFreeDay(day.id) && <FreeDaysPicker profileId={profile.id} today={now} />}

      {editingFree && (
        <FreeDayEditor
          selected={chosen}
          locked={freeDone}
          onSave={ids => { setFreeDayExercises(profile.id, ids); setEditingFree(false); }}
          onClose={() => setEditingFree(false)}
        />
      )}

      {ex && (
        <ExerciseSheet
          key={`${profile.id}-${ex.id}`}
          day={day}
          ex={ex}
          profileId={profile.id}
          today={now}
          prev={day.exercises[exIndex - 1]}
          next={day.exercises[exIndex + 1]}
          onClose={close}
          onGo={id => navigate({ tab: 'entreno', dayId: day.id, exerciseId: id }, { replace: true })}
        />
      )}
    </div>
  );
}
