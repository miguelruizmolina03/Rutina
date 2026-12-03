/* Récords personales por ejercicio y variante (cada variante carga distinto: no se mezclan).
   Un récord es superar lo mejor de las sesiones anteriores en peso máximo o en 1RM estimado.
   La primera vez que se hace una variante no hay nada que batir: no cuenta como récord. */
import type { AppData, SetLog } from './types';

export type RecordKind = 'kg' | 'e1rm';

/** 1RM estimado (Epley). Con 1 repetición es el propio peso. */
export function e1rm(kg: number, reps: number): number {
  if (reps <= 0) return 0;
  return reps === 1 ? kg : kg * (1 + reps / 30);
}

const valid = (x: SetLog): x is SetLog & { kg: number; reps: number } =>
  x.type === 'working' && x.kg !== null && x.reps !== null && x.reps > 0 && x.kg > 0;

/**
 * Qué series fueron récord cuando se hicieron, para una persona. Como mucho una por sesión y tipo:
 * la mejor de la sesión frente a lo mejor de las sesiones anteriores (si la misma serie bate los dos, cuenta como peso).
 */
export function recordFlags(data: AppData, profileId: string): Map<string, RecordKind> {
  const sessions = new Map(data.sessions.filter(s => s.profileId === profileId).map(s => [s.id, s]));
  const groups = new Map<string, Map<string, Array<SetLog & { kg: number; reps: number }>>>();
  for (const x of data.sets) {
    const s = sessions.get(x.sessionId);
    if (!s || !valid(x)) continue;
    const key = `${x.exerciseId}|${x.variantId}`;
    const bySession = groups.get(key) ?? new Map();
    bySession.set(s.id, [...(bySession.get(s.id) ?? []), x]);
    groups.set(key, bySession);
  }
  const out = new Map<string, RecordKind>();
  for (const bySession of groups.values()) {
    const ordered = [...bySession.entries()].sort(([a], [b]) => {
      const sa = sessions.get(a)!;
      const sb = sessions.get(b)!;
      return sa.date.localeCompare(sb.date) || sa.startedAt.localeCompare(sb.startedAt);
    });
    let maxKg = -1;
    let maxE1 = -1;
    for (const [, sets] of ordered) {
      const topKg = sets.reduce((a, b) => (b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a));
      const topE1 = sets.reduce((a, b) => (e1rm(b.kg, b.reps) > e1rm(a.kg, a.reps) ? b : a));
      if (maxKg >= 0) {
        if (topKg.kg > maxKg) out.set(topKg.id, 'kg');
        if (e1rm(topE1.kg, topE1.reps) > maxE1 + 0.01 && !out.has(topE1.id) && topKg.kg <= maxKg) out.set(topE1.id, 'e1rm');
      }
      maxKg = Math.max(maxKg, topKg.kg);
      maxE1 = Math.max(maxE1, e1rm(topE1.kg, topE1.reps));
    }
  }
  return out;
}

/** Lo mejor hasta ahora de una persona en una variante. */
export function bestOf(data: AppData, profileId: string, exerciseId: string, variantId: string) {
  const sessionIds = new Set(data.sessions.filter(s => s.profileId === profileId).map(s => s.id));
  let kg = 0;
  let best = 0;
  for (const x of data.sets) {
    if (!sessionIds.has(x.sessionId) || x.exerciseId !== exerciseId || x.variantId !== variantId || !valid(x)) continue;
    kg = Math.max(kg, x.kg);
    best = Math.max(best, e1rm(x.kg, x.reps));
  }
  return { kg, e1rm: best };
}

export interface SeriesPoint {
  sessionId: string;
  date: string;
  /** Peso máximo de la sesión en series efectivas. */
  kg: number;
  /** Mejor 1RM estimado de la sesión. */
  e1rm: number;
  /** Volumen efectivo (kg × reps). */
  volume: number;
  /** En esta sesión se batió algún récord de la variante. */
  record: boolean;
}

/** Evolución de una persona en una variante: un punto por sesión, de la más antigua a la más reciente. */
export function exerciseSeries(data: AppData, profileId: string, exerciseId: string, variantId: string): SeriesPoint[] {
  const flags = recordFlags(data, profileId);
  const sessions = data.sessions.filter(s => s.profileId === profileId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startedAt.localeCompare(b.startedAt));
  const bySession = new Map<string, Array<SetLog & { kg: number; reps: number }>>();
  for (const x of data.sets) {
    if (x.exerciseId !== exerciseId || x.variantId !== variantId || !valid(x)) continue;
    bySession.set(x.sessionId, [...(bySession.get(x.sessionId) ?? []), x]);
  }
  return sessions.flatMap(s => {
    const sets = bySession.get(s.id);
    if (!sets) return [];
    return [{
      sessionId: s.id,
      date: s.date,
      kg: Math.max(...sets.map(x => x.kg)),
      e1rm: Math.round(Math.max(...sets.map(x => e1rm(x.kg, x.reps))) * 10) / 10,
      volume: sets.reduce((sum, x) => sum + x.kg * x.reps, 0),
      record: sets.some(x => flags.has(x.id)),
    }];
  });
}
