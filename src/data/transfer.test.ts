import { describe, expect, it } from 'vitest';
import { addSession, addSet, baseData } from '../domain/fixtures';
import { exportJson, importJson } from './transfer';

describe('exportar e importar', () => {
  it('ida y vuelta conserva los datos', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'martes', date: '2026-12-01' });
    addSet(d, s, 'press-militar', 'press-militar.mancuernas', 'working', 16, 10);
    const r = importJson(exportJson(d));
    expect(r).toEqual({ ok: true, data: d, summary: { sessions: 1, sets: 1, profiles: ['Ana', 'Luis'] } });
  });

  it('rechaza archivos de más de 5 MB', () => {
    const r = importJson(' '.repeat(5 * 1024 * 1024 + 1));
    expect(r).toEqual({ ok: false, error: 'El archivo pasa de 5 MB.' });
  });

  it('rechaza JSON inválido', () => {
    expect(importJson('{')).toEqual({ ok: false, error: 'El archivo no es un JSON válido.' });
  });

  it('rechaza otro esquema', () => {
    const r = importJson(JSON.stringify({ hola: 1 }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/copia de Rutina/);
  });
});
