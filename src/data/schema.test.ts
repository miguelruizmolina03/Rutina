import { describe, expect, it } from 'vitest';
import { addSession, addSet, baseData } from '../domain/fixtures';
import { emptyAppData, parseAppData } from './schema';

describe('parseAppData', () => {
  it('acepta emptyAppData()', () => {
    expect(parseAppData(emptyAppData()).ok).toBe(true);
  });

  it('acepta datos con sesiones y series', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-12-01' });
    addSet(d, s, 'prensa', 'prensa.45', 'working', 102.5, 10);
    expect(parseAppData(d)).toEqual({ ok: true, data: d });
  });

  const withSet = (patch: Record<string, unknown>) => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-12-01' });
    Object.assign(addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 10), patch);
    return d;
  };

  it('rechaza kg negativo, kg > 999, kg que no es múltiplo de 0,25 y reps decimales', () => {
    expect(parseAppData(withSet({ kg: -1 })).ok).toBe(false);
    expect(parseAppData(withSet({ kg: 1000 })).ok).toBe(false);
    expect(parseAppData(withSet({ kg: 10.3 })).ok).toBe(false);
    expect(parseAppData(withSet({ reps: 8.5 })).ok).toBe(false);
  });

  it('rechaza nombres de más de 24 caracteres', () => {
    const d = baseData();
    d.profiles[0]!.name = 'x'.repeat(25);
    expect(parseAppData(d).ok).toBe(false);
  });

  it('rechaza schemaVersion distinto de 3', () => {
    expect(parseAppData({ ...baseData(), schemaVersion: 2 }).ok).toBe(false);
  });

  it('rechaza referencias rotas', () => {
    const d = baseData();
    d.activeProfileId = 'nadie';
    expect(parseAppData(d).ok).toBe(false);
    const e = withSet({ sessionId: 'no-existe' });
    expect(parseAppData(e).ok).toBe(false);
  });

  it('devuelve un mensaje en español', () => {
    const r = parseAppData('basura');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/formato/);
  });
});
