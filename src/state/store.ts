/* Estado de la app. Todas las acciones crean un AppData nuevo (inmutable) y lo guardan en el repositorio.
   Si guardar falla, la app sigue funcionando en memoria y saveError lo cuenta. */
import type { LoadResult, Repository } from '../data/repository';
import { LIMITS } from '../data/schema';
import { newId } from '../domain/id';
import type { FrameId } from '../domain/frames';
import { reactionId, type ReactionKind } from '../domain/reactions';
import { findSession, localDate } from '../domain/sessions';
import type { AppData, Profile, ProfileColor, Session, SetDraft, SetLog, SetType, Theme } from '../domain/types';

export interface Snapshot {
  data: AppData;
  saveError: 'quota' | 'unavailable' | null;
  loadIssue: LoadResult['issue'];
}

export interface LogSetInput {
  profileId: string;
  dayId: string;
  exerciseId: string;
  variantId: string;
  type: SetType;
  kg: number | null;
  reps: number | null;
}

export type SetPatch = Partial<Pick<SetLog, 'type' | 'kg' | 'reps' | 'variantId'>>;
type Undo = () => void;

/** Inserta de nuevo un elemento en la posición que tenía. */
const reinsert = <T>(list: T[], item: T, index: number): T[] => [...list.slice(0, index), item, ...list.slice(index)];

export function createStore(repo: Repository, clock: () => Date = () => new Date()) {
  const loaded = repo.load();
  let snapshot: Snapshot = { data: loaded.data, saveError: null, loadIssue: loaded.issue };
  const listeners = new Set<() => void>();

  const emit = () => listeners.forEach(fn => fn());
  const stamp = () => clock().toISOString();

  function commit(data: AppData) {
    const r = repo.save(data);
    snapshot = { ...snapshot, data, saveError: r.ok ? null : r.reason };
    emit();
  }

  const update = (fn: (d: AppData) => AppData) => commit(fn(snapshot.data));

  function logSet(input: LogSetInput): SetLog {
    const now = clock();
    const at = now.toISOString();
    let data = snapshot.data;
    let session = findSession(data, input.profileId, input.dayId, localDate(now));
    if (!session || session.source !== 'app') {
      session = { id: newId(), profileId: input.profileId, dayId: input.dayId, date: localDate(now), startedAt: at, finishedAt: null, source: 'app' };
      data = { ...data, sessions: [...data.sessions, session] };
    } else if (session.finishedAt) {
      const id = session.id;
      data = { ...data, sessions: data.sessions.map(s => (s.id === id ? { ...s, finishedAt: null } : s)) };
    }
    const sid = session.id;
    const order = data.sets.filter(x => x.sessionId === sid && x.exerciseId === input.exerciseId)
      .reduce((max, x) => Math.max(max, x.order + 1), 0);
    const set: SetLog = {
      id: newId(), sessionId: sid, exerciseId: input.exerciseId, variantId: input.variantId,
      order, type: input.type, kg: input.kg, reps: input.reps, createdAt: at, updatedAt: at,
    };
    commit({ ...data, sets: [...data.sets, set] });
    return set;
  }

  /** Añade una serie a una sesión ya existente (corregir el historial). */
  function addSet(sessionId: string, exerciseId: string, variantId: string, draft: SetDraft): SetLog | null {
    const d = snapshot.data;
    if (!d.sessions.some(s => s.id === sessionId)) return null;
    const at = stamp();
    const order = d.sets.filter(x => x.sessionId === sessionId && x.exerciseId === exerciseId)
      .reduce((max, x) => Math.max(max, x.order + 1), 0);
    const set: SetLog = { id: newId(), sessionId, exerciseId, variantId, order, ...draft, createdAt: at, updatedAt: at };
    commit({ ...d, sets: [...d.sets, set] });
    return set;
  }

  function updateSet(id: string, patch: SetPatch) {
    const at = stamp();
    update(d => ({ ...d, sets: d.sets.map(x => (x.id === id ? { ...x, ...patch, updatedAt: at } : x)) }));
  }

  function deleteSet(id: string): Undo {
    const d = snapshot.data;
    const setIndex = d.sets.findIndex(x => x.id === id);
    const set = d.sets[setIndex];
    if (!set) return () => {};
    const sets = d.sets.filter(x => x.id !== id);
    const sessionIndex = d.sessions.findIndex(s => s.id === set.sessionId);
    const session = d.sessions[sessionIndex];
    const dropSession = !!session && session.source === 'app' && !sets.some(x => x.sessionId === session.id);
    commit({ ...d, sets, sessions: dropSession ? d.sessions.filter(s => s.id !== set.sessionId) : d.sessions });
    return () => update(cur => ({
      ...cur,
      sessions: dropSession && session && !cur.sessions.some(s => s.id === session.id) ? reinsert(cur.sessions, session, sessionIndex) : cur.sessions,
      sets: cur.sets.some(x => x.id === id) ? cur.sets : reinsert(cur.sets, set, setIndex),
    }));
  }

  function deleteSession(id: string): Undo {
    const d = snapshot.data;
    const index = d.sessions.findIndex(s => s.id === id);
    const session = d.sessions[index];
    if (!session) return () => {};
    const removed = d.sets.map((x, i) => [x, i] as const).filter(([x]) => x.sessionId === id);
    commit({ ...d, sessions: d.sessions.filter(s => s.id !== id), sets: d.sets.filter(x => x.sessionId !== id) });
    return () => update(cur => {
      if (cur.sessions.some(s => s.id === id)) return cur;
      let sets = cur.sets;
      for (const [x, i] of removed) sets = reinsert(sets, x, i);
      return { ...cur, sessions: reinsert(cur.sessions, session, index), sets };
    });
  }

  const patchSession = (id: string, patch: Partial<Session>) =>
    update(d => ({ ...d, sessions: d.sessions.map(s => (s.id === id ? { ...s, ...patch } : s)) }));

  const patchProfile = (id: string, patch: (p: Profile) => Profile) =>
    update(d => ({ ...d, profiles: d.profiles.map(p => (p.id === id ? patch(p) : p)) }));

  return {
    getSnapshot: () => snapshot,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
    /** Vuelve a leer del repositorio (cambios hechos en otra pestaña). */
    reload() {
      const r = repo.load();
      // Si otra pestaña dejó algo que esta no entiende (p. ej. una versión más nueva de la app),
      // se conservan los datos que ya hay en memoria: empezar de cero aquí borraría también la nube.
      if (r.issue) return;
      snapshot = { ...snapshot, data: r.data, loadIssue: null };
      emit();
    },
    logSet,
    addSet,
    updateSet,
    deleteSet,
    deleteSession,
    finishSession: (id: string) => patchSession(id, { finishedAt: stamp() }),
    reopenSession: (id: string) => patchSession(id, { finishedAt: null }),
    setActiveProfile: (id: string) => update(d => (d.profiles.some(p => p.id === id) ? { ...d, activeProfileId: id } : d)),
    renameProfile(id: string, name: string) {
      const index = snapshot.data.profiles.findIndex(p => p.id === id);
      const clean = name.trim().slice(0, LIMITS.nameMax).trim();
      patchProfile(id, p => ({ ...p, name: clean || `Persona ${index + 1}` }));
    },
    setProfileColor: (id: string, color: ProfileColor) => patchProfile(id, p => ({ ...p, color })),
    /** Pone la foto (ya recortada y comprimida) o, con null, vuelve a la inicial. */
    setProfilePhoto: (id: string, photo: string | null) => patchProfile(id, p => {
      if (photo) return { ...p, photo };
      const next = { ...p };
      delete next.photo;
      return next;
    }),
    setTheme: (theme: Theme) => update(d => ({ ...d, theme })),
    /** Marco alrededor de la foto; null lo quita. Comprobar antes que está desbloqueado (lo hace la pantalla). */
    setProfileFrame: (id: string, frame: FrameId | null) => patchProfile(id, p => {
      if (frame) return { ...p, frame };
      const next = { ...p };
      delete next.frame;
      return next;
    }),
    /** Temporizador de descanso: opcional, apagado si no se enciende. */
    setRestTimer: (on: boolean) => update(d => {
      if (on) return { ...d, restTimer: true };
      const next = { ...d };
      delete next.restTimer;
      return next;
    }),
    /** Pone o quita una reacción de una persona a un entreno. */
    toggleReaction(sessionId: string, profileId: string, kind: ReactionKind) {
      const id = reactionId(sessionId, profileId, kind);
      update(d => {
        if (d.reactions.some(r => r.id === id)) return { ...d, reactions: d.reactions.filter(r => r.id !== id) };
        if (!d.sessions.some(s => s.id === sessionId)) return d;
        return { ...d, reactions: [...d.reactions, { id, sessionId, profileId, kind, createdAt: stamp() }] };
      });
    },
    replaceAll: (data: AppData) => commit(data),
    /** Borra sesiones y series (de todos, o solo de una persona); las personas se quedan. */
    clearAll(onlyProfileId?: string) {
      const d = snapshot.data;
      if (!onlyProfileId) { commit({ ...d, sessions: [], sets: [], reactions: [] }); return; }
      const gone = new Set(d.sessions.filter(s => s.profileId === onlyProfileId).map(s => s.id));
      commit({ ...d, sessions: d.sessions.filter(s => !gone.has(s.id)), sets: d.sets.filter(x => !gone.has(x.sessionId)) });
    },
    dismissLoadIssue() {
      snapshot = { ...snapshot, loadIssue: null };
      emit();
    },
  };
}

export type Store = ReturnType<typeof createStore>;
