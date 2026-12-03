import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Repository } from '../../data/repository';
import { createSyncEngine, type SyncEngine } from '../../data/sync/engine';
import { createFakeServer, MemoryStorage } from '../../data/sync/testing';
import { addSession, addSet, baseData } from '../../domain/fixtures';
import type { AppData } from '../../domain/types';
import { createStore } from '../../state/store';
import { StoreContext } from '../../state/useApp';
import { SyncContext } from '../../state/useSync';
import { Toaster } from '../../ui/Toaster';
import { SettingsScreen } from '../settings/SettingsScreen';
import { AuthGate } from './AuthGate';

const stops: Array<() => void> = [];
afterEach(() => {
  stops.splice(0).forEach(stop => stop());
  history.replaceState(null, '', '/');
});

function server() {
  const s = createFakeServer();
  s.addUser('miguel@x.es', 'contraseña-larga');
  s.addUser('dani@x.es', 'otra-contraseña');
  return s;
}

function phone(srv: ReturnType<typeof server> | null, initial: AppData = baseData()) {
  let data = initial;
  const repo: Repository = { load: () => ({ data, issue: null }), save: d => { data = d; return { ok: true }; }, subscribe: () => () => {} };
  const store = createStore(repo, () => new Date(2026, 11, 2, 18));
  let engine: SyncEngine | null = null;
  if (srv) {
    engine = createSyncEngine(store, srv.device(), { storage: new MemoryStorage(), debounceMs: 60_000, pollMs: 60_000 });
    stops.push(engine.start());
  }
  render(
    <StoreContext.Provider value={store}>
      <SyncContext.Provider value={engine}>
        <AuthGate><SettingsScreen today={new Date(2026, 11, 2, 18)} /></AuthGate>
        <Toaster />
      </SyncContext.Provider>
    </StoreContext.Provider>,
  );
  return { store, engine };
}

const user = () => userEvent.setup();

async function signIn(email = 'miguel@x.es', password = 'contraseña-larga') {
  const u = user();
  await u.type(await screen.findByLabelText('Email'), email);
  await u.type(screen.getByLabelText('Contraseña'), password);
  await u.click(screen.getByRole('button', { name: 'Entrar' }));
  return u;
}

describe('login obligatorio', () => {
  it('sin Supabase configurado la app abre directamente', () => {
    phone(null);
    expect(screen.getByRole('heading', { name: 'Ajustes' })).toBeInTheDocument();
  });

  it('sin sesión solo se ve la pantalla de entrar', async () => {
    phone(server());
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Ajustes' })).toBeNull();
  });

  it('contraseña mal: lo explica y no borra lo escrito', async () => {
    phone(server());
    await signIn('miguel@x.es', 'mala');
    expect(await screen.findByRole('alert')).toHaveTextContent('Email o contraseña incorrectos.');
    expect(screen.getByLabelText('Contraseña')).toHaveValue('mala');
    expect(screen.queryByRole('heading', { name: 'Ajustes' })).toBeNull();
  });

  it('entrar, crear el espacio y llegar a la app con el código', async () => {
    phone(server());
    const u = await signIn();
    await u.click(await screen.findByRole('button', { name: 'Crear espacio' }));
    expect(await screen.findByRole('heading', { name: 'Ajustes' })).toBeInTheDocument();
    expect(await screen.findByText('CODE1ABCDEF')).toBeInTheDocument();
    expect(screen.queryByLabelText('Email')).toBeNull(); // ya no hay formulario de login en Ajustes
  });

  it('el segundo móvil con datos propios elige juntar antes de entrar', async () => {
    const srv = server();
    const mine = baseData();
    addSet(mine, addSession(mine, { dayId: 'lunes', date: '2026-11-23' }), 'prensa', 'prensa.45', 'working', 80, 10);
    const a = phone(srv, mine);
    let u = await signIn();
    await u.click(await screen.findByRole('button', { name: 'Crear espacio' }));
    const code = (await screen.findByText(/^CODE/)).textContent!;
    a.engine!.getStatus();
    stops.splice(0).forEach(stop => stop());
    document.body.innerHTML = '';

    const local = baseData();
    const s = addSession(local, { dayId: 'lunes', date: '2026-11-30' });
    addSet(local, s, 'prensa', 'prensa.45', 'working', 100, 10);
    phone(srv, local);
    u = await signIn('dani@x.es', 'otra-contraseña');
    await u.type(await screen.findByLabelText('Unirme con el código de la otra persona'), code);
    await u.click(screen.getByRole('button', { name: 'Unirme' }));
    const choice = await screen.findByRole('region', { name: 'Juntar datos' });
    expect(choice).toHaveTextContent('los entrenos de Ana de este móvil pasan a tu cuenta');
    await u.click(within(choice).getByRole('button', { name: 'Juntar con la nube' }));
    expect(await screen.findByRole('heading', { name: 'Ajustes' })).toBeInTheDocument();
  });

  it('cerrar sesión vuelve al login y borra los entrenos del móvil, conservando el tema', async () => {
    const local = baseData();
    local.theme = 'dark';
    const s = addSession(local, { dayId: 'lunes', date: '2026-11-30' });
    addSet(local, s, 'prensa', 'prensa.45', 'working', 100, 10);
    const { store, engine } = phone(server(), local);
    const u = await signIn();
    await u.click(await screen.findByRole('button', { name: 'Crear espacio' }));
    await screen.findByText('CODE1ABCDEF');
    await act(() => engine!.syncNow());
    await u.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(store.getSnapshot().data.sessions).toEqual([]);
    expect(store.getSnapshot().data.sets).toEqual([]);
    expect(store.getSnapshot().data.theme).toBe('dark');
  });

  it('con cambios sin subir avisa antes de cerrar sesión', async () => {
    const srv = server();
    const { store } = phone(srv);
    const u = await signIn();
    await u.click(await screen.findByRole('button', { name: 'Crear espacio' }));
    await screen.findByText('CODE1ABCDEF');
    srv.server.online = false;
    act(() => { store.logSet({ profileId: store.getSnapshot().data.activeProfileId, dayId: 'lunes', exerciseId: 'prensa', variantId: 'prensa.45', type: 'working', kg: 100, reps: 10 }); });
    await u.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    const warning = await screen.findByText(/sin subir a la nube/);
    expect(warning).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Subir y cerrar sesión' }));
    expect(await screen.findByText(/No se ha podido subir/)).toBeInTheDocument();
    expect(store.getSnapshot().data.sets).toHaveLength(1);
    await u.click(screen.getByRole('button', { name: 'Cerrar sin subir' }));
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(store.getSnapshot().data.sets).toEqual([]);
  });

  it('olvidé la contraseña: siempre la misma respuesta y el enlace vuelve a la app con ?recuperar=1', async () => {
    const srv = server();
    phone(srv);
    const u = user();
    await u.click(await screen.findByRole('button', { name: '¿Olvidaste la contraseña?' }));
    await u.type(screen.getByLabelText('Email'), 'nadie@x.es');
    await u.click(screen.getByRole('button', { name: 'Enviar enlace' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Si el email tiene cuenta');
    expect(srv.mail).toEqual([]);
    await u.click(screen.getByRole('button', { name: 'Volver a entrar' }));
    await u.click(screen.getByRole('button', { name: '¿Olvidaste la contraseña?' }));
    await u.clear(screen.getByLabelText('Email'));
    await u.type(screen.getByLabelText('Email'), 'miguel@x.es');
    await u.click(screen.getByRole('button', { name: 'Enviar enlace' }));
    await screen.findByRole('status');
    expect(srv.mail).toHaveLength(1);
    expect(srv.mail[0]!.redirectTo).toMatch(/\?recuperar=1$/);
  });

  it('el enlace pide contraseña nueva válida y entra en la app', async () => {
    const srv = server();
    await srv.device().requestPasswordReset('miguel@x.es', 'x');
    history.replaceState(null, '', `/?recuperar=1&code=${srv.mail[0]!.code}#/ajustes`);
    phone(srv);
    const u = user();
    const pass = await screen.findByLabelText(/Contraseña nueva/);
    await u.type(pass, 'corta');
    await u.type(screen.getByLabelText('Repítela'), 'corta');
    await u.click(screen.getByRole('button', { name: 'Guardar y entrar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('al menos 10 caracteres');
    await u.clear(pass);
    await u.clear(screen.getByLabelText('Repítela'));
    await u.type(pass, 'nueva-contraseña-1');
    await u.type(screen.getByLabelText('Repítela'), 'nueva-contraseña-1');
    await u.click(screen.getByRole('button', { name: 'Guardar y entrar' }));
    expect(await screen.findByRole('button', { name: 'Crear espacio' })).toBeInTheDocument();
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('#/ajustes');
  });

  it('un enlace ya usado o caducado lo explica y deja volver a entrar', async () => {
    history.replaceState(null, '', '/?recuperar=1&code=caducado');
    phone(server());
    expect(await screen.findByRole('alert')).toHaveTextContent(/caducado|ya se usó/);
    await user().click(screen.getByRole('button', { name: 'Volver a entrar' }));
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });
});
