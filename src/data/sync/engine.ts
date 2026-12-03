/* Sincronización con la nube, sin conexión primero.
   - La app sigue leyendo y escribiendo en localStorage al instante; esto va por detrás.
   - Cada cambio del store se convierte en filas pendientes (diff) que se suben en cuanto hay red.
   - Se baja lo cambiado desde la última vez (hora del servidor) y se mezcla: gana la última escritura,
     salvo lo pendiente de este móvil.
   - La primera vez que un navegador se junta con un espacio se comparan los datos: si este móvil tiene
     entrenos que la nube no tiene, se pregunta si juntarlos o quedarse con lo de la nube. */
import { parseAppData } from '../schema';
import type { AppData } from '../../domain/types';
import { diffData } from './diff';
import { isMine, ownProfile, sessionOwners } from './own';
import { applyRemote, joinWithCloud, liveData, localOnly } from './merge';
import { CloudError, type CloudSpace, type CloudUser, type Remote } from './remote';
import { changeKey, emptyBatch, parseRemoteRows, TABLES, type Change, type RemoteBatch } from './rows';
import { BACKUP_KEY, freshState, loadSyncState, saveSyncState, type Cursors, type SyncState } from './syncState';

/** Lo que el motor necesita del store de la app. */
export interface SyncTarget {
  getSnapshot(): { data: AppData };
  subscribe(fn: () => void): () => void;
  replaceAll(data: AppData): void;
}

export type SyncPhase = 'starting' | 'signed-out' | 'no-space' | 'choice' | 'syncing' | 'synced' | 'offline' | 'error';

export interface SyncChoice {
  /** name: la persona elegida en este móvil, cuyos entrenos pasarían a esta cuenta. */
  local: { sessions: number; sets: number; name: string };
  cloud: { sessions: number; profiles: string[] };
}

export interface SyncStatus {
  phase: SyncPhase;
  /** Hay una operación del usuario en marcha (entrar, crear o unirse a un espacio…). */
  busy: boolean;
  email: string | null;
  /** Cuenta que ha entrado: es la persona que este móvil puede editar. */
  userId: string | null;
  joinCode: string | null;
  pending: number;
  lastSyncAt: string | null;
  message: string | null;
  choice: SyncChoice | null;
}

export interface SyncOptions {
  storage: Storage | null;
  clock?: () => Date;
  /** Espera tras un cambio antes de subir, para agrupar varios toques seguidos. */
  debounceMs?: number;
  /** Cada cuánto se mira si hay cambios del otro móvil mientras la app está a la vista. */
  pollMs?: number;
}

/* Margen al pedir «lo cambiado desde»: cubre escrituras que terminan un poco después de su hora. */
const OVERLAP_MS = 2 * 60 * 1000;

const later = (a: string | null, b: string) => (a === null || Date.parse(b) > Date.parse(a) ? b : a);

function cloudAsData(local: AppData, live: ReturnType<typeof liveData>): AppData {
  return { ...local, profiles: live.profiles, sessions: live.sessions, sets: live.sets };
}

export function createSyncEngine(target: SyncTarget, remote: Remote, opts: SyncOptions) {
  const clock = opts.clock ?? (() => new Date());
  const debounceMs = opts.debounceMs ?? 1200;
  const pollMs = opts.pollMs ?? 30_000;

  let state: SyncState = loadSyncState(opts.storage);
  const pending = new Map<string, Change>(state.pending.map(c => [changeKey(c), c]));
  let status: SyncStatus = {
    phase: 'starting', busy: false, email: null, userId: null, joinCode: state.joinCode, pending: pending.size,
    lastSyncAt: state.lastSyncAt, message: null, choice: null,
  };
  const listeners = new Set<() => void>();

  /** Último estado de la app que ya está contado (subido o pendiente). null = no enlazado. */
  let base: AppData | null = null;
  let applying = false;
  let unsubTarget: (() => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | null = null;
  let again = false;
  /** Lo que había en la nube al preguntar qué hacer en la primera unión. */
  let choiceCloud: { live: ReturnType<typeof liveData>; cursors: Cursors } | null = null;
  /** Sube con cada start/stop para que lo asíncrono de un arranque anterior no pise al nuevo. */
  let generation = 0;

  const emit = () => listeners.forEach(fn => fn());
  function setStatus(patch: Partial<SyncStatus>) {
    status = { ...status, ...patch, pending: pending.size };
    emit();
  }
  function persist() {
    state = { ...state, pending: [...pending.values()] };
    saveSyncState(opts.storage, state);
  }

  /* ---- Enlace con el store ---- */

  /** Solo lo de esta cuenta se sube; lo de los demás es de solo lectura (y RLS lo rechazaría). */
  function ownChanges(changes: Change[], datas: AppData[]): Change[] {
    const me = state.userId;
    if (!me) return [];
    const owners = sessionOwners(datas, [...pending.values(), ...changes]);
    return changes.filter(c => isMine(c, me, owners));
  }

  function onTargetChange() {
    if (!base) return;
    const data = target.getSnapshot().data;
    if (applying) { base = data; return; }
    const changes = ownChanges(diffData(base, data, clock().toISOString()), [base, data]);
    base = data;
    if (changes.length === 0) return;
    for (const c of changes) pending.set(changeKey(c), c);
    persist();
    setStatus({});
    schedule(debounceMs);
  }

  function link() {
    base = target.getSnapshot().data;
    unsubTarget ??= target.subscribe(onTargetChange);
    ensureMe();
  }

  /** La persona de esta cuenta tiene que existir (si la nube aún no la tiene, se crea aquí y se sube). */
  function ensureMe() {
    const me = state.userId;
    const data = target.getSnapshot().data;
    if (!me || data.profiles.some(p => p.id === me)) return;
    target.replaceAll({ ...data, profiles: [...data.profiles, ownProfile(me, status.email, data.profiles)], activeProfileId: me });
  }

  function unlink() {
    unsubTarget?.();
    unsubTarget = null;
    base = null;
    clearTimeout(timer);
  }

  /** Mete datos que vienen de la nube sin que cuenten como cambios de este móvil. */
  function applyFromCloud(data: AppData) {
    const valid = parseAppData(data);
    if (!valid.ok) throw new CloudError('server', 'Los datos de la nube no son válidos.');
    applying = true;
    try { target.replaceAll(valid.data); } finally { applying = false; }
  }

  /* ---- Subir y bajar ---- */

  function schedule(ms: number) {
    clearTimeout(timer);
    timer = setTimeout(() => { void sync(); }, ms);
  }

  async function pushPending(spaceId: string) {
    // Pendientes de otra persona (p. ej. de antes de que cada cuenta fuera una persona) no se suben nunca.
    const mineOnly = new Set(ownChanges([...pending.values()], [target.getSnapshot().data]).map(changeKey));
    for (const k of [...pending.keys()]) if (!mineOnly.has(k)) pending.delete(k);
    const batch = [...pending.values()];
    if (batch.length === 0) return;
    for (const table of TABLES) {
      const rows = batch.filter(c => c.table === table).map(c => c.row);
      if (rows.length) await remote.push(spaceId, table, rows as never);
    }
    // Solo se quita lo subido: si mientras tanto cambió otra vez, sigue pendiente.
    for (const c of batch) if (pending.get(changeKey(c)) === c) pending.delete(changeKey(c));
    persist();
  }

  async function pullSince(spaceId: string, cursors: Cursors | null): Promise<{ batch: RemoteBatch; cursors: Cursors }> {
    const batch = emptyBatch();
    const next: Cursors = { profiles: null, sessions: null, set_logs: null, reactions: null, ...cursors };
    for (const table of TABLES) {
      const cur = cursors?.[table] ?? null;
      const since = cur ? new Date(Date.parse(cur) - OVERLAP_MS).toISOString() : null;
      const { rows } = parseRemoteRows(table, await remote.pull(spaceId, table, since));
      (batch[table] as unknown[]) = rows;
      for (const r of rows) next[table] = later(next[table], r.server_updated_at);
    }
    return { batch, cursors: next };
  }

  async function sync(): Promise<void> {
    if (!state.spaceId || !state.cursors || !base) return;
    if (running) { again = true; return running; }
    const gen = generation;
    running = (async () => {
      setStatus({ phase: 'syncing', message: null });
      try {
        do {
          again = false;
          const spaceId = state.spaceId!;
          await pushPending(spaceId);
          const { batch, cursors } = await pullSince(spaceId, state.cursors);
          if (gen !== generation || !base) return;
          const current = target.getSnapshot().data;
          const merged = applyRemote(current, batch, new Set(pending.keys()));
          if (merged !== current) applyFromCloud(merged);
          state = { ...state, cursors };
          persist();
        } while (again);
        state = { ...state, lastSyncAt: clock().toISOString() };
        persist();
        setStatus({ phase: 'synced', lastSyncAt: state.lastSyncAt });
      } catch (e) {
        if (gen === generation) handleError(e);
      }
    })();
    try { await running; } finally { running = null; }
  }

  const asCloudError = (e: unknown) =>
    e instanceof CloudError ? e : new CloudError('server', e instanceof Error ? e.message : String(e));

  function handleError(e: unknown) {
    const err = asCloudError(e);
    if (err.kind === 'network') { setStatus({ phase: 'offline', message: null }); return; }
    if (err.kind === 'auth') { dropSession(err.message); return; }
    setStatus({ phase: 'error', message: err.message });
  }

  /** Error en algo que ha pedido el usuario (entrar, unirse…): se explica sin cambiar de pantalla. */
  function failAction(e: unknown, before: SyncPhase) {
    if (base) { handleError(e); return; }
    const err = asCloudError(e);
    if (err.kind === 'auth' && status.email) { dropSession(err.message); return; }
    if (err.kind === 'network') {
      if (status.email) setStatus({ phase: 'offline', message: null });
      else setStatus({ phase: before, message: 'Sin conexión: inténtalo cuando tengas red.' });
      return;
    }
    const stay = status.phase === 'syncing' || status.phase === 'starting' ? before : status.phase;
    setStatus({ phase: stay === 'syncing' || stay === 'starting' ? 'error' : stay, message: err.message });
  }

  /** Se perdió la sesión: deja de sincronizar y obliga a juntar de nuevo al volver a entrar. */
  function dropSession(message: string | null) {
    unlink();
    choiceCloud = null;
    pending.clear();
    state = { ...state, cursors: null };
    persist();
    setStatus({ phase: 'signed-out', message, choice: null });
  }

  /* ---- Primera unión con un espacio ---- */

  function adoptSpace(space: CloudSpace) {
    if (state.spaceId !== space.id) {
      unlink();
      pending.clear();
      state = { ...state, spaceId: space.id, cursors: null };
    }
    state = { ...state, joinCode: space.joinCode };
    persist();
    setStatus({ joinCode: space.joinCode });
  }

  async function firstLink(gen: number) {
    setStatus({ phase: 'syncing', message: null, choice: null });
    const { batch, cursors } = await pullSince(state.spaceId!, null);
    if (gen !== generation) return;
    const live = liveData(batch);
    const local = target.getSnapshot().data;
    const only = localOnly(local, live, state.userId!);
    if ((live.sessions.length === 0 && live.sets.length === 0) || (only.sessions === 0 && only.sets === 0)) {
      await finishLink(joinWithCloud(local, live, true, state.userId!, status.email), live, cursors);
      return;
    }
    choiceCloud = { live, cursors };
    setStatus({
      phase: 'choice',
      choice: { local: { ...only, name: local.profiles.find(p => p.id === local.activeProfileId)?.name ?? '' }, cloud: { sessions: live.sessions.length, profiles: live.profiles.map(p => p.name) } },
    });
  }

  async function finishLink(joined: AppData, live: ReturnType<typeof liveData>, cursors: Cursors) {
    pending.clear();
    const cloud = cloudAsData(joined, live);
    for (const c of ownChanges(diffData(cloud, joined, clock().toISOString()), [cloud, joined])) pending.set(changeKey(c), c);
    state = { ...state, cursors };
    persist();
    if (joined !== target.getSnapshot().data) applyFromCloud(joined);
    choiceCloud = null;
    link();
    setStatus({ choice: null });
    await sync();
  }

  /* ---- Arranque ---- */

  async function enter(user: CloudUser, gen: number) {
    setStatus({ email: user.email, userId: user.id, message: null });
    if (state.userId !== user.id) {
      pending.clear();
      state = freshState(user.id);
      persist();
      setStatus({ joinCode: null, lastSyncAt: null });
    }
    if (!state.spaceId) {
      const space = await remote.mySpace();
      if (gen !== generation) return;
      if (!space) { setStatus({ phase: 'no-space' }); return; }
      adoptSpace(space);
    } else {
      // Puede haber cambiado de espacio desde otro móvil; sin red se sigue con el que había.
      remote.mySpace().then(space => {
        if (gen !== generation || !space) return;
        if (space.id !== state.spaceId) { adoptSpace(space); void firstLink(gen).catch(handleError); }
        else if (space.joinCode !== state.joinCode) adoptSpace(space);
      }).catch(() => { /* sin red */ });
    }
    if (!state.cursors) { await firstLink(gen); return; }
    link();
    await sync();
  }

  /** Arranca o reintenta: sesión guardada → espacio → primera unión o sincronización normal. */
  async function resume() {
    const gen = generation;
    try {
      const user = await remote.currentUser();
      if (gen !== generation) return;
      if (!user) { setStatus({ phase: 'signed-out' }); return; }
      await enter(user, gen);
    } catch (e) {
      if (gen === generation) handleError(e);
    }
  }

  /** Sincroniza si está enlazado; si se quedó a medias al arrancar (sin red), lo reintenta. */
  function kick() {
    if (base) void sync();
    else if ((status.phase === 'offline' || status.phase === 'error') && !status.busy) void resume();
  }

  const onOnline = () => kick();
  const onVisible = () => { if (document.visibilityState === 'visible') kick(); };

  async function guarded(task: (gen: number) => Promise<void>) {
    const gen = generation;
    const before = status.phase;
    setStatus({ busy: true, message: null });
    try {
      await task(gen);
    } catch (e) {
      if (gen === generation) failAction(e, before);
    } finally {
      setStatus({ busy: false });
    }
  }

  return {
    getStatus: () => status,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },

    /** Arranca y devuelve la función para pararlo (útil para useEffect). */
    start(): () => void {
      generation++;
      let alive = true;
      const offAuth = remote.onSignedOut(() => {
        if (alive && status.phase !== 'signed-out' && !status.busy) dropSession('Se ha cerrado la sesión.');
      });
      window.addEventListener('online', onOnline);
      document.addEventListener('visibilitychange', onVisible);
      const poll = setInterval(() => { if (document.visibilityState === 'visible') kick(); }, pollMs);
      void resume();
      return () => {
        alive = false;
        generation++;
        offAuth();
        window.removeEventListener('online', onOnline);
        document.removeEventListener('visibilitychange', onVisible);
        clearInterval(poll);
        unlink();
      };
    },

    signIn: (email: string, password: string) => guarded(async gen => {
      const user = await remote.signIn(email, password);
      if (gen === generation) await enter(user, gen);
    }),

    async signOut() {
      generation++;
      unlink();
      try { await remote.signOut(); } catch { /* se cierra igualmente en este navegador */ }
      choiceCloud = null;
      pending.clear();
      state = freshState();
      persist();
      setStatus({ phase: 'signed-out', email: null, userId: null, joinCode: null, lastSyncAt: null, message: null, choice: null });
    },

    createSpace: () => guarded(async gen => {
      const space = await remote.createSpace();
      if (gen !== generation) return;
      adoptSpace(space);
      await firstLink(gen);
    }),

    joinSpace: (code: string) => guarded(async gen => {
      const space = await remote.joinSpace(code);
      if (gen !== generation) return;
      adoptSpace(space);
      await firstLink(gen);
    }),

    /** Respuesta a la primera unión: juntar lo de este móvil con la nube, o quedarse solo con la nube. */
    resolveChoice: (keepLocal: boolean) => guarded(async () => {
      if (!choiceCloud) return;
      const { live, cursors } = choiceCloud;
      const local = target.getSnapshot().data;
      // Copia de lo que había: con «solo la nube» se pierde todo lo local y al juntar, lo de otras personas.
      try { opts.storage?.setItem(BACKUP_KEY, JSON.stringify(local)); } catch { /* sin espacio */ }
      await finishLink(joinWithCloud(local, live, keepLocal, state.userId!, status.email), live, cursors);
    }),

    syncNow: (): Promise<void> => (base ? sync() : resume()),

    /* ---- Contraseña olvidada ---- */

    /** Pide el enlace. Devuelve un error legible o null; nunca dice si la cuenta existe. */
    async requestPasswordReset(email: string, redirectTo: string): Promise<string | null> {
      try {
        await remote.requestPasswordReset(email, redirectTo);
        return null;
      } catch (e) {
        const err = asCloudError(e);
        return err.kind === 'network' ? 'Sin conexión: inténtalo cuando tengas red.' : err.message;
      }
    },

    /** Canjea el código del enlace: deja una sesión abierta para poner la contraseña nueva. */
    async recoverWithCode(code: string): Promise<string | null> {
      try {
        await remote.recoverWithCode(code);
        return null;
      } catch (e) {
        const err = asCloudError(e);
        return err.kind === 'network' ? 'Sin conexión: abre el enlace cuando tengas red.' : err.message;
      }
    },

    /** Guarda la contraseña nueva y entra en la app como en un inicio normal. */
    async setNewPassword(password: string): Promise<string | null> {
      try {
        await remote.updatePassword(password);
      } catch (e) {
        const err = asCloudError(e);
        return err.kind === 'network' ? 'Sin conexión: inténtalo cuando tengas red.' : err.message;
      }
      generation++;
      await resume();
      return null;
    },
  };
}

export type SyncEngine = ReturnType<typeof createSyncEngine>;
