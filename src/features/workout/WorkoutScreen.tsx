import { useRef, useState, type MouseEvent } from 'react';
import { DAYS } from '../../domain/catalog';
import { FREE_DAY_ID } from '../../domain/freeDay';
import { planForDate, routineById } from '../../domain/plan';
import { fromLocalDate, localDate, setsOfSession } from '../../domain/sessions';
import { isDate, weekDates, weekStart } from '../../domain/week';
import { getDayEdit, updateDayEdit, useDayPlans } from '../../state/dayPlans';
import { useActiveProfile, useData } from '../../state/useApp';
import { useCanEdit } from '../../state/useSync';
import { PersonName } from '../../ui/Avatar';
import { Icon } from '../../ui/Icon';
import { fmtDateLong, fmtDuration } from '../../ui/format';
import { useNow } from '../../ui/useNow';
import { navigate, toHash, type Route } from '../../ui/useHashRoute';
import { ExerciseCard } from './ExerciseCard';
import { ExerciseSheet } from './ExerciseSheet';
import { FreeDayEditor } from './FreeDayEditor';
import { SessionBar } from './SessionBar';
import { SessionSummary } from './SessionSummary';
import { WeekStrip } from './WeekStrip';
import './workout.css';

/** Fecha que se ve: la del enlace, la de esa rutina esta semana (enlaces antiguos) o hoy. */
function resolveDate(param: string | undefined, today: string): string {
  if (isDate(param)) return param;
  const routine = param ? routineById(param) : undefined;
  if (routine) return weekDates(today)[routine.weekday - 1]!;
  return today;
}

export function WorkoutScreen({ route }: { route: Extract<Route, { tab: 'entreno' }> }) {
  const data = useData();
  const profile = useActiveProfile();
  const now = useNow();
  const today = localDate(now);
  useDayPlans();
  const [editing, setEditing] = useState(false);
  // Al abrir la ficha desde la lista se añade una entrada al historial; cerrarla vuelve atrás
  // para que el botón «atrás» del móvil no la reabra.
  const openedFromList = useRef(false);

  const week = weekDates(today);
  const plans = week.map(d => planForDate(data, profile.id, d, today, getDayEdit(profile.id, d)));
  const date = resolveDate(route.dayId, today);
  const plan = plans.find(p => p.date === date) ?? planForDate(data, profile.id, date, today, getDayEdit(profile.id, date));
  const { day, session, routine } = plan;
  const mine = useCanEdit(profile.id);
  // Solo se apunta el día de hoy y solo en lo propio: lo de las demás cuentas se ve pero no se cambia.
  const editable = plan.status === 'today' && mine;
  const sessionSets = session ? setsOfSession(data, session.id) : [];
  const edit = getDayEdit(profile.id, date);
  const change = (patch: Parameters<typeof updateDayEdit>[2]) => updateDayEdit(profile.id, date, patch, weekStart(today));
  const exIndex = day && route.exerciseId ? day.exercises.findIndex(e => e.id === route.exerciseId) : -1;
  const ex = day?.exercises[exIndex];

  const status = plan.status === 'past'
    ? 'Bloqueado'
    : plan.status === 'future'
      ? 'Próximamente'
      : !session || sessionSets.length === 0
        ? 'Sin empezar'
        : session.finishedAt
          ? `Terminado · ${fmtDuration(session.startedAt, session.finishedAt)}`
          : `En curso · ${fmtDuration(session.startedAt, now.toISOString())}`;

  const title = plan.kind === 'rest' ? 'Descanso' : day!.name;
  const focus = plan.kind === 'rest'
    ? 'Día sin rutina'
    : plan.kind === 'libre' && routine ? `En lugar de ${routine.name} · ${day!.focus}` : day!.focus;

  const close = () => {
    if (openedFromList.current) { openedFromList.current = false; history.back(); }
    else navigate({ tab: 'entreno', dayId: date }, { replace: true });
  };
  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    openedFromList.current = true;
  };

  // Editor de hoy: Libre (todos los días) o la rutina con su día primero para quitar y añadir.
  const editorDays = plan.kind === 'routine' && routine ? [routine, ...DAYS.filter(d => d.id !== routine.id)] : DAYS;
  const saveEditor = (ids: string[]) => {
    if (plan.kind === 'libre') change({ libreIds: ids });
    else if (routine) {
      const routineIds = routine.exercises.map(e => e.id);
      change({ added: ids.filter(id => !routineIds.includes(id)), removed: routineIds.filter(id => !ids.includes(id)) });
    }
    setEditing(false);
  };
  const removedNames = routine && plan.kind === 'routine'
    ? routine.exercises.filter(e => !day!.exercises.some(x => x.id === e.id)).map(e => e.name) : [];
  const addedNames = routine && plan.kind === 'routine'
    ? day!.exercises.filter(e => !routine.exercises.some(x => x.id === e.id)).map(e => e.name) : [];

  return (
    <div className={`workout plate-${plan.kind === 'libre' ? 'g' : day?.plate ?? 'g'}`}>
      <header className="day-head">
        <h1 className="day-title">{title}</h1>
        <p className="day-focus">{focus}</p>
        <p className="day-meta">
          <span className="day-date">{fmtDateLong(date)}</span>
          <span className={`day-status${plan.status === 'past' ? ' is-locked' : ''}${editable && session && !session.finishedAt && sessionSets.length ? ' is-live' : ''}`}>
            {plan.status === 'past' && <Icon name="lock" />}{status}
          </span>
        </p>
      </header>

      <WeekStrip data={data} plans={plans} current={date} />

      {!mine && (
        <p className="day-note"><Icon name="lock" />Estás viendo a <PersonName profile={profile} />. Solo su cuenta puede apuntar y cambiar sus series.</p>
      )}
      {mine && plan.status === 'past' && (
        <p className="day-note">
          Este día ya pasó y no se puede cambiar aquí.
          {session && sessionSets.length > 0 && <> Para corregir algo, <a href={toHash({ tab: 'historial', sessionId: session.id })}>ábrelo en el Historial</a>.</>}
        </p>
      )}
      {plan.status === 'future' && plan.kind !== 'rest' && <p className="day-note">Se podrá apuntar ese día.</p>}

      {editable && plan.kind === 'libre' && routine && sessionSets.length === 0 && (
        <p className="free-today" role="status">
          <Icon name="calendar-blank" />
          <span>Hoy haces un Libre en lugar de <strong>{routine.name}</strong>.</span>
          <button type="button" className="btn free-today-action" onClick={() => change({ libre: false })}>Volver a {routine.name}</button>
        </p>
      )}

      {editable && plan.kind !== 'rest' && !session?.finishedAt && (
        <div className="free-bar">
          {(plan.kind === 'routine' || day!.exercises.length > 0) && (
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
              <Icon name="pencil-simple" />{plan.kind === 'libre' ? 'Editar ejercicios' : 'Editar ejercicios de hoy'}
            </button>
          )}
          {plan.kind === 'routine' && sessionSets.length === 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => change({ libre: true })}>
              <Icon name="calendar-blank" />Hoy hago un Libre
            </button>
          )}
        </div>
      )}

      {plan.kind === 'routine' && (removedNames.length > 0 || addedNames.length > 0) && (
        <p className="day-skipped">
          <span>
            {addedNames.length > 0 && <>Añadido hoy: {addedNames.join(', ')}. </>}
            {removedNames.length > 0 && <>Quitado hoy: {removedNames.join(', ')}.</>}
          </span>
          {editable && !session?.finishedAt && (
            <button type="button" className="btn btn-ghost day-skipped-undo" onClick={() => change({ added: [], removed: [] })}>
              Volver a la rutina
            </button>
          )}
        </p>
      )}

      {plan.kind === 'rest' && (
        <div className="empty free-empty">
          <strong>{editable ? 'Hoy no toca rutina' : 'Descanso'}</strong>
          {editable ? 'Si te apetece entrenar, monta un Libre con ejercicios de cualquier día.' : plan.status === 'past' ? 'Ese día no hubo entreno.' : 'Este día no tiene rutina.'}
          {editable && (
            <button type="button" className="btn btn-primary" onClick={() => { change({ libre: true }); setEditing(true); }}>
              <Icon name="plus" />Añadir un Libre hoy
            </button>
          )}
        </div>
      )}

      {plan.kind === 'libre' && day!.exercises.length === 0 && (
        <div className="empty free-empty">
          <strong>{editable ? 'Monta tu Libre' : 'Libre sin ejercicios'}</strong>
          {editable ? 'Elige ejercicios de cualquiera de los tres días.' : 'No se apuntó nada.'}
          {editable && <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}><Icon name="plus" />Elegir ejercicios</button>}
        </div>
      )}

      {plan.kind === 'routine' && day!.exercises.length === 0 && (
        <p className="empty free-empty"><strong>Hoy no hay ejercicios</strong>Los has quitado todos de este entreno.</p>
      )}

      {session?.finishedAt && sessionSets.length > 0 && <SessionSummary sessionId={session.id} canReopen={editable} />}

      {day && (
        <>
          <h2 className="sr-only">Ejercicios</h2>
          <ul className="ex-list">
            {day.exercises.map((e, i) => (
              <ExerciseCard key={e.id} data={data} day={day} ex={e} index={i} profileId={profile.id} session={session} date={date} onOpen={open} />
            ))}
          </ul>
        </>
      )}

      {editable && <SessionBar session={session} hasSets={sessionSets.length > 0} />}

      {editing && day && (
        <FreeDayEditor
          days={editorDays}
          plate={plan.kind === 'libre' ? 'g' : day.plate}
          title={plan.kind === 'libre' ? 'Ejercicios del Libre de hoy' : `Ejercicios de hoy · ${day.name}`}
          intro={plan.kind === 'libre'
            ? 'Elige cualquiera de los tres días, cada uno con sus series y repeticiones de siempre.'
            : 'Quita los que no vayas a hacer o añade otros de cualquier día. Solo cambia el entreno de hoy.'}
          selected={plan.kind === 'libre' ? edit.libreIds : day.exercises.map(e => e.id)}
          locked={plan.done}
          onSave={saveEditor}
          onClose={() => setEditing(false)}
        />
      )}

      {ex && day && (
        <ExerciseSheet
          key={`${profile.id}-${date}-${ex.id}`}
          day={plan.kind === 'libre' ? { ...day, id: FREE_DAY_ID } : day}
          ex={ex}
          profileId={profile.id}
          today={editable ? now : fromLocalDate(date)}
          readOnly={!editable}
          prev={day.exercises[exIndex - 1]}
          next={day.exercises[exIndex + 1]}
          onClose={close}
          onGo={id => navigate({ tab: 'entreno', dayId: date, exerciseId: id }, { replace: true })}
        />
      )}
    </div>
  );
}

