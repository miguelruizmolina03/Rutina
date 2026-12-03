/* Rachas y logros, calculados siempre a partir de los entrenos (no se guardan aparte).
   Los logros de entreno desbloquean colores y marcos; los de invitar amigos y los de Forge Pro
   todavía no se pueden conseguir. */
import { recordFlags } from './records';
import type { AppData } from './types';
import { addDays, weekStart } from './week';

export type Metric = 'sessions' | 'sets' | 'days' | 'weekStreak' | 'photo' | 'records';

export type Unlock =
  | { kind: 'metric'; metric: Metric; n: number }
  | { kind: 'invite'; n: number }
  | { kind: 'premium' };

export interface ProfileStats {
  /** Entrenos con al menos una serie efectiva. */
  sessions: number;
  /** Series efectivas. */
  sets: number;
  /** Días distintos con entreno. */
  days: number;
  /** Semanas seguidas con al menos un entreno, hasta esta (o la anterior, si esta aún no se ha entrenado). */
  weekStreak: number;
  bestWeekStreak: number;
  records: number;
  photo: number;
  thisWeek: number;
}

export function profileStats(data: AppData, profileId: string, today: string): ProfileStats {
  const working = new Map<string, number>();
  for (const x of data.sets) if (x.type === 'working') working.set(x.sessionId, (working.get(x.sessionId) ?? 0) + 1);
  const done = data.sessions.filter(s => s.profileId === profileId && (working.get(s.id) ?? 0) > 0);
  const weeks = new Set(done.map(s => weekStart(s.date)));

  const now = weekStart(today);
  let cursor = weeks.has(now) ? now : addDays(now, -7);
  let weekStreak = 0;
  while (weeks.has(cursor)) { weekStreak++; cursor = addDays(cursor, -7); }

  let bestWeekStreak = 0;
  for (const w of weeks) {
    if (weeks.has(addDays(w, -7))) continue; // solo desde el inicio de cada racha
    let n = 0;
    let c = w;
    while (weeks.has(c)) { n++; c = addDays(c, 7); }
    bestWeekStreak = Math.max(bestWeekStreak, n);
  }

  return {
    sessions: done.length,
    sets: done.reduce((sum, s) => sum + (working.get(s.id) ?? 0), 0),
    days: new Set(done.map(s => s.date)).size,
    weekStreak,
    bestWeekStreak,
    records: recordFlags(data, profileId).size,
    photo: data.profiles.find(p => p.id === profileId)?.photo ? 1 : 0,
    thisWeek: done.filter(s => weekStart(s.date) === now).length,
  };
}

/** Valor que cuenta para cada métrica (las rachas cuentan la mejor: un logro conseguido no se pierde). */
const valueOf = (m: Metric, s: ProfileStats) => (m === 'weekStreak' ? s.bestWeekStreak : s[m]);

export function progressOf(u: Unlock, s: ProfileStats): { value: number; target: number } | null {
  if (u.kind !== 'metric') return null;
  return { value: Math.min(valueOf(u.metric, s), u.n), target: u.n };
}

export const isUnlocked = (u: Unlock, s: ProfileStats) => u.kind === 'metric' && valueOf(u.metric, s) >= u.n;

const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export function unlockText(u: Unlock): string {
  if (u.kind === 'premium') return 'Exclusivo de Forge Pro';
  if (u.kind === 'invite') return u.n === 1 ? 'Invita a 1 amigo' : `Invita a ${u.n} amigos`;
  const n = thousands(u.n);
  switch (u.metric) {
    case 'sessions': return u.n === 1 ? 'Completa tu primer entreno' : `Completa ${n} entrenos`;
    case 'sets': return `Apunta ${n} series`;
    case 'days': return `Entrena ${n} días`;
    case 'weekStreak': return `Entrena ${n} semanas seguidas`;
    case 'photo': return 'Pon tu foto de perfil';
    case 'records': return u.n === 1 ? 'Bate tu primer récord' : `Bate ${n} récords`;
  }
}

export const sameUnlock = (a: Unlock, b: Unlock) =>
  a.kind === b.kind && (a.kind !== 'metric' || (b.kind === 'metric' && a.metric === b.metric && a.n === b.n))
  && (a.kind !== 'invite' || (b.kind === 'invite' && a.n === b.n));

export interface Achievement { id: string; title: string; unlock: Unlock & { kind: 'metric' } }

const m = (metric: Metric, n: number) => ({ kind: 'metric' as const, metric, n });

/** Logros, de más fácil a más difícil. */
export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first', title: 'Primer entreno', unlock: m('sessions', 1) },
  { id: 'sets10', title: 'Primeras series', unlock: m('sets', 10) },
  { id: 'days3', title: 'Tres días', unlock: m('days', 3) },
  { id: 'photo', title: 'Cara conocida', unlock: m('photo', 1) },
  { id: 'pr1', title: 'Primer récord', unlock: m('records', 1) },
  { id: 'streak4', title: 'Un mes sin fallar', unlock: m('weekStreak', 4) },
  { id: 'sessions25', title: 'Veinticinco', unlock: m('sessions', 25) },
  { id: 'days30', title: 'Treinta días', unlock: m('days', 30) },
  { id: 'pr10', title: 'Rompe récords', unlock: m('records', 10) },
  { id: 'streak8', title: 'Dos meses seguidos', unlock: m('weekStreak', 8) },
  { id: 'sets500', title: 'Quinientas series', unlock: m('sets', 500) },
  { id: 'sessions100', title: 'Centenario', unlock: m('sessions', 100) },
  { id: 'streak12', title: 'Tres meses seguidos', unlock: m('weekStreak', 12) },
  { id: 'sets1000', title: 'Mil series', unlock: m('sets', 1000) },
];
