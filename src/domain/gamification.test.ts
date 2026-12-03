import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, isUnlocked, profileStats, progressOf, unlockText } from './achievements';
import { getExercise } from './catalog';
import { addSession, addSet, baseData, P1, P2 } from './fixtures';
import { stepFor, suggestProgression } from './progression';
import { bestOf, e1rm, exerciseSeries, recordFlags } from './records';
import type { AppData, Exercise, SetLog } from './types';

const day = (n: number) => `2026-11-${String(n).padStart(2, '0')}`;

function training(data: AppData, date: string, sets: Array<[number, number]>, opts: { variant?: string; profileId?: string } = {}) {
  const s = addSession(data, { dayId: 'lunes', date, profileId: opts.profileId ?? P1 });
  return sets.map(([kg, reps]) => addSet(data, s, 'press', opts.variant ?? 'barra', 'working', kg, reps));
}

describe('récords', () => {
  it('1RM estimado (Epley); con 1 repetición es el propio peso', () => {
    expect(e1rm(100, 1)).toBe(100);
    expect(e1rm(100, 10)).toBeCloseTo(133.33, 1);
    expect(e1rm(100, 0)).toBe(0);
  });

  it('la primera vez no es récord; luego cuentan peso y 1RM, uno por sesión', () => {
    const data = baseData();
    const [first] = training(data, day(2), [[60, 8], [60, 8]]);
    const [same] = training(data, day(4), [[60, 8]]);
    const [heavier] = training(data, day(6), [[62.5, 5], [60, 6]]);
    const [moreReps] = training(data, day(9), [[60, 12]]);
    const flags = recordFlags(data, P1);
    expect(flags.has(first!.id)).toBe(false);
    expect(flags.has(same!.id)).toBe(false);
    expect(flags.get(heavier!.id)).toBe('kg');
    expect(flags.get(moreReps!.id)).toBe('e1rm');
    expect(flags.size).toBe(2);
    expect(bestOf(data, P1, 'press', 'barra').kg).toBe(62.5);
  });

  it('cada variante y cada persona van por separado; el calentamiento no cuenta', () => {
    const data = baseData();
    training(data, day(2), [[60, 8]]);
    const [other] = training(data, day(4), [[80, 8]], { variant: 'mancuerna' });
    const [luis] = training(data, day(5), [[90, 8]], { profileId: P2 });
    const s = addSession(data, { dayId: 'lunes', date: day(7) });
    const warm = addSet(data, s, 'press', 'barra', 'warmup', 100, 5);
    const flags = recordFlags(data, P1);
    expect(flags.has(other!.id)).toBe(false);
    expect(flags.has(warm.id)).toBe(false);
    expect(recordFlags(data, P2).has(luis!.id)).toBe(false);
  });

  it('serie por sesión para la gráfica: peso máximo, 1RM, volumen y si hubo récord', () => {
    const data = baseData();
    training(data, day(2), [[60, 8], [60, 8]]);
    training(data, day(6), [[62.5, 5]]);
    const points = exerciseSeries(data, P1, 'press', 'barra');
    expect(points.map(p => [p.date, p.kg, p.volume, p.record])).toEqual([[day(2), 60, 960, false], [day(6), 62.5, 312.5, true]]);
    expect(points[0]!.e1rm).toBe(76);
  });
});

describe('sugerencia de progresión', () => {
  const ex = { ...getExercise('jalon-pecho')!, target: { sets: 3, repsMin: 8, repsMax: 12, restSec: 90 } } as Exercise;
  const sets = (rows: Array<[number, number]>): SetLog[] =>
    rows.map(([kg, reps], i) => ({ id: `x${i}`, sessionId: 's', exerciseId: ex.id, variantId: 'v', order: i, type: 'working', kg, reps, createdAt: '', updatedAt: '' }));

  it('máximo de reps en todas las series: sube peso y vuelve al mínimo', () => {
    expect(suggestProgression(ex, sets([[50, 12], [50, 12], [50, 12]]))).toEqual({ kind: 'up', from: 50, kg: 52.5, reps: 8 });
    expect(suggestProgression(ex, sets([[8, 12], [8, 12], [8, 12]]))).toMatchObject({ kind: 'up', kg: 9 });
    expect(stepFor(8)).toBe(1);
  });

  it('aún no llega al máximo: mismo peso, una rep más que la peor serie', () => {
    expect(suggestProgression(ex, sets([[50, 12], [50, 10], [50, 9]]))).toEqual({ kind: 'reps', kg: 50, reps: 10 });
  });

  it('por debajo del mínimo: mantener; menos series que el objetivo no sube; sin datos, nada', () => {
    expect(suggestProgression(ex, sets([[50, 7], [50, 6]]))).toEqual({ kind: 'hold', kg: 50, reps: 8 });
    expect(suggestProgression(ex, sets([[50, 12], [50, 12]]))?.kind).toBe('reps');
    expect(suggestProgression(ex, [])).toBeNull();
  });
});

describe('rachas y logros', () => {
  it('racha de semanas: sigue viva si esta semana aún no se ha entrenado; guarda la mejor', () => {
    const data = baseData();
    // Semanas del 2, 9 y 16 de noviembre (lunes 2026-11-02 …) y una suelta en octubre.
    for (const d of ['2026-10-05', '2026-11-03', '2026-11-10', '2026-11-18', '2026-11-25']) training(data, d, [[50, 10]]);
    const s = profileStats(data, P1, '2026-12-02');
    expect(s.weekStreak).toBe(4);
    expect(s.bestWeekStreak).toBe(4);
    expect(s.thisWeek).toBe(0);
    expect(profileStats(data, P1, '2026-12-09').weekStreak).toBe(0);
    expect(profileStats(data, P1, '2026-12-09').bestWeekStreak).toBe(4);
  });

  it('una sesión sin series efectivas no cuenta', () => {
    const data = baseData();
    const s = addSession(data, { dayId: 'lunes', date: day(2) });
    addSet(data, s, 'press', 'barra', 'warmup', 20, 10);
    expect(profileStats(data, P1, day(3))).toMatchObject({ sessions: 0, sets: 0, days: 0 });
  });

  it('totales, avance y textos de los desbloqueos', () => {
    const data = baseData();
    training(data, day(2), [[50, 10], [50, 10]]);
    training(data, day(2), [[52.5, 10]]);
    const s = profileStats(data, P1, day(3));
    expect(s).toMatchObject({ sessions: 2, sets: 3, days: 1, records: 1, photo: 0 });
    const first = ACHIEVEMENTS.find(a => a.id === 'first')!;
    expect(isUnlocked(first.unlock, s)).toBe(true);
    expect(progressOf({ kind: 'metric', metric: 'sets', n: 1000 }, s)).toEqual({ value: 3, target: 1000 });
    expect(isUnlocked({ kind: 'invite', n: 1 }, s)).toBe(false);
    expect(isUnlocked({ kind: 'premium' }, s)).toBe(false);
    expect(unlockText({ kind: 'metric', metric: 'sets', n: 1000 })).toBe('Apunta 1.000 series');
    expect(unlockText({ kind: 'metric', metric: 'weekStreak', n: 4 })).toBe('Entrena 4 semanas seguidas');
  });
});
