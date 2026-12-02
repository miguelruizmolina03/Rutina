/* Carga supabase-js aparte y solo cuando hace falta, para no engordar la carga inicial de la app. */
import type { CloudConfig } from './config';
import type { Remote } from './remote';
import { CloudError } from './remote';

export function createLazyRemote(config: CloudConfig): Remote {
  let loading: Promise<Remote> | null = null;
  const get = () => {
    loading ??= import('./supabaseRemote')
      .then(m => m.createSupabaseRemote(config))
      .catch(() => {
        loading = null; // sin red al cargar: se reintenta la próxima vez
        throw new CloudError('network', 'Sin conexión');
      });
    return loading;
  };

  return {
    currentUser: async () => (await get()).currentUser(),
    onSignedOut(fn) {
      let off: (() => void) | null = null;
      let cancelled = false;
      get().then(r => { if (!cancelled) off = r.onSignedOut(fn); }).catch(() => { /* se engancha al volver a cargar */ });
      return () => { cancelled = true; off?.(); };
    },
    signIn: async (email, password) => (await get()).signIn(email, password),
    signOut: async () => (await get()).signOut(),
    requestPasswordReset: async (email, redirectTo) => (await get()).requestPasswordReset(email, redirectTo),
    recoverWithCode: async code => (await get()).recoverWithCode(code),
    updatePassword: async password => (await get()).updatePassword(password),
    mySpace: async () => (await get()).mySpace(),
    createSpace: async () => (await get()).createSpace(),
    joinSpace: async code => (await get()).joinSpace(code),
    pull: async (spaceId, table, since) => (await get()).pull(spaceId, table, since),
    push: async (spaceId, table, rows) => (await get()).push(spaceId, table, rows),
  };
}
