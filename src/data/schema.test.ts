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

describe('color y foto de la persona', () => {
  const PHOTO = 'data:image/webp;base64,UklGRhIAAABXRUJQVlA4TAYAAAAvAAAAAAfQ//73v/+BiOh/AAA=';

  it('acepta los colores clásicos y una foto válida', () => {
    const d = baseData();
    d.profiles[0] = { ...d.profiles[0]!, color: 'coral', photo: PHOTO };
    expect(parseAppData(d).ok).toBe(true);
  });

  it('un color o una foto desconocidos no invalidan los datos: lima y sin foto', () => {
    for (const bad of [
      { color: 'plaid' },
      { photo: 'data:image/svg+xml;base64,PHN2Zz4=' },
      { photo: 'javascript:alert(1)' },
      { photo: `data:image/jpeg;base64,${'A'.repeat(160_000)}` },
    ]) {
      const d = baseData();
      const before = d.profiles[0]!.color;
      d.profiles[0] = { ...d.profiles[0]!, ...bad } as never;
      const r = parseAppData(d);
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      expect(r.data.profiles[0]!.color).toBe('color' in bad ? 'lime' : before);
      expect(r.data.profiles[0]!.photo).toBeUndefined();
    }
  });
});
