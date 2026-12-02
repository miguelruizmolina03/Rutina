import type { MouseEvent } from 'react';
import { DAYS, getDay } from '../../domain/catalog';
import { findSession, initialDay, localDate, setsOfSession } from '../../domain/sessions';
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

/* Al abrir la ficha desde la lista se añade una entrada al historial; cerrarla vuelve atrás
   para que el botón «atrás» del móvil no la reabra. */
let openedFromList = false;

export function WorkoutScreen({ route }: { route: Extract<Route, { tab: 'entreno' }> }) {
  const data = useData();
  const profile = useActiveProfile();
  const now = useNow();
  const date = localDate(now);
  const day = (route.dayId && getDay(route.dayId)) || getDay(initialDay(data, profile.id, now)) || DAYS[0]!;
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
    if (openedFromList) { openedFromList = false; history.back(); }
    else navigate({ tab: 'entreno', dayId: day.id }, { replace: true });
  };

  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    openedFromList = true;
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

      <DayPicker data={data} profileId={profile.id} date={date} current={day.id} />

      {session?.finishedAt && sessionSets.length > 0 && <SessionSummary sessionId={session.id} />}

      <h2 className="sr-only">Ejercicios</h2>
      <ul className="ex-list">
        {day.exercises.map((e, i) => (
          <ExerciseCard key={e.id} data={data} day={day} ex={e} index={i} profileId={profile.id} session={session} date={date} onOpen={open} />
        ))}
      </ul>

      <SessionBar session={session} hasSets={sessionSets.length > 0} />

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
