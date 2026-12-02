import { describe, expect, it } from 'vitest';
import { parseHash, toHash } from './useHashRoute';

describe('rutas por hash', () => {
  it('interpreta las rutas de la app', () => {
    expect(parseHash('#/entreno/lunes/jalon-pecho')).toEqual({ tab: 'entreno', dayId: 'lunes', exerciseId: 'jalon-pecho' });
    expect(parseHash('#/entreno/martes')).toEqual({ tab: 'entreno', dayId: 'martes' });
    expect(parseHash('#/historial')).toEqual({ tab: 'historial' });
    expect(parseHash('#/historial/abc-123')).toEqual({ tab: 'historial', sessionId: 'abc-123' });
    expect(parseHash('#/ajustes')).toEqual({ tab: 'ajustes' });
  });

  it('sin hash o con uno desconocido va a entreno', () => {
    expect(parseHash('')).toEqual({ tab: 'entreno' });
    expect(parseHash('#/loquesea')).toEqual({ tab: 'entreno' });
  });

  it('acepta los enlaces de la v2 (#martes)', () => {
    expect(parseHash('#martes')).toEqual({ tab: 'entreno', dayId: 'martes' });
    expect(parseHash('#jueves')).toEqual({ tab: 'entreno' });
  });

  it('toHash es la inversa de parseHash', () => {
    for (const h of ['#/entreno', '#/entreno/lunes', '#/entreno/lunes/jalon-pecho', '#/historial', '#/historial/s1', '#/ajustes']) {
      expect(toHash(parseHash(h))).toBe(h);
    }
  });

  it('decodifica y codifica segmentos', () => {
    expect(parseHash('#/historial/a%20b')).toEqual({ tab: 'historial', sessionId: 'a b' });
    expect(toHash({ tab: 'historial', sessionId: 'a b' })).toBe('#/historial/a%20b');
  });
});
