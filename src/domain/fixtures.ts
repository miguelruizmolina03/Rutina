/* Datos de prueba compartidos por los tests. */
import type { AppData, Session, SetLog, SetType } from './types';

export const P1 = 'p1';
export const P2 = 'p2';

export function baseData(): AppData {
  return {
    schemaVersion: 3,
    profiles: [{ id: P1, name: 'Ana', color: 'lime' }, { id: P2, name: 'Luis', color: 'sky' }],
    activeProfileId: P1,
    theme: 'auto',
    sessions: [],
    sets: [],
    reactions: [],
  };
}

let n = 0;
export function addSession(data: AppData, s: Partial<Session> & Pick<Session, 'dayId' | 'date'>): Session {
  const session: Session = {
    id: s.id ?? `s${++n}`,
    profileId: s.profileId ?? P1,
    dayId: s.dayId,
    date: s.date,
    startedAt: s.startedAt ?? `${s.date}T18:00:00.000Z`,
    finishedAt: s.finishedAt === undefined ? `${s.date}T19:00:00.000Z` : s.finishedAt,
    source: s.source ?? 'app',
  };
  data.sessions.push(session);
  return session;
}

export function addSet(
  data: AppData, session: Session, exerciseId: string, variantId: string,
  type: SetType, kg: number | null, reps: number | null,
): SetLog {
  const order = data.sets.filter(x => x.sessionId === session.id && x.exerciseId === exerciseId).length;
  const set: SetLog = {
    id: `x${++n}`, sessionId: session.id, exerciseId, variantId, order, type, kg, reps,
    createdAt: session.startedAt, updatedAt: session.startedAt,
  };
  data.sets.push(set);
  return set;
}
