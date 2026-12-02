import { afterEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Repository } from '../../data/repository';
import { createSyncEngine, type SyncEngine } from '../../data/sync/engine';
import { createFakeServer, MemoryStorage } from '../../data/sync/testing';
import { baseData } from '../../domain/fixtures';
import { createStore } from '../../state/store';
import { StoreContext } from '../../state/useApp';
import { SyncContext } from '../../state/useSync';
import { SettingsScreen } from './SettingsScreen';

const stops: Array<() => void> = [];
afterEach(() => { stops.splice(0).forEach(stop => stop()); });

function setup(withCloud: boolean) {
  const data = baseData();
  const repo: Repository = { load: () => ({ data, issue: null }), save: () => ({ ok: true }), subscribe: () => () => {} };
  const store = createStore(repo, () => new Date(2026, 11, 2, 18));
  const server = createFakeServer();
  server.addUser('miguel@x.es', 'contraseña-larga');
  let engine: SyncEngine | null = null;
  if (withCloud) {
    engine = createSyncEngine(store, server.device(), { storage: new MemoryStorage(), debounceMs: 60_000, pollMs: 60_000 });
    stops.push(engine.start());
  }
  render(
    <StoreContext.Provider value={store}>
      <SyncContext.Provider value={engine}>
        <SettingsScreen today={new Date(2026, 11, 2, 18)} />
      </SyncContext.Provider>
    </StoreContext.Provider>,
  );
  return { store, engine };
}

describe('Cuenta y sincronización', () => {
  it('sin Supabase configurado no aparece y los datos siguen solo en el navegador', () => {
    setup(false);
    expect(screen.queryByRole('heading', { name: 'Cuenta y sincronización' })).toBeNull();
    expect(screen.getByText(/Tus datos están solo en este navegador/)).toBeInTheDocument();
  });

  it('entrar, crear el espacio y ver el código para la otra persona', async () => {
    setup(true);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Email'), 'miguel@x.es');
    await user.type(screen.getByLabelText('Contraseña'), 'mala');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email o contraseña incorrectos.');

    expect(screen.getByLabelText('Contraseña')).toHaveValue('mala'); // no se borra lo escrito al fallar
    await user.clear(screen.getByLabelText('Contraseña'));
    await user.type(screen.getByLabelText('Contraseña'), 'contraseña-larga');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    await user.click(await screen.findByRole('button', { name: 'Crear espacio' }));

    expect(await screen.findByText('CODE1ABCDEF')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Sincronizado');
    expect(screen.getByText(/en este navegador y en la nube/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(await screen.findByLabelText('Email')).toBeInTheDocument();
  });
});
