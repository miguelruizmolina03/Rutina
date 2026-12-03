import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Repository } from '../../data/repository';
import { addSession, addSet, baseData, P1 } from '../../domain/fixtures';
import { localDate } from '../../domain/sessions';
import type { AppData } from '../../domain/types';
import { freeDates, freeDayExercises } from '../../state/freeDay';
import { createStore } from '../../state/store';
import { StoreContext } from '../../state/useApp';
import { HistoryScreen } from '../history/HistoryScreen';
import { WorkoutScreen } from './WorkoutScreen';

function setup(data: AppData = baseData(), dayId: string = 'libre') {
  const repo: Repository = { load: () => ({ data, issue: null }), save: () => ({ ok: true }), subscribe: () => () => {} };
  const store = createStore(repo);
  const view = render(<StoreContext.Provider value={store}><WorkoutScreen route={{ tab: 'entreno', dayId }} /></StoreContext.Provider>);
  return { store, view };
}

const todayStr = () => localDate(new Date());

describe('día Libre en Entreno', () => {
  it('el selector tiene los tres días y Libre', () => {
    setup();
    const nav = screen.getByRole('navigation', { name: 'Días de la rutina' });
    expect(within(nav).getAllByRole('link').map(a => a.getAttribute('aria-label'))).toEqual([
      'Lunes, 0 de 6 hechos hoy', 'Martes, 0 de 6 hechos hoy', 'Miércoles, 0 de 6 hechos hoy', 'Libre, sin ejercicios elegidos',
    ]);
    expect(within(nav).getByRole('link', { name: /Libre/ })).toHaveAttribute('aria-current', 'page');
  });

  it('sin ejercicios invita a elegirlos; se eligen de los tres días y aparecen en la lista', async () => {
    setup();
    expect(screen.getByText('Monta tu entreno')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Elegir ejercicios' }));
    const dialog = screen.getByRole('dialog', { name: 'Ejercicios del día Libre' });
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Dominadas/ }));
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Jalón al pecho/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar (2 ejercicios)' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    const list = screen.getAllByRole('list').find(l => l.classList.contains('ex-list'))!;
    expect(within(list).getAllByRole('link').map(a => a.querySelector('.ex-name')?.firstChild?.textContent)).toEqual(['Jalón al pecho', 'Dominadas']);
    expect(freeDayExercises(P1)).toEqual(['jalon-pecho', 'dominadas']);
  });

  it('un ejercicio con series hoy sigue en la lista y no se puede quitar', async () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'libre', date: localDate(new Date()), finishedAt: null });
    addSet(d, s, 'gemelos', 'gemelos.de-pie', 'working', 60, 15);
    setup(d);
    expect(screen.getByText('Elevación de gemelos')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Editar ejercicios' }));
    expect(screen.getByRole('checkbox', { name: /Elevación de gemelos/ })).toBeDisabled();
  });
});

describe('editor de ejercicios', () => {
  it('Escape lo cierra aunque se haya marcado algo, y se puede volver a abrir', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Elegir ejercicios' }));
    const dialog = screen.getByRole('dialog', { name: 'Ejercicios del día Libre' });
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Dominadas/ }));
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Elegir ejercicios' }));
    expect(screen.getByRole('dialog', { name: 'Ejercicios del día Libre' })).toBeInTheDocument();
  });
});

describe('día Libre en el historial', () => {
  it('la sesión sale como «Libre» con la etiqueta L', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'libre', date: '2026-11-28' });
    addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 10);
    const repo: Repository = { load: () => ({ data: d, issue: null }), save: () => ({ ok: true }), subscribe: () => () => {} };
    render(<StoreContext.Provider value={createStore(repo)}><HistoryScreen route={{ tab: 'historial' }} /></StoreContext.Provider>);
    const item = within(screen.getByRole('list', { name: 'Sesiones' })).getByRole('link');
    expect(item).toHaveTextContent('Libre');
    expect(item.querySelector('.disc')).toHaveTextContent('L');
  });
});

describe('asignar el Libre a días concretos', () => {
  it('en Libre se marcan los próximos 7 días; hoy aparece primero', async () => {
    setup();
    const group = screen.getByRole('group', { name: 'Qué días haces el Libre' });
    const chips = within(group).getAllByRole('button');
    expect(chips).toHaveLength(7);
    expect(chips[0]).toHaveTextContent('Hoy');
    await userEvent.click(chips[0]!);
    expect(chips[0]).toHaveAttribute('aria-pressed', 'true');
    expect(freeDates(P1)).toEqual([todayStr()]);
    expect(screen.getByText(/^Hoy haces el Libre/)).toBeInTheDocument();
  });

  afterEach(() => { vi.useRealTimers(); });

  it('un martes, desde la rutina del martes se cambia por el Libre y la app lo recuerda', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 8, 18)); // martes
    setup(baseData(), 'martes');
    await userEvent.click(screen.getByRole('button', { name: 'Hoy hago el Libre' }));
    expect(freeDates(P1)).toEqual(['2026-12-08']);
    expect(window.location.hash).toBe('#/entreno/libre');
  });

  it('el aviso de hoy permite volver a la rutina que tocaba', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 8, 18)); // martes
    setup();
    await userEvent.click(within(screen.getByRole('group', { name: 'Qué días haces el Libre' })).getAllByRole('button')[0]!);
    expect(screen.getByRole('status')).toHaveTextContent('Hoy haces el Libre en lugar de Martes.');
    await userEvent.click(screen.getByRole('button', { name: 'Volver a Martes' }));
    expect(freeDates(P1)).toEqual([]);
    expect(window.location.hash).toBe('#/entreno/martes');
  });

  it('un jueves (sin rutina fija) también se puede asociar el Libre a hoy', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 10, 18)); // jueves
    setup(baseData(), 'lunes');
    await userEvent.click(screen.getByRole('button', { name: 'Hoy hago el Libre' }));
    expect(freeDates(P1)).toEqual(['2026-12-10']);
    expect(window.location.hash).toBe('#/entreno/libre');
  });

  it('dentro del Libre, «Hacer el Libre hoy» lo asocia al día en que estás', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 7, 18)); // lunes
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Hacer el Libre hoy (en vez de Lunes)' }));
    expect(freeDates(P1)).toEqual(['2026-12-07']);
    expect(screen.getByRole('status')).toHaveTextContent('Hoy haces el Libre en lugar de Lunes.');
    expect(screen.queryByRole('button', { name: /Hacer el Libre hoy/ })).toBeNull();
  });
});
