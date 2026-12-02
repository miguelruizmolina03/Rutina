import type { AppData } from '../domain/types';
import { migrateV2 } from './migrateV2';
import type { LoadResult, Repository, SaveResult } from './repository';
import { emptyAppData, parseAppData } from './schema';

/* Todas las páginas *.github.io de la misma cuenta comparten localStorage: clave con prefijo propio
   y nada sensible dentro. */
export const STORAGE_KEY = 'rutina:v3';
const V2_KEY = 'rutina:v2';

const safeGet = (st: Storage, key: string): string | null => {
  try { return st.getItem(key); } catch { return null; }
};

export function createLocalRepository(storage: Storage | null, now: () => Date = () => new Date()): Repository {
  function save(data: AppData): SaveResult {
    if (!storage) return { ok: false, reason: 'unavailable' };
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: e instanceof DOMException && e.name === 'QuotaExceededError' ? 'quota' : 'unavailable' };
    }
  }

  function load(): LoadResult {
    if (!storage) return { data: emptyAppData(), issue: null };
    const raw = safeGet(storage, STORAGE_KEY);
    if (raw !== null) {
      let parsed: unknown = null;
      try { parsed = JSON.parse(raw); } catch { /* se trata como corrupto */ }
      const r = parseAppData(parsed);
      if (r.ok) return { data: r.data, issue: null };
      try { storage.setItem(`${STORAGE_KEY}:descartado`, raw); } catch { /* sin espacio: se pierde la copia */ }
      return { data: emptyAppData(), issue: 'corrupt' };
    }
    const v2 = safeGet(storage, V2_KEY);
    if (v2 !== null) {
      let parsed: unknown = null;
      try { parsed = JSON.parse(v2); } catch { /* v2 ilegible: se empieza de cero */ }
      const migrated = migrateV2(parsed, now());
      if (migrated && parseAppData(migrated).ok) {
        save(migrated);
        return { data: migrated, issue: null };
      }
    }
    return { data: emptyAppData(), issue: null };
  }

  function subscribe(fn: () => void): () => void {
    const onStorage = (e: StorageEvent) => { if (e.key === STORAGE_KEY) fn(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }

  return { load, save, subscribe };
}

/** localStorage si el navegador lo permite (en algunos modos privados acceder a él lanza). */
export function browserStorage(): Storage | null {
  try {
    const st = window.localStorage;
    st.getItem(STORAGE_KEY);
    return st;
  } catch {
    return null;
  }
}
