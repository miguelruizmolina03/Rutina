/* Implementación de Remote con Supabase. En la página solo van la URL y la clave pública (publishable/anon):
   la seguridad la ponen las políticas RLS de supabase/schema.sql. */
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { CloudConfig } from './config';
import { CloudError, type CloudSpace, type CloudUser, type Remote } from './remote';
import type { RowOf, Table } from './rows';

const PAGE = 1000;
const CHUNK = 500;

interface ErrorLike { message?: string; code?: string; status?: number; name?: string }

function toCloudError(e: unknown): CloudError {
  if (e instanceof CloudError) return e;
  const err = (e ?? {}) as ErrorLike;
  const msg = err.message ?? String(e);
  if ((typeof navigator !== 'undefined' && !navigator.onLine) || /fetch|network|load failed|timeout/i.test(msg) || err.name === 'AuthRetryableFetchError') {
    return new CloudError('network', 'Sin conexión');
  }
  if (err.status === 401 || err.code === 'PGRST301' || err.code === 'PGRST303' || /jwt/i.test(msg)) {
    return new CloudError('auth', 'La sesión ha caducado. Vuelve a entrar.');
  }
  return new CloudError('server', msg);
}

const user = (u: { id: string; email?: string | undefined }): CloudUser => ({ id: u.id, email: u.email ?? '' });

const spaceSchema = z.object({ id: z.string().uuid(), join_code: z.string().min(4).max(32) });
const memberSchema = z.object({ space_id: z.string().uuid(), spaces: spaceSchema.pick({ join_code: true }) });

export function createSupabaseRemote(config: CloudConfig): Remote {
  const sb = createClient(config.url, config.key, {
    // PKCE: el enlace de recuperación vuelve con ?code= (no con #token, que chocaría con las rutas por hash)
    // y solo se puede canjear en el navegador que lo pidió.
    auth: { storageKey: 'rutina:auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: 'pkce' },
  });

  async function uid(): Promise<string> {
    const { data } = await sb.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new CloudError('auth', 'Hace falta entrar con tu cuenta.');
    return id;
  }

  async function spaceById(id: string): Promise<CloudSpace> {
    const { data, error } = await sb.from('spaces').select('id, join_code').eq('id', id).single();
    if (error) throw toCloudError(error);
    const s = spaceSchema.parse(data);
    return { id: s.id, joinCode: s.join_code };
  }

  return {
    async currentUser() {
      const { data } = await sb.auth.getSession();
      return data.session ? user(data.session.user) : null;
    },

    onSignedOut(fn) {
      const { data } = sb.auth.onAuthStateChange(event => {
        // Supabase pide no llamar a su API dentro de este aviso: se difiere.
        if (event === 'SIGNED_OUT') window.setTimeout(fn, 0);
      });
      return () => data.subscription.unsubscribe();
    },

    async signIn(email, password) {
      let result;
      try {
        result = await sb.auth.signInWithPassword({ email: email.trim(), password });
      } catch (e) {
        throw toCloudError(e);
      }
      const { data, error } = result;
      if (error) {
        if (/invalid login credentials/i.test(error.message)) throw new CloudError('credentials', 'Email o contraseña incorrectos.');
        if (/email not confirmed/i.test(error.message)) throw new CloudError('credentials', 'Falta confirmar el email: busca el correo de Supabase.');
        throw toCloudError(error);
      }
      return user(data.user);
    },

    async signOut() {
      // scope local: cierra en este navegador aunque no haya red.
      await sb.auth.signOut({ scope: 'local' });
    },

    async requestPasswordReset(email, redirectTo) {
      let error;
      try {
        ({ error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo }));
      } catch (e) {
        throw toCloudError(e);
      }
      if (!error) return;
      if (error.status === 429) throw new CloudError('server', 'Se han pedido demasiados enlaces. Espera un rato y vuelve a probar.');
      const err = toCloudError(error);
      if (err.kind === 'network') throw err;
      // Cualquier otro error (p. ej. email desconocido) se calla: no se revela qué cuentas existen.
    },

    async recoverWithCode(code) {
      let result;
      try {
        result = await sb.auth.exchangeCodeForSession(code);
      } catch (e) {
        throw toCloudError(e);
      }
      if (result.error || !result.data.user) {
        const err = toCloudError(result.error);
        if (err.kind === 'network') throw err;
        throw new CloudError('credentials', 'El enlace ha caducado, ya se usó o se abrió en otro navegador. Pide otro desde el mismo móvil.');
      }
      return user(result.data.user);
    },

    async updatePassword(password) {
      let error;
      try {
        ({ error } = await sb.auth.updateUser({ password }));
      } catch (e) {
        throw toCloudError(e);
      }
      if (!error) return;
      if (/different from the old|same_password/i.test(`${error.message} ${error.code ?? ''}`)) {
        throw new CloudError('credentials', 'La contraseña nueva tiene que ser distinta de la anterior.');
      }
      if (/weak|short|characters|length/i.test(error.message)) {
        throw new CloudError('credentials', 'La contraseña es demasiado débil: usa al menos 10 caracteres.');
      }
      throw toCloudError(error);
    },

    async mySpace() {
      const me = await uid();
      const { data, error } = await sb.from('space_members').select('space_id, spaces(join_code)')
        .eq('user_id', me).order('joined_at', { ascending: true }).limit(1);
      if (error) throw toCloudError(error);
      if (!data?.length) return null;
      const m = memberSchema.parse(data[0]);
      return { id: m.space_id, joinCode: m.spaces.join_code };
    },

    async createSpace() {
      const { data, error } = await sb.rpc('create_space');
      if (error) throw toCloudError(error);
      return spaceById(z.string().uuid().parse(data));
    },

    async joinSpace(code) {
      const { data, error } = await sb.rpc('join_space', { code });
      if (error) {
        if (error.code === 'P0002' || /código no válido/i.test(error.message)) throw new CloudError('not-found', 'No hay ningún espacio con ese código.');
        throw toCloudError(error);
      }
      return spaceById(z.string().uuid().parse(data));
    },

    async pull(spaceId: string, table: Table, since: string | null) {
      const out: unknown[] = [];
      for (let from = 0; ; from += PAGE) {
        let q = sb.from(table).select('*').eq('space_id', spaceId);
        if (since) q = q.gt('server_updated_at', since);
        const { data, error } = await q.order('server_updated_at', { ascending: true }).order('id', { ascending: true }).range(from, from + PAGE - 1);
        if (error) throw toCloudError(error);
        out.push(...(data ?? []));
        if (!data || data.length < PAGE) return out;
      }
    },

    async push<T extends Table>(spaceId: string, table: T, rows: RowOf[T][]) {
      for (let i = 0; i < rows.length; i += CHUNK) {
        const chunk = rows.slice(i, i + CHUNK).map(r => ({ ...r, space_id: spaceId }));
        let res;
        try {
          res = await sb.from(table).upsert(chunk, { onConflict: 'space_id,id' });
        } catch (e) {
          throw toCloudError(e);
        }
        if (res.error) throw toCloudError(res.error);
      }
    },
  };
}
