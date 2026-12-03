import { describe, expect, it } from 'vitest';
import { addSession, baseData, P1 } from './fixtures';
import { ALL_EXERCISE_IDS, dayMeta, freeDayPlan, normalizeSelection } from './freeDay';
import { initialDay, replacedDay, rotationSlot, weekdayDay } from './sessions';
import { addSet } from './fixtures';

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

  it('un Libre hecho un martes sustituye al martes: la rotación sigue por el miércoles', () => {
    const d = baseData();
    addSession(d, { dayId: 'lunes', date: '2026-11-30' });
    addSession(d, { dayId: 'libre', date: '2026-12-01' }); // martes
    expect(initialDay(d, P1, new Date(2026, 11, 3, 18))).toBe('miercoles'); // jueves
  });

  it('un Libre en un día sin rutina (sábado) no mueve la rotación', () => {
    const d = baseData();
    addSession(d, { dayId: 'lunes', date: '2026-11-30' });
    addSession(d, { dayId: 'libre', date: '2026-12-05' }); // sábado
    expect(initialDay(d, P1, new Date(2026, 11, 6, 18))).toBe('martes'); // domingo
  });

  it('si hoy está asignado al Libre, se abre en Libre aunque toque otra rutina', () => {
    const tuesday = new Date(2026, 11, 8, 18);
    expect(initialDay(baseData(), P1, tuesday)).toBe('martes');
    expect(initialDay(baseData(), P1, tuesday, ['2026-12-08'])).toBe('libre');
  });

  it('si hoy hay un entreno Libre sin terminar, se abre en Libre', () => {
    const d = baseData();
    addSession(d, { dayId: 'libre', date: '2026-12-03', finishedAt: null });
    expect(initialDay(d, P1, new Date(2026, 11, 3, 18))).toBe('libre');
  });

  it('qué rutina sustituye un Libre según la fecha', () => {
    expect(weekdayDay('2026-12-08')?.id).toBe('martes');
    expect(weekdayDay('2026-12-05')).toBeUndefined();
    const d = baseData();
    expect(rotationSlot(d, addSession(d, { dayId: 'libre', date: '2026-12-09' }))).toBe('miercoles');
    expect(rotationSlot(d, addSession(d, { dayId: 'libre', date: '2026-12-10' }))).toBeNull();
    expect(rotationSlot(d, addSession(d, { dayId: 'lunes', date: '2026-12-10' }))).toBe('lunes');
  });

  it('un Libre hecho además de la rutina del día no la sustituye', () => {
    const d = baseData();
    const martes = addSession(d, { dayId: 'martes', date: '2026-12-08' });
    addSet(d, martes, 'press-militar', 'press-militar.mancuernas', 'working', 16, 10);
    const libre = addSession(d, { dayId: 'libre', date: '2026-12-08' });
    expect(replacedDay(d, libre)).toBeUndefined();
    const solo = addSession(d, { dayId: 'libre', date: '2026-12-09' });
    expect(replacedDay(d, solo)?.id).toBe('miercoles');
  });
});
