import type { AppData } from '../domain/types';
import { parseAppData } from './schema';

const MAX_BYTES = 5 * 1024 * 1024;

export const exportJson = (data: AppData): string => JSON.stringify(data, null, 2);

export type ImportResult =
  | { ok: true; data: AppData; summary: { sessions: number; sets: number; profiles: string[] } }
  | { ok: false; error: string };

export function importJson(text: string): ImportResult {
  if (new TextEncoder().encode(text).length > MAX_BYTES) return { ok: false, error: 'El archivo pasa de 5 MB.' };
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, error: 'El archivo no es un JSON válido.' }; }
  const r = parseAppData(raw);
  if (!r.ok) return { ok: false, error: 'El archivo no es una copia de Rutina o es de otra versión.' };
  return {
    ok: true,
    data: r.data,
    summary: { sessions: r.data.sessions.length, sets: r.data.sets.length, profiles: r.data.profiles.map(p => p.name) },
  };
}
