import { describe, expect, it } from 'vitest';
import { addSession, baseData, P1 } from './fixtures';
import { ALL_EXERCISE_IDS, dayMeta, freeDayPlan, normalizeSelection } from './freeDay';
import { initialDay } from './sessions';

describe('día Libre', () => {
  it('la selección se ordena como el catálogo, sin repetidos ni ids desconocidos', () => {
    expect(normalizeSelection(['gemelos', 'jalon-pecho', 'gemelos', 'no-existe'])).toEqual(['jalon-pecho', 'gemelos']);
    expect(ALL_EXERCISE_IDS).toHaveLength(18);
  });

  it('el plan usa los ejercicios del catálogo con sus objetivos de siempre', () => {
    const plan = freeDayPlan(['press-militar', 'prensa']);
    expect(plan).toMatchObject({ id: 'libre', name: 'Libre', plate: 'g', focus: '2 ejercicios elegidos' });
    expect(plan.exercises.map(e => [e.id, e.target.sets])).toEqual([['prensa', 4], ['press-militar', 4]]);
    expect(freeDayPlan([]).focus).toBe('Elige tus ejercicios');
  });

  it('nombre, color y etiqueta corta de cada día', () => {
    expect(dayMeta('lunes')).toEqual({ name: 'Lunes', plate: 'r', disc: 'D1', short: 'Lun' });
    expect(dayMeta('libre')).toEqual({ name: 'Libre', plate: 'g', disc: 'L', short: 'Libre' });
    expect(dayMeta('otro')).toBeUndefined();
  });

  it('un entreno Libre no mueve la rotación de días', () => {
    const d = baseData();
    addSession(d, { dayId: 'lunes', date: '2026-11-30' });
    addSession(d, { dayId: 'libre', date: '2026-12-01' });
    expect(initialDay(d, P1, new Date(2026, 11, 3, 18))).toBe('martes'); // jueves: siguiente tras lunes
  });

  it('si hoy hay un entreno Libre sin terminar, se abre en Libre', () => {
    const d = baseData();
    addSession(d, { dayId: 'libre', date: '2026-12-03', finishedAt: null });
    expect(initialDay(d, P1, new Date(2026, 11, 3, 18))).toBe('libre');
  });
});
