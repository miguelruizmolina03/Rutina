/* Frontera de datos. Hoy la implementa localStorage; en la fase 2, Supabase. */
import type { AppData } from '../domain/types';

export type SaveResult = { ok: true } | { ok: false; reason: 'quota' | 'unavailable' };
export type LoadResult = { data: AppData; issue: 'corrupt' | null };

export interface Repository {
  load(): LoadResult;
  save(data: AppData): SaveResult;
  /** Avisa cuando los datos cambian fuera de esta pestaña. Devuelve la función para dejar de escuchar. */
  subscribe(fn: () => void): () => void;
}
