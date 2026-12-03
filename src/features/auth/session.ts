/* Utilidades de sesión fuera de React: enlace de recuperación y borrado de lo guardado en el móvil. */
import { emptyAppData } from '../../data/schema';
import { BACKUP_KEY } from '../../data/sync/syncState';
import type { AppData } from '../../domain/types';
import { FREE_DATES_KEY, FREE_DAY_KEY, resetFreeDay } from '../../state/freeDay';
import { resetVariantChoices } from '../../state/variantChoice';
import { DAY_EDITS_KEY, resetDayEdits } from '../../state/dayEdits';

const RECOVERY_PARAM = 'recuperar';
/** Donde guarda supabase-js la sesión (ver supabaseRemote.ts). */
export const AUTH_STORAGE_KEY = 'rutina:auth';

/** Dirección a la que vuelve el enlace del email. Tiene que estar en Redirect URLs de Supabase. */
export const recoveryRedirect = () => `${window.location.origin}${import.meta.env.BASE_URL}?${RECOVERY_PARAM}=1`;

/** Código del enlace de recuperación si la página se abrió desde él. */
export function recoveryCode(): string | null {
  const q = new URLSearchParams(window.location.search);
  return q.has(RECOVERY_PARAM) ? q.get('code') || '' : null;
}

export function clearRecoveryFromUrl() {
  history.replaceState(history.state, '', `${window.location.pathname}${window.location.hash}`);
}

/** Hay una sesión guardada en este navegador (aunque ahora no se pueda comprobar por falta de red). */
export function hasSavedSession(storage: Storage | null): boolean {
  try { return !!storage?.getItem(AUTH_STORAGE_KEY); } catch { return false; }
}

/** Borra los entrenos guardados en este móvil al cerrar sesión. Conserva el tema. */
export function wipeLocalData(store: { getSnapshot(): { data: AppData }; replaceAll(d: AppData): void }, storage: Storage | null) {
  store.replaceAll({ ...emptyAppData(), theme: store.getSnapshot().data.theme });
  for (const key of ['rutina:v2', 'rutina:v3:descartado', BACKUP_KEY, 'rutina3', FREE_DAY_KEY, FREE_DATES_KEY, DAY_EDITS_KEY, 'rutina:variantes']) {
    try { storage?.removeItem(key); } catch { /* sin acceso */ }
  }
  resetFreeDay();
  resetVariantChoices();
  resetDayEdits();
}
