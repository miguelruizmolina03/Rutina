import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Repository } from '../repository';
import { addSession, addSet, baseData } from '../../domain/fixtures';
import type { AppData } from '../../domain/types';
import { createStore } from '../../state/store';
import { createSyncEngine } from './engine';
import { SYNC_KEY } from './syncState';
import { createFakeServer, MemoryStorage } from './testing';

const jalon = { dayId: 'lunes', exerciseId: 'jalon-pecho', variantId: 'jalon-pecho.ancho' };

function memoryRepo(initial: AppData): Repository {
  let data = initial;
  return { load: () => ({ data, issue: null }), save: d => { data = d; return { ok: true }; }, subscribe: () => () => {} };
}

const stops: Array<() => void> = [];
afterEach(() => { stops.splice(0).forEach(stop => stop()); });

function phone(server: ReturnType<typeof createFakeServer>, initial: AppData = baseData(), storage = new MemoryStorage()) {
  const store = createStore(memoryRepo(initial), () => new Date(2026, 11, 2, 18));
  const remote = server.device();
  const engine = createSyncEngine(store, remote, { storage, debounceMs: 60_000, pollMs: 60_000 });
  stops.push(engine.start());
  return { store, remote, engine, storage, data: () => store.getSnapshot().data, phase: () => engine.getStatus().phase };
}

async function until(fn: () => boolean) {
  await vi.waitFor(() => { if (!fn()) throw new Error('aún no'); }, { timeout: 2000, interval: 5 });
}

function setup() {
  const server = createFakeServer();
  server.addUser('miguel@x.es', 'contraseña-larga');
  server.addUser('dani@x.es', 'otra-contraseña');
  return server;
}

async function signedInWithSpace(server: ReturnType<typeof setup>, initial?: AppData) {
  const a = phone(server, initial);
  await until(() => a.phase() === 'signed-out');
  await a.engine.signIn('miguel@x.es', 'contraseña-larga');
  expect(a.phase()).toBe('no-space');
  await a.engine.createSpace();
  expect(a.phase()).toBe('synced');
  return a;
}

describe('sincronización', () => {
  it('contraseña mal: sigue en la pantalla de entrar y lo explica', async () => {
    const a = phone(setup());
    await until(() => a.phase() === 'signed-out');
    await a.engine.signIn('miguel@x.es', 'mala');
    expect(a.engine.getStatus()).toMatchObject({ phase: 'signed-out', message: 'Email o contraseña incorrectos.', busy: false });
  });

  it('el primero sube lo suyo y el segundo lo recibe al unirse', async () => {
    const server = setup();
    const start = baseData();
    const s = addSession(start, { id: 's-old', dayId: 'lunes', date: '2026-12-01', source: 'legacy' });
    addSet(start, s, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 40, null);
    const a = await signedInWithSpace(server, start);
    const spaceId = [...server.spaces.keys()][0]!;
    // Las dos personas de este móvil se cambian por la de la cuenta, que se queda sus entrenos.
    expect(a.data().profiles).toEqual([{ id: 'u-1', name: 'Miguel', color: 'lime' }]);
    expect(a.data().activeProfileId).toBe('u-1');
    expect(server.live(spaceId, 'profiles')).toHaveLength(1);
    expect(server.live(spaceId, 'sessions').map(r => r.profile_id)).toEqual(['u-1']);
    expect(server.live(spaceId, 'set_logs')).toHaveLength(1);

    const b = phone(server);
    await until(() => b.phase() === 'signed-out');
    await b.engine.signIn('dani@x.es', 'otra-contraseña');
    await b.engine.joinSpace(a.engine.getStatus().joinCode!.toLowerCase());
    expect(b.phase()).toBe('synced'); // este móvil no tenía entrenos: no pregunta
    expect(b.data().profiles.map(p => [p.id, p.name])).toEqual([['u-1', 'Miguel'], ['u-2', 'Dani']]);
    expect(b.data().activeProfileId).toBe('u-2');
    expect(b.data().sets.map(x => x.kg)).toEqual([40]);
    await a.engine.syncNow();
    expect(a.data().profiles.map(p => p.id)).toEqual(['u-1', 'u-2']);
  });

  it('lo que apunta uno le llega al otro, también los borrados', async () => {
    const server = setup();
    const a = await signedInWithSpace(server);
    const b = phone(server);
    await until(() => b.phase() === 'signed-out');
    await b.engine.signIn('dani@x.es', 'otra-contraseña');
    await b.engine.joinSpace(a.engine.getStatus().joinCode!);

    const dani = b.engine.getStatus().userId!;
    const set = b.store.logSet({ profileId: dani, ...jalon, type: 'working', kg: 35, reps: 12 });
    expect(b.engine.getStatus().pending).toBe(2); // sesión + serie
    await b.engine.syncNow();
    expect(b.engine.getStatus().pending).toBe(0);

    await a.engine.syncNow();
    expect(a.data().sets).toEqual([set]);
    expect(a.engine.getStatus().pending).toBe(0); // lo que baja no se vuelve a subir

    // Lo de Dani solo lo cambia Dani: si Miguel lo tocara en su móvil, no se sube.
    a.store.updateSet(set.id, { kg: 99 });
    expect(a.engine.getStatus().pending).toBe(0);
    b.store.updateSet(set.id, { kg: 37.5 });
    await b.engine.syncNow();
    await a.engine.syncNow();
    expect(a.data().sets[0]!.kg).toBe(37.5);

    b.store.deleteSet(set.id);
    await b.engine.syncNow();
    await a.engine.syncNow();
    expect(a.data().sets).toEqual([]);
    expect(a.data().sessions).toEqual([]);
  });

  it('sin red guarda lo pendiente (también tras cerrar la app) y lo sube al volver', async () => {
    const server = setup();
    const a = await signedInWithSpace(server);
    server.server.online = false;
    a.store.logSet({ profileId: a.engine.getStatus().userId!, ...jalon, type: 'working', kg: 40, reps: 10 });
    await a.engine.syncNow();
    expect(a.engine.getStatus()).toMatchObject({ phase: 'offline', pending: 2 });
    expect(JSON.parse(a.storage.getItem(SYNC_KEY)!).pending).toHaveLength(2);

    // Se cierra la app y se vuelve a abrir con la misma sesión y el mismo almacenamiento.
    stops.splice(0).forEach(stop => stop());
    const reopened = createSyncEngine(a.store, a.remote, { storage: a.storage, debounceMs: 60_000, pollMs: 60_000 });
    stops.push(reopened.start());
    await until(() => reopened.getStatus().phase === 'offline');
    expect(reopened.getStatus().pending).toBe(2);

    server.server.online = true;
    window.dispatchEvent(new Event('online'));
    await until(() => reopened.getStatus().phase === 'synced');
    expect(reopened.getStatus().pending).toBe(0);
    expect(server.live([...server.spaces.keys()][0]!, 'set_logs')).toHaveLength(1);
  });

  it('si este móvil tiene entrenos que la nube no tiene, pregunta y puede juntarlos', async () => {
    const server = setup();
    const a = await signedInWithSpace(server);
    a.store.logSet({ profileId: a.data().profiles[0]!.id, ...jalon, type: 'working', kg: 40, reps: 10 });
    await a.engine.syncNow();

    const own = baseData();
    addSet(own, addSession(own, { id: 's-b', dayId: 'martes', date: '2026-11-28' }), 'press-militar', 'press-militar.mancuernas', 'working', 20, 8);
    const b = phone(server, own);
    await until(() => b.phase() === 'signed-out');
    await b.engine.signIn('dani@x.es', 'otra-contraseña');
    await b.engine.joinSpace(a.engine.getStatus().joinCode!);
    expect(b.engine.getStatus()).toMatchObject({ phase: 'choice', choice: { local: { sessions: 1, sets: 1 }, cloud: { sessions: 1 } } });

    await b.engine.resolveChoice(true);
    expect(b.phase()).toBe('synced');
    expect(b.data().sessions.find(s => s.id === 's-b')!.profileId).toBe('u-2');
    await a.engine.syncNow();
    expect(a.data().sets.map(x => x.kg).sort()).toEqual([20, 40]);
  });

  it('si la sesión caduca deja de sincronizar y pide entrar otra vez', async () => {
    const server = setup();
    const a = await signedInWithSpace(server);
    a.remote.expire();
    await until(() => a.phase() === 'signed-out');
    expect(a.engine.getStatus().message).toBe('Se ha cerrado la sesión.');
    a.store.logSet({ profileId: a.data().profiles[0]!.id, ...jalon, type: 'working', kg: 40, reps: 10 });
    expect(a.engine.getStatus().pending).toBe(0);

    // Al volver a entrar se junta lo apuntado mientras tanto.
    await a.engine.signIn('miguel@x.es', 'contraseña-larga');
    await until(() => a.phase() === 'choice' || a.phase() === 'synced');
    if (a.phase() === 'choice') await a.engine.resolveChoice(true);
    expect(server.live([...server.spaces.keys()][0]!, 'set_logs')).toHaveLength(1);
  });

  it('cerrar sesión deja los datos en el móvil', async () => {
    const server = setup();
    const a = await signedInWithSpace(server);
    a.store.logSet({ profileId: a.data().profiles[0]!.id, ...jalon, type: 'working', kg: 40, reps: 10 });
    await a.engine.signOut();
    expect(a.engine.getStatus()).toMatchObject({ phase: 'signed-out', email: null, pending: 0 });
    expect(a.data().sets).toHaveLength(1);
  });

  it('editar una sesión antigua desde el historial y borrar series llega al otro móvil', async () => {
    const server = setup();
    const start = baseData();
    const old = addSession(start, { id: 's-hist', dayId: 'lunes', date: '2026-11-24' });
    const first = addSet(start, old, 'prensa', 'prensa.45', 'working', 100, 10);
    const second = addSet(start, old, 'prensa', 'prensa.45', 'working', 100, 10);
    const a = await signedInWithSpace(server, start);
    const b = phone(server);
    await until(() => b.phase() === 'signed-out');
    await b.engine.signIn('dani@x.es', 'otra-contraseña');
    await b.engine.joinSpace(a.engine.getStatus().joinCode!);
    await until(() => b.data().sets.length === 2);

    // Lo que hacen «Editar series» y «+ Serie» en el detalle del historial, y deslizar para borrar.
    a.store.updateSet(first.id, { kg: 105, type: 'warmup' });
    a.store.addSet(old.id, 'prensa', 'prensa.45', { type: 'working', kg: 110, reps: 8 });
    a.store.deleteSet(second.id);
    await a.engine.syncNow();
    await b.engine.syncNow();

    const sets = b.data().sets.filter(x => x.sessionId === old.id).sort((x, y) => x.order - y.order);
    expect(sets.map(x => [x.type, x.kg, x.reps])).toEqual([['warmup', 105, 10], ['working', 110, 8]]);

    // Borrar la última serie borra la sesión vacía, también en el otro móvil.
    for (const x of a.data().sets.filter(y => y.sessionId === old.id)) a.store.deleteSet(x.id);
    await a.engine.syncNow();
    await b.engine.syncNow();
    expect(b.data().sessions.some(s => s.id === old.id)).toBe(false);
  });

  it('cada uno solo cambia lo suyo: lo de los demás no se sube aunque se toque en el móvil', async () => {
    const server = setup();
    const a = await signedInWithSpace(server);
    const b = phone(server);
    await until(() => b.phase() === 'signed-out');
    await b.engine.signIn('dani@x.es', 'otra-contraseña');
    await b.engine.joinSpace(a.engine.getStatus().joinCode!);
    await a.engine.syncNow();

    a.store.renameProfile('u-2', 'Otro');
    a.store.setProfileColor('u-1', 'coral');
    expect(a.engine.getStatus().pending).toBe(1);
    await a.engine.syncNow();
    expect(a.phase()).toBe('synced');
    await b.engine.syncNow();
    expect(b.data().profiles.map(p => [p.name, p.color])).toEqual([['Miguel', 'coral'], ['Dani', 'sky']]);
  });

  it('pendientes de antes que no son de esta cuenta se descartan en vez de bloquear la cola', async () => {
    const server = setup();
    const a = await signedInWithSpace(server);
    const raw = JSON.parse(a.storage.getItem(SYNC_KEY)!);
    raw.pending = [{ table: 'profiles', row: { id: 'p-viejo', name: 'Viejo', color: 'lime', photo: null, position: 1, deleted_at: null } }];
    a.storage.setItem(SYNC_KEY, JSON.stringify(raw));
    stops.splice(0).forEach(stop => stop());
    const reopened = createSyncEngine(a.store, a.remote, { storage: a.storage, debounceMs: 60_000, pollMs: 60_000 });
    stops.push(reopened.start());
    await until(() => reopened.getStatus().phase === 'synced');
    expect(reopened.getStatus().pending).toBe(0);
  });

  it('reacciones y marco: cada uno pone y quita las suyas y le llegan al otro', async () => {
    const server = setup();
    const a = await signedInWithSpace(server);
    a.store.logSet({ profileId: 'u-1', ...jalon, type: 'working', kg: 50, reps: 10 });
    await a.engine.syncNow();
    const b = phone(server);
    await until(() => b.phase() === 'signed-out');
    await b.engine.signIn('dani@x.es', 'otra-contraseña');
    await b.engine.joinSpace(a.engine.getStatus().joinCode!);
    const sid = b.data().sessions[0]!.id;

    b.store.toggleReaction(sid, 'u-2', 'fire');
    b.store.toggleReaction(sid, 'u-2', 'strong');
    b.store.setProfileFrame('u-2', 'ring');
    await b.engine.syncNow();
    await a.engine.syncNow();
    expect(a.data().reactions.map(r => [r.profileId, r.kind]).sort()).toEqual([['u-2', 'fire'], ['u-2', 'strong']]);
    expect(a.data().profiles.find(p => p.id === 'u-2')?.frame).toBe('ring');

    // A no puede quitar las de B (no se sube), B sí.
    a.store.toggleReaction(sid, 'u-2', 'fire');
    expect(a.engine.getStatus().pending).toBe(0);
    b.store.toggleReaction(sid, 'u-2', 'fire');
    await b.engine.syncNow();
    await a.engine.syncNow();
    expect(b.data().reactions.map(r => r.kind)).toEqual(['strong']);
    expect(server.live([...server.spaces.keys()][0]!, 'reactions').map(r => r.kind)).toEqual(['strong']);
  });
});
