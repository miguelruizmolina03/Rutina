import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Repository } from '../../data/repository';
import { addSession, addSet, baseData } from '../../domain/fixtures';
import type { AppData } from '../../domain/types';
import { createStore } from '../../state/store';
import { StoreContext } from '../../state/useApp';
import { WorkoutScreen } from './WorkoutScreen';

const MONDAY = new Date(2026, 11, 7, 18);

function setup(data: AppData = baseData(), when = MONDAY) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(when);
  const repo: Repository = { load: () => ({ data, issue: null }), save: () => ({ ok: true }), subscribe: () => () => {} };
  const view = render(<StoreContext.Provider value={createStore(repo)}><WorkoutScreen route={{ tab: 'entreno', dayId: 'lunes' }} /></StoreContext.Provider>);
  return view;
}

afterEach(() => { vi.useRealTimers(); });

const cards = () => screen.getAllByRole('list').find(l => l.classList.contains('ex-list'))!.querySelectorAll('.ex-card');
const mondayPill = () => within(screen.getByRole('navigation', { name: 'Días de la rutina' })).getByRole('link', { name: /^Lunes/ });

describe('quitar ejercicios del entreno de hoy', () => {
  it('por defecto están todos; se quitan para hoy y se pueden volver a poner', async () => {
    setup();
    expect(cards()).toHaveLength(6);
    await userEvent.click(screen.getByRole('button', { name: 'Editar ejercicios de hoy' }));
    const dialog = screen.getByRole('dialog', { name: 'Ejercicios de hoy · Lunes' });
    expect(within(dialog).getAllByRole('checkbox').every(c => (c as HTMLInputElement).checked)).toBe(true);
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Remo bajo en polea/ }));
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Extensión de cuádriceps/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar (4 ejercicios)' }));
    expect(cards()).toHaveLength(4);
    expect(mondayPill()).toHaveAttribute('aria-label', 'Lunes, 0 de 4 hechos hoy');
    expect(screen.getByText('Hoy sin Remo bajo en polea, Extensión de cuádriceps.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Volver a ponerlos' }));
    expect(cards()).toHaveLength(6);
  });

  it('lo quitado solo vale para hoy: la semana siguiente vuelve la rutina completa', async () => {
    const view = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Editar ejercicios de hoy' }));
    await userEvent.click(screen.getByRole('checkbox', { name: /Prensa de piernas/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar (5 ejercicios)' }));
    expect(cards()).toHaveLength(5);
    view.unmount();
    setup(baseData(), new Date(2026, 11, 14, 18)); // lunes siguiente
    expect(cards()).toHaveLength(6);
  });

  it('un ejercicio con series hoy no se puede quitar', async () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-12-07', finishedAt: null });
    addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 10);
    setup(d);
    await userEvent.click(screen.getByRole('button', { name: 'Editar ejercicios de hoy' }));
    expect(screen.getByRole('checkbox', { name: /Prensa de piernas/ })).toBeDisabled();
  });

  it('con el entreno terminado ya no se edita', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-12-07' });
    addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 10);
    setup(d);
    expect(screen.queryByRole('button', { name: 'Editar ejercicios de hoy' })).toBeNull();
  });
});
