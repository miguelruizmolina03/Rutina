import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Repository } from '../data/repository';
import { baseData } from '../domain/fixtures';
import { createStore } from '../state/store';
import { StoreContext } from '../state/useApp';
import { AppShell } from './AppShell';

function setup() {
  const repo: Repository = { load: () => ({ data: baseData(), issue: null }), save: () => ({ ok: true }), subscribe: () => () => {} };
  const store = createStore(repo);
  render(
    <StoreContext.Provider value={store}>
      <AppShell route={{ tab: 'historial' }}><p>Contenido</p></AppShell>
    </StoreContext.Provider>,
  );
  return store;
}

describe('AppShell', () => {
  it('las tres secciones son enlaces y la activa lleva aria-current', () => {
    setup();
    const nav = screen.getAllByRole('navigation', { name: 'Secciones' })[0]!;
    const links = within(nav).getAllByRole('link');
    expect(links.map(l => l.textContent)).toEqual(['Entreno', 'Progreso', 'Historial', 'Ajustes']);
    expect(within(nav).getByRole('link', { name: 'Historial' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Entreno' })).not.toHaveAttribute('aria-current');
  });

  it('muestra quién entrena y permite cambiar de persona', async () => {
    const store = setup();
    const group = screen.getByRole('group', { name: 'Quién entrena' });
    expect(within(group).getByRole('button', { name: /Ana/ })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(within(group).getByRole('button', { name: /Luis/ }));
    expect(store.getSnapshot().data.activeProfileId).toBe('p2');
    expect(within(group).getByRole('button', { name: /Luis/ })).toHaveAttribute('aria-pressed', 'true');
  });
});
