import { describe, expect, it } from 'vitest';
import type { Repository, SaveResult } from '../data/repository';
import { baseData, P1, P2 } from '../domain/fixtures';
import type { AppData } from '../domain/types';
import { createStore } from './store';

function fakeRepo(initial: AppData = baseData(), result: SaveResult = { ok: true }) {
  const saved: AppData[] = [];
  const repo: Repository = {
    load: () => ({ data: initial, issue: null }),
    save: d => { saved.push(d); return result; },
    subscribe: () => () => {},
  };
  return { repo, saved };
}

const clockAt = (d: Date) => () => d;
const jalon = { dayId: 'lunes', exerciseId: 'jalon-pecho', variantId: 'jalon-pecho.ancho' };

describe('store', () => {
  it('logSet crea la sesión de hoy solo una vez', () => {
    const { repo, saved } = fakeRepo();
    const store = createStore(repo, clockAt(new Date(2026, 11, 2, 18)));
    const a = store.logSet({ profileId: P1, ...jalon, type: 'warmup', kg: 20, reps: 12 });
    const b = store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    const { data } = store.getSnapshot();
    expect(data.sessions).toHaveLength(1);
    expect(data.sessions[0]).toMatchObject({ profileId: P1, dayId: 'lunes', date: '2026-12-02', finishedAt: null, source: 'app' });
    expect([a.order, b.order]).toEqual([0, 1]);
    expect(saved).toHaveLength(2);
  });

  it('logSet tras medianoche crea sesión nueva', () => {
    let now = new Date(2026, 11, 1, 23, 50);
    const store = createStore(fakeRepo().repo, () => now);
    store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    now = new Date(2026, 11, 2, 0, 10);
    store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    expect(store.getSnapshot().data.sessions.map(s => s.date)).toEqual(['2026-12-01', '2026-12-02']);
  });

  it('cada persona tiene su propia sesión', () => {
    const store = createStore(fakeRepo().repo, clockAt(new Date(2026, 11, 2, 18)));
    store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    store.logSet({ profileId: P2, ...jalon, type: 'working', kg: 30, reps: 10 });
    expect(store.getSnapshot().data.sessions.map(s => s.profileId)).toEqual([P1, P2]);
  });

  it('logSet en una sesión terminada la reabre', () => {
    const store = createStore(fakeRepo().repo, clockAt(new Date(2026, 11, 2, 18)));
    store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    const id = store.getSnapshot().data.sessions[0]!.id;
    store.finishSession(id);
    expect(store.getSnapshot().data.sessions[0]!.finishedAt).not.toBeNull();
    store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    expect(store.getSnapshot().data.sessions[0]!.finishedAt).toBeNull();
  });

  it('deleteSet + deshacer deja los datos igual que antes', () => {
    const store = createStore(fakeRepo().repo, clockAt(new Date(2026, 11, 2, 18)));
    store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    const second = store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 42.5, reps: 8 });
    const before = store.getSnapshot().data;
    const undo = store.deleteSet(second.id);
    expect(store.getSnapshot().data.sets).toHaveLength(1);
    undo();
    expect(store.getSnapshot().data).toEqual(before);
  });

  it('borrar la última serie quita la sesión vacía y deshacer la recupera', () => {
    const store = createStore(fakeRepo().repo, clockAt(new Date(2026, 11, 2, 18)));
    const only = store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    const before = store.getSnapshot().data;
    const undo = store.deleteSet(only.id);
    expect(store.getSnapshot().data.sessions).toEqual([]);
    undo();
    expect(store.getSnapshot().data).toEqual(before);
  });

  it('deleteSession borra sus series y deshacer las restaura', () => {
    const store = createStore(fakeRepo().repo, clockAt(new Date(2026, 11, 2, 18)));
    store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    const before = store.getSnapshot().data;
    const undo = store.deleteSession(before.sessions[0]!.id);
    expect(store.getSnapshot().data.sets).toEqual([]);
    undo();
    expect(store.getSnapshot().data).toEqual(before);
  });

  it('si guardar falla, el estado en memoria cambia y saveError = quota', () => {
    const store = createStore(fakeRepo(baseData(), { ok: false, reason: 'quota' }).repo, clockAt(new Date(2026, 11, 2, 18)));
    store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    expect(store.getSnapshot().data.sets).toHaveLength(1);
    expect(store.getSnapshot().saveError).toBe('quota');
  });

  it('updateSet cambia updatedAt y no createdAt', () => {
    let now = new Date(2026, 11, 2, 18, 0);
    const store = createStore(fakeRepo().repo, () => now);
    const s = store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    now = new Date(2026, 11, 2, 18, 5);
    store.updateSet(s.id, { kg: 45 });
    const after = store.getSnapshot().data.sets[0]!;
    expect(after.kg).toBe(45);
    expect(after.createdAt).toBe(s.createdAt);
    expect(after.updatedAt).not.toBe(s.updatedAt);
  });

  it('renameProfile recorta y vuelve a «Persona N» si queda vacío', () => {
    const store = createStore(fakeRepo().repo, clockAt(new Date()));
    store.renameProfile(P2, '   ');
    store.renameProfile(P1, '  Carla Martínez de la Fuente Larga  ');
    const names = store.getSnapshot().data.profiles.map(p => p.name);
    expect(names).toEqual(['Carla Martínez de la Fue', 'Persona 2']);
  });

  it('avisa a los suscriptores y la instantánea cambia de identidad', () => {
    const store = createStore(fakeRepo().repo, clockAt(new Date()));
    let calls = 0;
    store.subscribe(() => calls++);
    const before = store.getSnapshot();
    store.setTheme('dark');
    expect(calls).toBe(1);
    expect(store.getSnapshot()).not.toBe(before);
    expect(store.getSnapshot().data.theme).toBe('dark');
  });

  it('addSet añade una serie a una sesión antigua al final de su ejercicio', () => {
    const d = baseData();
    d.sessions.push({ id: 'old', profileId: P1, dayId: 'lunes', date: '2026-11-20', startedAt: '2026-11-20T18:00:00.000Z', finishedAt: '2026-11-20T19:00:00.000Z', source: 'app' });
    const store = createStore(fakeRepo(d).repo, clockAt(new Date(2026, 11, 2, 18)));
    const a = store.addSet('old', 'prensa', 'prensa.45', { type: 'working', kg: 100, reps: 10 });
    const b = store.addSet('old', 'prensa', 'prensa.45', { type: 'working', kg: 110, reps: 8 });
    expect([a?.order, b?.order]).toEqual([0, 1]);
    expect(store.getSnapshot().data.sessions).toHaveLength(1);
    expect(store.addSet('no-existe', 'prensa', 'prensa.45', { type: 'working', kg: 1, reps: 1 })).toBeNull();
  });

  it('si otra pestaña deja datos que esta no entiende, se quedan los que había (no se borra la nube)', () => {
    const data = baseData();
    let issue: 'corrupt' | null = null;
    const repo: Repository = {
      load: () => (issue ? { data: { ...baseData(), profiles: [] }, issue } : { data, issue: null }),
      save: () => ({ ok: true }),
      subscribe: () => () => {},
    };
    const store = createStore(repo, clockAt(new Date(2026, 11, 2, 18)));
    let emitted = 0;
    store.subscribe(() => emitted++);
    issue = 'corrupt';
    store.reload();
    expect(store.getSnapshot().data).toBe(data);
    expect(emitted).toBe(0);
  });

  it('borrar todo quita sesiones y series pero conserva las personas', () => {
    const { repo } = fakeRepo();
    const store = createStore(repo, clockAt(new Date(2026, 11, 2, 18)));
    store.setProfileColor(P2, 'coral');
    store.logSet({ profileId: P1, ...jalon, type: 'working', kg: 40, reps: 10 });
    store.clearAll();
    const { data } = store.getSnapshot();
    expect(data.sessions).toEqual([]);
    expect(data.sets).toEqual([]);
    expect(data.profiles.map(p => [p.id, p.color])).toEqual([[P1, 'lime'], [P2, 'coral']]);
  });
});
