/* Músculos para el dashboard: qué trabaja cada ejercicio y cuántas series efectivas lleva cada grupo.
   Cuenta habitual: cada serie efectiva vale 1 para el músculo principal del ejercicio (el primero de su lista)
   y 0,5 para los secundarios. Objetivo orientativo para ganar músculo: 10-20 series por músculo y semana. */
import { DAYS, getExercise } from './catalog';
import { bestSet } from './sessions';
import { addDays, weekStart } from './week';
import type { AppData, Exercise, SetLog } from './types';

export type MuscleId =
  | 'pecho' | 'hombro' | 'biceps' | 'abdomen' | 'cuadriceps' | 'gemelos'
  | 'trapecio' | 'deltoides-post' | 'espalda-alta' | 'dorsal' | 'triceps' | 'gluteo' | 'isquios';

export const MUSCLES: Record<MuscleId, string> = {
  pecho: 'Pecho', hombro: 'Hombro', biceps: 'Bíceps', abdomen: 'Abdomen', cuadriceps: 'Cuádriceps', gemelos: 'Gemelos',
  trapecio: 'Trapecio', 'deltoides-post': 'Deltoides posterior', 'espalda-alta': 'Espalda alta (romboides)',
  dorsal: 'Dorsal', triceps: 'Tríceps', gluteo: 'Glúteo', isquios: 'Isquios',
};

export const WEEK_TARGET = { min: 10, max: 20 } as const;

/** Nombre de músculo del catálogo → grupo del mapa. */
const ALIAS: Record<string, MuscleId> = {
  'Pecho': 'pecho', 'Pecho alto': 'pecho',
  'Hombro': 'hombro', 'Hombro lateral': 'hombro',
  'Bíceps': 'biceps', 'Bíceps (cabeza larga)': 'biceps', 'Bíceps (cabeza corta)': 'biceps', 'Braquial': 'biceps',
  'Tríceps': 'triceps', 'Tríceps (cabeza larga)': 'triceps',
  'Dorsal': 'dorsal', 'Romboides': 'espalda-alta', 'Trapecio': 'trapecio', 'Deltoides post.': 'deltoides-post',
  'Cuádriceps': 'cuadriceps', 'Glúteo': 'gluteo', 'Isquios': 'isquios', 'Gemelos': 'gemelos',
};

/** Peso de un ejercicio en cada grupo: 1 el principal, 0,5 los secundarios. */
export function muscleWeights(ex: Exercise): Partial<Record<MuscleId, number>> {
  const out: Partial<Record<MuscleId, number>> = {};
  ex.muscles.forEach((m, i) => {
    const id = ALIAS[m];
    if (!id) return;
    out[id] = Math.max(out[id] ?? 0, i === 0 ? 1 : 0.5);
  });
  return out;
}

export const exercisesFor = (muscle: MuscleId): Exercise[] =>
  DAYS.flatMap(d => d.exercises).filter(ex => (muscleWeights(ex)[muscle] ?? 0) > 0);

export interface MuscleStat {
  id: MuscleId;
  name: string;
  /** Series ponderadas por semana, de la más antigua a la actual (8 semanas). */
  weekly: number[];
  thisWeek: number;
  last4: number;
  lastDate: string | null;
  /** Mejor serie de cada ejercicio que lo trabaja (los que tienen registros). */
  best: Array<{ exerciseId: string; set: SetLog }>;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function muscleStats(data: AppData, profileId: string, today: string, weeks = 8): Record<MuscleId, MuscleStat> {
  const sessions = new Map(data.sessions.filter(s => s.profileId === profileId).map(s => [s.id, s]));
  const current = weekStart(today);
  const starts = Array.from({ length: weeks }, (_, i) => addDays(current, -7 * (weeks - 1 - i)));
  const stats = Object.fromEntries((Object.keys(MUSCLES) as MuscleId[]).map(id => [id, {
    id, name: MUSCLES[id], weekly: starts.map(() => 0), thisWeek: 0, last4: 0, lastDate: null as string | null, best: [] as MuscleStat['best'],
  }])) as Record<MuscleId, MuscleStat>;

  const byExercise = new Map<string, SetLog[]>();
  for (const x of data.sets) {
    const s = sessions.get(x.sessionId);
    if (!s || x.type !== 'working') continue;
    const ex = getExercise(x.exerciseId);
    if (!ex) continue;
    byExercise.set(x.exerciseId, [...(byExercise.get(x.exerciseId) ?? []), x]);
    const w = starts.indexOf(weekStart(s.date));
    for (const [m, weight] of Object.entries(muscleWeights(ex)) as Array<[MuscleId, number]>) {
      const st = stats[m];
      if (w >= 0) st.weekly[w] = st.weekly[w]! + weight;
      if (!st.lastDate || s.date > st.lastDate) st.lastDate = s.date;
    }
  }
  for (const st of Object.values(stats)) {
    st.weekly = st.weekly.map(round1);
    st.thisWeek = st.weekly[weeks - 1] ?? 0;
    st.last4 = round1(st.weekly.slice(-4).reduce((a, b) => a + b, 0));
    st.best = exercisesFor(st.id).flatMap(ex => {
      const b = bestSet(byExercise.get(ex.id) ?? []);
      return b ? [{ exerciseId: ex.id, set: b }] : [];
    });
  }
  return stats;
}

/** Nivel de color: 0 sin trabajar, 1 por debajo del objetivo, 2 en objetivo, 3 por encima. */
export function level(sets: number, period: 'week' | '4weeks'): 0 | 1 | 2 | 3 {
  const k = period === 'week' ? 1 : 4;
  if (sets <= 0) return 0;
  if (sets < WEEK_TARGET.min * k) return 1;
  if (sets <= WEEK_TARGET.max * k) return 2;
  return 3;
}
