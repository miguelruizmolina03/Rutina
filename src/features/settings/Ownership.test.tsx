import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import type { Repository } from '../../data/repository';
import { createSyncEngine } from '../../data/sync/engine';
import { createFakeServer, MemoryStorage } from '../../data/sync/testing';
import { baseData } from '../../domain/fixtures';
import type { AppData } from '../../domain/types';
import { createStore } from '../../state/store';
import { StoreContext } from '../../state/useApp';
import { SyncContext } from '../../state/useSync';
import { SessionDetail } from '../history/SessionDetail';
import { WorkoutScreen } from '../workout/WorkoutScreen';
import { SettingsScreen } from './SettingsScreen';

const NOW = new Date(2026, 11, 2, 18);
const stops: Array<() => void> = [];
afterEach(() => { stops.splice(0).forEach(stop => stop()); vi.useRealTimers(); });

function memoryRepo(initial: AppData): Repository {
  let data = initial;
  return { load: () => ({ data, issue: null }), save: d => { data = d; return { ok: true }; }, subscribe: () => () => {} };
}

function phone(server: ReturnType<typeof createFakeServer>) {
  const store = createStore(memoryRepo(baseData()), () => NOW);
  const engine = createSyncEngine(store, server.device(), { storage: new MemoryStorage(), debounceMs: 60_000, pollMs: 60_000 });
  stops.push(engine.start());
  const wrap = (ui: ReactNode) => render(
    <StoreContext.Provider value={store}><SyncContext.Provider value={engine}>{ui}</SyncContext.Provider></StoreContext.Provider>,
  );
  return { store, engine, wrap };
}

const until = (fn: () => boolean) => vi.waitFor(() => { if (!fn()) throw new Error('aún no'); }, { timeout: 2000, interval: 5 });

/** Miguel y Dani en el mismo espacio; Dani ha apuntado una serie hoy. */
async function twoAccounts() {
  const server = createFakeServer();
  server.addUser('miguel@x.es', 'contraseña-larga');
  server.addUser('dani@x.es', 'otra-contraseña');
  const a = phone(server);
  await until(() => a.engine.getStatus().phase === 'signed-out');
  await a.engine.signIn('miguel@x.es', 'contraseña-larga');
  await a.engine.createSpace();
  const b = phone(server);
  await until(() => b.engine.getStatus().phase === 'signed-out');
  await b.engine.signIn('dani@x.es', 'otra-contraseña');
  await b.engine.joinSpace(a.engine.getStatus().joinCode!);
  const set = b.store.logSet({ profileId: 'u-2', dayId: 'miercoles', exerciseId: 'jalon-pecho', variantId: 'jalon-pecho.ancho', type: 'working', kg: 35, reps: 12 });
  await b.engine.syncNow();
  await a.engine.syncNow();
  return { a, b, set };
}

describe('cada cuenta es una persona: ve lo de todos y cambia solo lo suyo', () => {
  it('Ajustes: solo se edita la persona propia; borrar es solo lo tuyo y no se importan copias', async () => {
    const { a } = await twoAccounts();
    a.wrap(<SettingsScreen today={NOW} />);
    expect(screen.getByRole('textbox', { name: 'Tu nombre' })).toHaveValue('Miguel');
    expect(screen.getAllByRole('textbox', { name: /nombre/i })).toHaveLength(1);
    expect(screen.getByText('Dani')).toBeInTheDocument();
    expect(screen.getByText('Solo su cuenta puede cambiar su nombre, color, foto y marco.')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Color:/ })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Borrar mis entrenos…' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Importar copia')).toBeNull();
  });

  it('Entreno: viendo a la otra persona no se puede apuntar', async () => {
    const { a } = await twoAccounts();
    a.store.setActiveProfile('u-2');
    a.wrap(<WorkoutScreen route={{ tab: 'entreno' }} />);
    expect(screen.getByText(/Solo su cuenta puede apuntar y cambiar sus series/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Terminar|Empezar|Elegir ejercicios|Añadir un Libre/ })).toBeNull();
  });

  it('Historial: la sesión de otro se ve pero no se edita ni se borra', async () => {
    const { a, set } = await twoAccounts();
    a.wrap(<SessionDetail sessionId={set.sessionId} />);
    expect(screen.getByText(/solo puede cambiarla su cuenta/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar series' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Borrar sesión' })).toBeNull();
  });

  it('reacciones: se ponen en el entreno del otro y el dueño ve quién ha reaccionado', async () => {
    const { a, b, set } = await twoAccounts();
    const view = a.wrap(<SessionDetail sessionId={set.sessionId} />);
    const fire = screen.getByRole('button', { name: 'Fuego' });
    expect(fire).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(fire);
    expect(screen.getByRole('button', { name: 'Fuego, 1' })).toHaveAttribute('aria-pressed', 'true');
    await a.engine.syncNow();
    await b.engine.syncNow();
    view.unmount();
    b.wrap(<SessionDetail sessionId={set.sessionId} />);
    expect(screen.getByRole('heading', { name: 'Reacciones' })).toBeInTheDocument();
    expect(screen.getByText('Miguel')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Fuego/ })).toBeNull();
  });
});
