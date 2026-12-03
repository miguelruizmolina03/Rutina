/* Lógica pura sobre sesiones y series. Sin efectos: la fecha y la hora llegan siempre por parámetro. */
import { DAYS, getExercise } from './catalog';
import { FREE_DAY_ID } from './freeDay';
import type { AppData, DayPlan, Exercise, Session, SetDraft, SetLog } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Fecha local YYYY-MM-DD. */
export const localDate = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 1 = lunes … 7 = domingo. */
export const isoWeekday = (d: Date): number => d.getDay() || 7;

/** Fecha local YYYY-MM-DD → Date a mediodía (sin sorpresas de cambio de hora). */
export const fromLocalDate = (date: string): Date => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1, 12);
};

/** Rutina fija que toca en esa fecha por día de la semana (la que sustituye un Libre asignado ese día). */
export const weekdayDay = (date: string): DayPlan | undefined => DAYS.find(d => d.weekday === isoWeekday(fromLocalDate(date)));

/** Rutina a la que sustituyó un entreno Libre: la que tocaba esa fecha, si esa misma persona no la hizo
    también ese día. Un Libre en un día sin rutina, o hecho además de la rutina, no sustituye a nada. */
export function replacedDay(data: AppData, s: Session): DayPlan | undefined {
  if (s.dayId !== FREE_DAY_ID) return undefined;
  const routine = weekdayDay(s.date);
  if (!routine) return undefined;
  const alsoDone = data.sessions.some(o => o.profileId === s.profileId && o.date === s.date && o.dayId === routine.id
    && data.sets.some(x => x.sessionId === o.id));
  return alsoDone ? undefined : routine;
}

/** Hueco de la rotación que ocupa una sesión: su día fijo o, si es un Libre que sustituyó a una rutina, esa
    (la rutina se salta). */
export function rotationSlot(data: AppData, s: Session): string | null {
  if (DAYS.some(d => d.id === s.dayId)) return s.dayId;
  return replacedDay(data, s)?.id ?? null;
}

const newestFirst = (a: Session, b: Session) =>
  b.date.localeCompare(a.date) || b.startedAt.localeCompare(a.startedAt);

export const sessionsOf = (data: AppData, profileId: string): Session[] =>
  data.sessions.filter(s => s.profileId === profileId).sort(newestFirst);

export const findSession = (data: AppData, profileId: string, dayId: string, date: string): Session | undefined =>
  data.sessions.find(s => s.profileId === profileId && s.dayId === dayId && s.date === date);

export const setsFor = (data: AppData, sessionId: string, exerciseId: string): SetLog[] =>
  data.sets.filter(x => x.sessionId === sessionId && x.exerciseId === exerciseId).sort((a, b) => a.order - b.order);

export const setsOfSession = (data: AppData, sessionId: string): SetLog[] =>
  data.sets.filter(x => x.sessionId === sessionId).sort((a, b) => a.order - b.order);

export function exerciseProgress(data: AppData, sessionId: string | undefined, ex: Exercise) {
  const working = sessionId ? setsFor(data, sessionId, ex.id).filter(x => x.type === 'working').length : 0;
  return { working, target: ex.target.sets, complete: working >= ex.target.sets };
}

/** Series de la sesión más reciente, anterior a `beforeDate`, en la que la persona hizo esa variante. */
export function lastPerformance(data: AppData, profileId: string, exerciseId: string, variantId: string, beforeDate: string): SetLog[] {
  for (const s of sessionsOf(data, profileId)) {
    if (s.date >= beforeDate) continue;
    const sets = setsFor(data, s.id, exerciseId).filter(x => x.variantId === variantId);
    if (sets.length) return sets;
  }
  return [];
}

/** Filas propuestas para hoy: lo de la última vez, completando hasta las series efectivas del objetivo. */
export function suggestRows(ex: Exercise, last: SetLog[]): SetDraft[] {
  // Las series importadas de la v2 no tienen repeticiones: se propone el máximo del objetivo.
  const rows: SetDraft[] = last.map(({ type, kg, reps }) => ({ type, kg, reps: reps ?? (type === 'working' ? ex.target.repsMax : null) }));
  const lastWorking = [...rows].reverse().find(r => r.type === 'working');
  const filler: SetDraft = lastWorking ?? { type: 'working', kg: null, reps: ex.target.repsMax };
  let working = rows.filter(r => r.type === 'working').length;
  while (working < ex.target.sets) {
    rows.push({ ...filler, type: 'working' });
    working++;
  }
  return rows;
}

/** Día que se muestra al abrir: sesión en curso de hoy, Libre si se asignó a hoy, día de la semana,
    siguiente de la rotación o el primero. */
export function initialDay(data: AppData, profileId: string, today: Date, freeDates: readonly string[] = []): string {
  const date = localDate(today);
  const mine = sessionsOf(data, profileId);
  const open = mine.find(s => s.date === date && !s.finishedAt);
  if (open) return open.dayId;
  if (freeDates.includes(date)) return FREE_DAY_ID;
  const byWeekday = DAYS.find(d => d.weekday === isoWeekday(today));
  if (byWeekday) return byWeekday.id;
  const slot = mine.filter(s => s.source === 'app').map(s => rotationSlot(data, s)).find(x => x !== null);
  if (slot) {
    const i = DAYS.findIndex(d => d.id === slot);
    if (i >= 0) return DAYS[(i + 1) % DAYS.length]!.id;
  }
  return DAYS[0]!.id;
}

export function sessionSummary(data: AppData, sessionId: string) {
  const sets = data.sets.filter(x => x.sessionId === sessionId);
  const working = sets.filter(x => x.type === 'working');
  return {
    exercises: new Set(sets.map(x => x.exerciseId)).size,
    workingSets: working.length,
    volume: working.reduce((sum, x) => sum + (x.kg !== null && x.reps !== null ? x.kg * x.reps : 0), 0),
  };
}

/** Mejor serie efectiva: más kg y, a igual kg, más repeticiones. */
export function bestSet(sets: SetLog[]): SetLog | undefined {
  return sets
    .filter(x => x.type === 'working')
    .reduce<SetLog | undefined>((best, x) => {
      if (!best) return x;
      const dk = (x.kg ?? -1) - (best.kg ?? -1);
      return dk > 0 || (dk === 0 && (x.reps ?? -1) > (best.reps ?? -1)) ? x : best;
    }, undefined);
}

export type Trend = 'up' | 'down' | 'same' | 'new';

export function compareWithPrevious(data: AppData, sessionId: string): Record<string, Trend> {
  const session = data.sessions.find(s => s.id === sessionId);
  if (!session) return {};
  const out: Record<string, Trend> = {};
  const exerciseIds = [...new Set(setsOfSession(data, sessionId).map(x => x.exerciseId))];
  for (const exerciseId of exerciseIds) {
    const mine = setsFor(data, sessionId, exerciseId);
    const now = bestSet(mine);
    const variantId = (now ?? mine[mine.length - 1])?.variantId;
    if (!now || !variantId || !getExercise(exerciseId)) { out[exerciseId] = 'new'; continue; }
    const before = bestSet(lastPerformance(data, session.profileId, exerciseId, variantId, session.date));
    if (!before) { out[exerciseId] = 'new'; continue; }
    const dk = (now.kg ?? -1) - (before.kg ?? -1);
    const dr = (now.reps ?? -1) - (before.reps ?? -1);
    out[exerciseId] = dk > 0 || (dk === 0 && dr > 0) ? 'up' : dk < 0 || dr < 0 ? 'down' : 'same';
  }
  return out;
}

/** Variante con la que abrir la ficha: la de hoy si ya hay series, la última que usó la persona o la de por defecto. */
export function preferredVariant(data: AppData, profileId: string, ex: Exercise, todaySessionId?: string): string {
  if (todaySessionId) {
    const today = setsFor(data, todaySessionId, ex.id);
    const last = today[today.length - 1];
    if (last) return last.variantId;
  }
  for (const s of sessionsOf(data, profileId)) {
    if (s.id === todaySessionId) continue;
    const sets = setsFor(data, s.id, ex.id);
    const last = sets[sets.length - 1];
    if (last && ex.variants.some(v => v.id === last.variantId)) return last.variantId;
  }
  return ex.variants[0]!.id;
}

/** Quita de las filas sugeridas una por cada serie ya guardada del mismo tipo. */
export function remainingDrafts(suggested: SetDraft[], saved: SetLog[]): SetDraft[] {
  const rest = [...suggested];
  for (const s of saved) {
    const i = rest.findIndex(r => r.type === s.type);
    if (i >= 0) rest.splice(i, 1);
  }
  return rest;
}
