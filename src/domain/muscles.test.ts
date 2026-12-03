import { describe, expect, it } from 'vitest';
import { getExercise } from './catalog';
import { addSession, addSet, baseData, P1, P2 } from './fixtures';
import { exercisesFor, level, muscleStats, muscleWeights } from './muscles';

describe('músculos', () => {
  it('el músculo principal cuenta 1 y los secundarios 0,5', () => {
    expect(muscleWeights(getExercise('jalon-pecho')!)).toEqual({ dorsal: 1, biceps: 0.5 });
    expect(muscleWeights(getExercise('remo-espalda-alta')!)).toEqual({ 'espalda-alta': 1, trapecio: 0.5, 'deltoides-post': 0.5 });
  });

  it('qué ejercicios trabajan cada músculo', () => {
    expect(exercisesFor('triceps').map(e => e.id)).toEqual(['extension-tras-nuca', 'extension-triceps-polea', 'press-maquina']);
  });

  it('cuenta las series efectivas por semana, sin calentamientos ni otras personas', () => {
    const d = baseData();
    const prev = addSession(d, { dayId: 'lunes', date: '2026-11-30' });
    addSet(d, prev, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 40, 10);
    const now = addSession(d, { dayId: 'lunes', date: '2026-12-07' });
    addSet(d, now, 'jalon-pecho', 'jalon-pecho.ancho', 'warmup', 20, 12);
    for (let i = 0; i < 4; i++) addSet(d, now, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 45, 10);
    const other = addSession(d, { dayId: 'lunes', date: '2026-12-07', profileId: P2 });
    addSet(d, other, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 30, 10);
    const st = muscleStats(d, P1, '2026-12-10');
    expect(st.dorsal.thisWeek).toBe(4);
    expect(st.dorsal.weekly.slice(-2)).toEqual([1, 4]);
    expect(st.dorsal.last4).toBe(5);
    expect(st.biceps.thisWeek).toBe(2);
    expect(st.dorsal.lastDate).toBe('2026-12-07');
    expect(st.dorsal.best[0]).toMatchObject({ exerciseId: 'jalon-pecho', set: { kg: 45, reps: 10 } });
    expect(st.pecho.thisWeek).toBe(0);
    expect(st.pecho.lastDate).toBeNull();
  });

  it('nivel de color según el objetivo de 10-20 por semana (40-80 en 4 semanas)', () => {
    expect([0, 4, 10, 20, 21].map(n => level(n, 'week'))).toEqual([0, 1, 2, 2, 3]);
    expect([0, 39, 40, 80, 81].map(n => level(n, '4weeks'))).toEqual([0, 1, 2, 2, 3]);
  });
});
