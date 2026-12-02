import { describe, expect, it } from 'vitest';
import { getExercise } from './catalog';
import { addSession, addSet, baseData, P1, P2 } from './fixtures';
import {
  compareWithPrevious, exerciseProgress, findSession, initialDay, lastPerformance,
  localDate, sessionSummary, setsFor, suggestRows,
} from './sessions';
import type { Exercise } from './types';

const ex = (id: string): Exercise => {
  const e = getExercise(id);
  if (!e) throw new Error(id);
  return e;
};

describe('localDate', () => {
  it('usa la hora local', () => {
    expect(localDate(new Date(2026, 11, 2, 0, 30))).toBe('2026-12-02');
  });
});

describe('exerciseProgress', () => {
  it('no cuenta calentamientos', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-12-01' });
    const v = 'jalon-pecho.ancho';
    addSet(d, s, 'jalon-pecho', v, 'warmup', 20, 12);
    addSet(d, s, 'jalon-pecho', v, 'warmup', 30, 8);
    for (let i = 0; i < 3; i++) addSet(d, s, 'jalon-pecho', v, 'working', 40, 10);
    expect(exerciseProgress(d, s.id, ex('jalon-pecho'))).toEqual({ working: 3, target: 4, complete: false });
    addSet(d, s, 'jalon-pecho', v, 'working', 40, 9);
    expect(exerciseProgress(d, s.id, ex('jalon-pecho')).complete).toBe(true);
  });

  it('sin sesión da cero', () => {
    expect(exerciseProgress(baseData(), undefined, ex('jalon-pecho'))).toEqual({ working: 0, target: 4, complete: false });
  });
});

describe('setsFor', () => {
  it('devuelve las series ordenadas', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-12-01' });
    const a = addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 10);
    const b = addSet(d, s, 'prensa', 'prensa.45', 'working', 110, 8);
    a.order = 5;
    expect(setsFor(d, s.id, 'prensa').map(x => x.id)).toEqual([b.id, a.id]);
  });
});

describe('lastPerformance', () => {
  it('filtra por variante', () => {
    const d = baseData();
    const s25 = addSession(d, { dayId: 'miercoles', date: '2026-11-25' });
    addSet(d, s25, 'dominadas', 'dominadas.asistida', 'working', 30, 8);
    const s27 = addSession(d, { dayId: 'miercoles', date: '2026-11-27' });
    addSet(d, s27, 'dominadas', 'dominadas.libres', 'working', 0, 5);
    const last = lastPerformance(d, P1, 'dominadas', 'dominadas.asistida', '2026-12-02');
    expect(last.map(x => x.sessionId)).toEqual([s25.id]);
    expect(last[0]?.kg).toBe(30);
  });

  it('ignora la propia fecha y a la otra persona', () => {
    const d = baseData();
    const today = addSession(d, { dayId: 'lunes', date: '2026-12-02' });
    addSet(d, today, 'prensa', 'prensa.45', 'working', 120, 10);
    const other = addSession(d, { dayId: 'lunes', date: '2026-11-30', profileId: P2 });
    addSet(d, other, 'prensa', 'prensa.45', 'working', 200, 10);
    expect(lastPerformance(d, P1, 'prensa', 'prensa.45', '2026-12-02')).toEqual([]);
  });
});

describe('suggestRows', () => {
  it('sin historial: target.sets efectivas con reps = repsMax', () => {
    expect(suggestRows(ex('jalon-pecho'), [])).toEqual(
      Array.from({ length: 4 }, () => ({ type: 'working', kg: null, reps: 12 })),
    );
  });

  it('con historial copia tipos, kg y reps de la última vez', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-11-30' });
    const v = 'jalon-pecho.ancho';
    addSet(d, s, 'jalon-pecho', v, 'warmup', 25, 12);
    for (const kg of [40, 42.5, 42.5, 45]) addSet(d, s, 'jalon-pecho', v, 'working', kg, 10);
    expect(suggestRows(ex('jalon-pecho'), setsFor(d, s.id, 'jalon-pecho'))).toEqual([
      { type: 'warmup', kg: 25, reps: 12 },
      { type: 'working', kg: 40, reps: 10 },
      { type: 'working', kg: 42.5, reps: 10 },
      { type: 'working', kg: 42.5, reps: 10 },
      { type: 'working', kg: 45, reps: 10 },
    ]);
  });

  it('sin repeticiones guardadas (datos de la v2) propone repsMax', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-11-30', source: 'legacy' });
    addSet(d, s, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 45, null);
    expect(suggestRows(ex('jalon-pecho'), setsFor(d, s.id, 'jalon-pecho'))[0]).toEqual({ type: 'working', kg: 45, reps: 12 });
  });

  it('completa hasta target.sets efectivas repitiendo la última', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-11-30' });
    addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 12);
    const rows = suggestRows(ex('prensa'), setsFor(d, s.id, 'prensa'));
    expect(rows).toHaveLength(4);
    expect(rows[3]).toEqual({ type: 'working', kg: 100, reps: 12 });
  });
});

describe('findSession', () => {
  it('una sesión sin terminar de ayer no es la de hoy', () => {
    const d = baseData();
    addSession(d, { dayId: 'lunes', date: '2026-12-01', finishedAt: null });
    expect(findSession(d, P1, 'lunes', '2026-12-02')).toBeUndefined();
    expect(findSession(d, P1, 'lunes', '2026-12-01')).toBeDefined();
  });
});

describe('initialDay', () => {
  const wed = new Date(2026, 11, 2, 18); // miércoles
  const thu = new Date(2026, 11, 3, 18); // jueves

  it('prioriza la sesión sin terminar de hoy', () => {
    const d = baseData();
    addSession(d, { dayId: 'lunes', date: '2026-12-02', finishedAt: null });
    expect(initialDay(d, P1, wed)).toBe('lunes');
  });

  it('después, el día de la semana de hoy', () => {
    expect(initialDay(baseData(), P1, wed)).toBe('miercoles');
  });

  it('después, el siguiente de la rotación tras la última sesión', () => {
    const d = baseData();
    addSession(d, { dayId: 'lunes', date: '2026-11-30' });
    expect(initialDay(d, P1, thu)).toBe('martes');
    addSession(d, { dayId: 'miercoles', date: '2026-12-02' });
    expect(initialDay(d, P1, thu)).toBe('lunes');
  });

  it('si no hay nada, el primero', () => {
    expect(initialDay(baseData(), P1, thu)).toBe('lunes');
  });
});

describe('sessionSummary', () => {
  it('volumen = suma de kg × reps de efectivas con ambos valores', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-12-01' });
    addSet(d, s, 'jalon-pecho', 'jalon-pecho.ancho', 'warmup', 20, 10);
    addSet(d, s, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 40, 10);
    addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 8);
    addSet(d, s, 'prensa', 'prensa.45', 'working', null, 8);
    addSet(d, s, 'prensa', 'prensa.45', 'working', 100, null);
    expect(sessionSummary(d, s.id)).toEqual({ exercises: 2, workingSets: 4, volume: 1200 });
  });
});

describe('compareWithPrevious', () => {
  it('marca up, down, same y new por la mejor serie efectiva', () => {
    const d = baseData();
    const prev = addSession(d, { dayId: 'lunes', date: '2026-11-24' });
    addSet(d, prev, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 40, 10);
    addSet(d, prev, 'prensa', 'prensa.45', 'working', 120, 10);
    addSet(d, prev, 'remo-bajo-polea', 'remo-bajo-polea.triangulo', 'working', 50, 10);
    const now = addSession(d, { dayId: 'lunes', date: '2026-12-01' });
    addSet(d, now, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 40, 11);
    addSet(d, now, 'prensa', 'prensa.45', 'working', 110, 12);
    addSet(d, now, 'remo-bajo-polea', 'remo-bajo-polea.triangulo', 'working', 50, 10);
    addSet(d, now, 'extension-cuadriceps', 'extension-cuadriceps.bilateral', 'working', 30, 12);
    expect(compareWithPrevious(d, now.id)).toEqual({
      'jalon-pecho': 'up',
      'prensa': 'down',
      'remo-bajo-polea': 'same',
      'extension-cuadriceps': 'new',
    });
  });
});

describe('preferredVariant', () => {
  it('usa la de hoy, luego la última usada y si no la de por defecto', async () => {
    const { preferredVariant } = await import('./sessions');
    const d = baseData();
    const dom = ex('dominadas');
    expect(preferredVariant(d, P1, dom)).toBe('dominadas.libres');
    const old = addSession(d, { dayId: 'miercoles', date: '2026-11-25' });
    addSet(d, old, 'dominadas', 'dominadas.asistida', 'working', 30, 8);
    expect(preferredVariant(d, P1, dom)).toBe('dominadas.asistida');
    expect(preferredVariant(d, P2, dom)).toBe('dominadas.libres');
    const today = addSession(d, { dayId: 'miercoles', date: '2026-12-02', finishedAt: null });
    addSet(d, today, 'dominadas', 'dominadas.banda', 'working', 0, 8);
    expect(preferredVariant(d, P1, dom, today.id)).toBe('dominadas.banda');
  });
});

describe('remainingDrafts', () => {
  it('quita una fila sugerida por cada serie guardada del mismo tipo', async () => {
    const { remainingDrafts } = await import('./sessions');
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-12-02' });
    const w = addSet(d, s, 'prensa', 'prensa.45', 'warmup', 60, 12);
    const x = addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 10);
    const rows = remainingDrafts([
      { type: 'warmup', kg: 60, reps: 12 },
      { type: 'working', kg: 100, reps: 10 },
      { type: 'working', kg: 100, reps: 10 },
    ], [w, x]);
    expect(rows).toEqual([{ type: 'working', kg: 100, reps: 10 }]);
  });
});
