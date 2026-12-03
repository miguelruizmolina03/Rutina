/* Qué toca cada fecha de la semana: la rutina de ese día (con lo añadido o quitado), un Libre o descanso.
   Lo ya hecho (series guardadas) siempre aparece, aunque se haya quitado del plan. */
import { DAYS } from './catalog';
import { FREE_DAY_ID, freeDayPlan, normalizeSelection } from './freeDay';
import { findSession, setsOfSession, weekdayDay } from './sessions';
import type { AppData, DayPlan, Session } from './types';

export interface DayEditLike { libre: boolean; libreIds: readonly string[]; added: readonly string[]; removed: readonly string[] }

export interface DatePlan {
  date: string;
  kind: 'routine' | 'libre' | 'rest';
  /** Plan con sus ejercicios (null en descanso). */
  day: DayPlan | null;
  session: Session | undefined;
  /** Ejercicios con series ese día. */
  done: string[];
  /** Rutina que toca por día de la semana (aunque ese día se haga un Libre). */
  routine: DayPlan | undefined;
  status: 'past' | 'today' | 'future';
}

const doneIn = (data: AppData, s: Session | undefined) => (s ? [...new Set(setsOfSession(data, s.id).map(x => x.exerciseId))] : []);

export function planForDate(data: AppData, profileId: string, date: string, today: string, edit: DayEditLike): DatePlan {
  const status = date < today ? 'past' : date > today ? 'future' : 'today';
  const routine = weekdayDay(date);
  const libreSession = findSession(data, profileId, FREE_DAY_ID, date);
  const libreDone = doneIn(data, libreSession);
  const routineSession = routine ? findSession(data, profileId, routine.id, date) : undefined;
  const routineDone = doneIn(data, routineSession);

  const isLibre = edit.libre || (libreDone.length > 0 && routineDone.length === 0) || (!routine && !!libreSession);
  if (isLibre) {
    return { date, kind: 'libre', day: freeDayPlan([...edit.libreIds, ...libreDone]), session: libreSession, done: libreDone, routine, status };
  }
  if (routine) {
    const removed = new Set(edit.removed);
    const done = new Set(routineDone);
    const base = routine.exercises.filter(e => !removed.has(e.id) || done.has(e.id));
    const extra = normalizeSelection([...edit.added, ...routineDone]).filter(id => !routine.exercises.some(e => e.id === id));
    const exercises = [...base, ...freeDayPlan(extra).exercises];
    return { date, kind: 'routine', day: { ...routine, exercises }, session: routineSession, done: routineDone, routine, status };
  }
  return { date, kind: 'rest', day: null, session: undefined, done: [], routine: undefined, status };
}

/** Rutina de un día de la semana por su id («lunes»…), para enlaces antiguos. */
export const routineById = (id: string) => DAYS.find(d => d.id === id);
