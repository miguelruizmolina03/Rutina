/* Solo para pruebas: un «Supabase» en memoria con espacios, miembros, RLS simplificada y hora de servidor,
   y almacenamiento en memoria para simular varios móviles. */
import { CloudError, type CloudSpace, type CloudUser, type Remote } from './remote';
import { TABLES, type RowOf, type Table } from './rows';

export class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  getItem(key: string) { return this.map.get(key) ?? null; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  removeItem(key: string) { this.map.delete(key); }
  setItem(key: string, value: string) { this.map.set(key, String(value)); }
}

type StoredRow = Record<string, unknown> & { id: string; server_updated_at: string };

export function createFakeServer() {
  let clock = Date.parse('2026-12-02T10:00:00Z');
  let codes = 0;
  const users = new Map<string, { id: string; password: string }>();
  /** Enlaces de recuperación enviados: código → email. */
  const resetCodes = new Map<string, string>();
  const mail: Array<{ to: string; code: string; redirectTo: string }> = [];
  const spaces = new Map<string, { joinCode: string; members: string[] }>();
  const tables: Record<Table, Map<string, StoredRow>> = { profiles: new Map(), sessions: new Map(), set_logs: new Map() };
  const server = { online: true };

  const tick = () => new Date((clock += 1000)).toISOString().replace('Z', '+00:00');
  const offline = () => { if (!server.online) throw new CloudError('network', 'Sin conexión'); };
  const spaceOf = (uid: string): CloudSpace | null => {
    for (const [id, s] of spaces) if (s.members.includes(uid)) return { id, joinCode: s.joinCode };
    return null;
  };

  function addUser(email: string, password: string) {
    users.set(email, { id: `u-${users.size + 1}`, password });
  }

  /** Un móvil: su propia sesión iniciada contra el mismo servidor. */
  function device(): Remote & { expire(): void } {
    let me: CloudUser | null = null;
    const onOut = new Set<() => void>();
    const need = () => {
      offline();
      if (!me) throw new CloudError('auth', 'La sesión ha caducado. Vuelve a entrar.');
      return me;
    };
    const member = (spaceId: string) => {
      const u = need();
      if (!spaces.get(spaceId)?.members.includes(u.id)) throw new CloudError('server', 'permiso denegado (RLS)');
    };
    return {
      expire() { me = null; onOut.forEach(fn => fn()); },
      async currentUser() { return me; },
      onSignedOut(fn) { onOut.add(fn); return () => { onOut.delete(fn); }; },
      async signIn(email, password) {
        offline();
        const u = users.get(email.trim());
        if (!u || u.password !== password) throw new CloudError('credentials', 'Email o contraseña incorrectos.');
        me = { id: u.id, email: email.trim() };
        return me;
      },
      async signOut() { me = null; },
      async requestPasswordReset(email, redirectTo) {
        offline();
        const known = users.has(email.trim());
        if (!known) return; // no revela si existe
        const code = `reset-${resetCodes.size + 1}`;
        resetCodes.set(code, email.trim());
        mail.push({ to: email.trim(), code, redirectTo });
      },
      async recoverWithCode(code) {
        offline();
        const email = resetCodes.get(code);
        if (!email) throw new CloudError('credentials', 'El enlace ha caducado, ya se usó o se abrió en otro navegador. Pide otro desde el mismo móvil.');
        resetCodes.delete(code);
        me = { id: users.get(email)!.id, email };
        return me;
      },
      async updatePassword(password) {
        const u = need();
        const entry = [...users].find(([, v]) => v.id === u.id);
        if (!entry) throw new CloudError('auth', 'La sesión ha caducado. Vuelve a entrar.');
        if (entry[1].password === password) throw new CloudError('credentials', 'La contraseña nueva tiene que ser distinta de la anterior.');
        entry[1].password = password;
      },
      async mySpace() { return spaceOf(need().id); },
      async createSpace() {
        const u = need();
        const existing = spaceOf(u.id);
        if (existing) return existing;
        const id = `space-${spaces.size + 1}`;
        const joinCode = `CODE${++codes}ABCDEF`;
        spaces.set(id, { joinCode, members: [u.id] });
        return { id, joinCode };
      },
      async joinSpace(code) {
        const u = need();
        const entry = [...spaces].find(([, s]) => s.joinCode === code.trim().toUpperCase());
        if (!entry) throw new CloudError('not-found', 'No hay ningún espacio con ese código.');
        for (const s of spaces.values()) s.members = s.members.filter(m => m !== u.id);
        entry[1].members.push(u.id);
        return { id: entry[0], joinCode: entry[1].joinCode };
      },
      async pull(spaceId, table, since) {
        member(spaceId);
        return [...tables[table].entries()]
          .filter(([k, r]) => k.startsWith(`${spaceId}:`) && (!since || Date.parse(r.server_updated_at) > Date.parse(since)))
          .map(([, r]) => structuredClone(r))
          .sort((a, b) => Date.parse(a.server_updated_at) - Date.parse(b.server_updated_at));
      },
      async push<T extends Table>(spaceId: string, table: T, rows: RowOf[T][]) {
        member(spaceId);
        for (const r of rows) tables[table].set(`${spaceId}:${r.id}`, { ...(structuredClone(r) as unknown as StoredRow), space_id: spaceId, server_updated_at: tick() });
      },
    };
  }

  /** Filas vivas de un espacio, para comprobar lo que hay «en la nube». */
  function live(spaceId: string, table: Table) {
    return [...tables[table].entries()].filter(([k, r]) => k.startsWith(`${spaceId}:`) && !r.deleted_at).map(([, r]) => r);
  }

  return { server, addUser, device, live, spaces, mail, tables: TABLES };
}
