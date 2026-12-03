/* Estado de la sincronización en este navegador: cuenta y espacio, hasta dónde se ha bajado
   y los cambios pendientes de subir (sobreviven a cerrar la app sin cobertura). */
import { z } from 'zod';
import { TABLES, type Change, type Table } from './rows';

export const SYNC_KEY = 'rutina:v3:sync';
export const BACKUP_KEY = 'rutina:v3:antes-de-sincronizar';

export type Cursors = Record<Table, string | null>;

export interface SyncState {
  userId: string | null;
  spaceId: string | null;
  joinCode: string | null;
  /** null: este navegador aún no se ha juntado con la nube (hay que hacer la primera unión). */
  cursors: Cursors | null;
  pending: Change[];
  lastSyncAt: string | null;
}

const row = z.object({ id: z.string().min(1).max(160), deleted_at: z.string().nullable() }).passthrough();

const stateSchema = z.object({
  userId: z.string().nullable(),
  spaceId: z.string().nullable(),
  joinCode: z.string().nullable(),
  cursors: z.object({
    profiles: z.string().nullable(), sessions: z.string().nullable(), set_logs: z.string().nullable(),
    // Tabla añadida después: los navegadores ya enlazados la bajan entera la primera vez.
    reactions: z.string().nullable().default(null),
  }).nullable(),
  pending: z.array(z.object({ table: z.enum(TABLES), row })).max(200_000),
  lastSyncAt: z.string().nullable(),
});

export const freshState = (userId: string | null = null): SyncState =>
  ({ userId, spaceId: null, joinCode: null, cursors: null, pending: [], lastSyncAt: null });

export function loadSyncState(storage: Storage | null): SyncState {
  try {
    const raw = storage?.getItem(SYNC_KEY);
    if (!raw) return freshState();
    const r = stateSchema.safeParse(JSON.parse(raw));
    return r.success ? (r.data as unknown as SyncState) : freshState();
  } catch {
    return freshState();
  }
}

export function saveSyncState(storage: Storage | null, state: SyncState): void {
  try { storage?.setItem(SYNC_KEY, JSON.stringify(state)); } catch { /* sin espacio: se vuelve a juntar en la próxima carga */ }
}
