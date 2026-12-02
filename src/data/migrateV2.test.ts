import { describe, expect, it } from 'vitest';
import { migrateV2 } from './migrateV2';
import { parseAppData } from './schema';

const now = new Date(2026, 11, 2, 10);

describe('migrateV2', () => {
  it('convierte los kg por posición en una sesión legacy con una serie efectiva', () => {
    const data = migrateV2({
      names: ['Ana', 'Luis'], active: 1, theme: 'dark',
      people: [{ done: { lunes0: true }, kg: { lunes0: '37,5', lunes4: '' } }, { done: {}, kg: { martes2: 'abc' } }],
    }, now);
    expect(data).not.toBeNull();
    if (!data) return;
    expect(parseAppData(data).ok).toBe(true);
    expect(data.profiles.map(p => p.name)).toEqual(['Ana', 'Luis']);
    expect(data.activeProfileId).toBe(data.profiles[1]!.id);
    expect(data.theme).toBe('dark');
    expect(data.sessions).toHaveLength(1);
    const [s] = data.sessions;
    expect(s).toMatchObject({ profileId: data.profiles[0]!.id, dayId: 'lunes', source: 'legacy', date: '2026-12-01' });
    expect(data.sets).toEqual([expect.objectContaining({
      sessionId: s!.id, exerciseId: 'jalon-pecho', variantId: 'jalon-pecho.ancho', type: 'working', kg: 37.5, reps: null,
    })]);
  });

  it('ignora kg fuera de rango o mal escritos y redondea a 0,25', () => {
    const data = migrateV2({ names: ['A', 'B'], people: [{ kg: { lunes1: '1.2,3', lunes2: '2000', lunes3: '41.3', miercoles5: ' 20 ' } }, {}] }, now);
    expect(data?.sets.map(x => [x.exerciseId, x.kg])).toEqual([['press-maquina-abierto', 41.25], ['gemelos', 20]]);
  });

  it('devuelve null con basura', () => {
    expect(migrateV2('x', now)).toBeNull();
    expect(migrateV2([], now)).toBeNull();
    expect(migrateV2(null, now)).toBeNull();
  });
});
