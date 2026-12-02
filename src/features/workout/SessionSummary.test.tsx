import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Repository } from '../../data/repository';
import { addSession, addSet, baseData } from '../../domain/fixtures';
import { createStore } from '../../state/store';
import { StoreContext } from '../../state/useApp';
import { SessionSummary } from './SessionSummary';

function setup() {
  const d = baseData();
  const prev = addSession(d, { dayId: 'lunes', date: '2026-11-24' });
  addSet(d, prev, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 40, 10);
  addSet(d, prev, 'prensa', 'prensa.45', 'working', 120, 10);
  const now = addSession(d, { dayId: 'lunes', date: '2026-12-01' });
  addSet(d, now, 'jalon-pecho', 'jalon-pecho.ancho', 'warmup', 20, 12);
  addSet(d, now, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 42, 10);
  addSet(d, now, 'prensa', 'prensa.45', 'working', 110, 12);
  addSet(d, now, 'prensa', 'prensa.45', 'working', 110, 18);
  const repo: Repository = { load: () => ({ data: d, issue: null }), save: () => ({ ok: true }), subscribe: () => () => {} };
  const store = createStore(repo);
  render(<StoreContext.Provider value={store}><SessionSummary sessionId={now.id} /></StoreContext.Provider>);
  return { store, id: now.id };
}

describe('SessionSummary', () => {
  it('muestra ejercicios, series efectivas y volumen', () => {
    setup();
    const stats = screen.getByRole('list', { name: 'Resumen' });
    expect(within(stats).getByText('Ejercicios').previousSibling).toHaveTextContent('2');
    expect(within(stats).getByText('Series efectivas').previousSibling).toHaveTextContent('3');
    // 42×10 + 110×12 + 110×18 = 3.720
    expect(within(stats).getByText('Volumen').previousSibling).toHaveTextContent('3.720 kg');
  });

  it('marca la mejora y el empeoramiento respecto a la última vez', () => {
    setup();
    expect(screen.getByText('Jalón al pecho').closest('li')).toHaveTextContent('mejor que la última vez');
    expect(screen.getByText('Prensa de piernas').closest('li')).toHaveTextContent('peor que la última vez');
  });

  it('Reabrir devuelve la sesión a En curso', async () => {
    const { store, id } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Reabrir entreno' }));
    expect(store.getSnapshot().data.sessions.find(s => s.id === id)?.finishedAt).toBeNull();
  });
});
