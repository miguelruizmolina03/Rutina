import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Repository } from '../../data/repository';
import { addSession, addSet, baseData } from '../../domain/fixtures';
import type { AppData } from '../../domain/types';
import { createStore } from '../../state/store';
import { StoreContext } from '../../state/useApp';
import { WorkoutScreen } from './WorkoutScreen';

const MON = new Date(2026, 11, 7, 18);
const THU = new Date(2026, 11, 10, 18);
const FRI = new Date(2026, 11, 11, 18);

function setup(when: Date, dayId?: string, data: AppData = baseData(), exerciseId?: string) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(when);
  const repo: Repository = { load: () => ({ data, issue: null }), save: () => ({ ok: true }), subscribe: () => () => {} };
  const store = createStore(repo, () => new Date());
  const route = { tab: 'entreno' as const, ...(dayId ? { dayId } : {}), ...(exerciseId ? { exerciseId } : {}) };
  const view = render(<StoreContext.Provider value={store}><WorkoutScreen route={route} /></StoreContext.Provider>);
  return { store, view };
}
afterEach(() => { vi.useRealTimers(); });

const strip = () => within(screen.getByRole('navigation', { name: 'Esta semana' })).getAllByRole('link');
const cards = () => [...document.querySelectorAll('.ex-list .ex-card')].map(c => c.querySelector('.ex-name')?.firstChild?.textContent);

describe('la semana', () => {
  it('muestra de lunes a domingo; lo pasado bloqueado, hoy y lo que viene', () => {
    setup(THU);
    const labels = strip().map(a => a.getAttribute('aria-label'));
    expect(labels).toEqual([
      'lunes 7: Lunes, 0 de 6, bloqueado',
      'martes 8: Martes, 0 de 6, bloqueado',
      'miércoles 9: Miércoles, 0 de 6, bloqueado',
      'jueves 10: descanso, hoy',
      'viernes 11: descanso, próximo',
      'sábado 12: descanso, próximo',
      'domingo 13: descanso, próximo',
    ]);
    expect(strip()[3]).toHaveAttribute('aria-current', 'page');
  });

  it('un día pasado se ve pero no se edita, y lleva al Historial para corregir', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-12-07' });
    addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 10);
    setup(THU, '2026-12-07', d);
    expect(screen.getByText('Bloqueado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar ejercicios/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Terminar entreno' })).toBeNull();
    expect(screen.getByRole('link', { name: 'ábrelo en el Historial' })).toHaveAttribute('href', `#/historial/${s.id}`);
  });

  it('la ficha de un día pasado es de solo lectura', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-12-07' });
    addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 10);
    setup(THU, '2026-12-07', d, 'prensa');
    const sheet = screen.getByRole('dialog');
    expect(within(sheet).getAllByRole('listitem')).toHaveLength(1);
    expect(within(sheet).queryByRole('button', { name: /^Guardar/ })).toBeNull();
    expect(within(sheet).queryByRole('button', { name: 'Serie' })).toBeNull();
    expect(within(sheet).queryByRole('radio')).toBeNull();
    expect(within(sheet).getByRole('textbox', { name: 'Kg' })).toHaveAttribute('readonly');
  });

  it('un día que aún no ha llegado se ve pero no se edita', () => {
    setup(MON, '2026-12-09');
    expect(screen.getByText('Próximamente')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar ejercicios/ })).toBeNull();
    expect(cards()).toHaveLength(6);
  });

  it('enlaces antiguos (#/entreno/martes) abren el martes de esta semana', () => {
    setup(THU, 'martes');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Martes');
    expect(strip()[1]).toHaveAttribute('aria-current', 'page');
  });
});

describe('editar el entreno de hoy', () => {
  it('se quitan y se añaden ejercicios de cualquier día, y se puede volver a la rutina', async () => {
    setup(MON);
    expect(cards()).toHaveLength(6);
    await userEvent.click(screen.getByRole('button', { name: 'Editar ejercicios de hoy' }));
    const dialog = screen.getByRole('dialog', { name: 'Ejercicios de hoy · Lunes' });
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Prensa de piernas/ }));
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Dominadas/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar (6 ejercicios)' }));
    expect(cards()).toEqual(['Jalón al pecho', 'Remo bajo en polea', 'Press inclinado', 'Press en máquina abierto', 'Extensión de cuádriceps', 'Dominadas']);
    expect(screen.getByText(/Añadido hoy: Dominadas\. Quitado hoy: Prensa de piernas\./)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Volver a la rutina' }));
    expect(cards()).toHaveLength(6);
    expect(cards()).toContain('Prensa de piernas');
  });

  it('un lunes se puede cambiar por un Libre y volver', async () => {
    setup(MON);
    await userEvent.click(screen.getByRole('button', { name: 'Hoy hago un Libre' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Libre');
    expect(screen.getByRole('status')).toHaveTextContent('Hoy haces un Libre en lugar de Lunes.');
    await userEvent.click(screen.getByRole('button', { name: 'Volver a Lunes' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Lunes');
  });
});

describe('Libres de la semana', () => {
  it('un jueves sin rutina se añade un Libre, que empieza vacío', async () => {
    setup(THU);
    expect(screen.getByText('Hoy no toca rutina')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Añadir un Libre hoy' }));
    const dialog = screen.getByRole('dialog', { name: 'Ejercicios del Libre de hoy' });
    expect(within(dialog).getAllByRole('checkbox').some(c => (c as HTMLInputElement).checked)).toBe(false);
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Press militar/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar (1 ejercicio)' }));
    expect(cards()).toEqual(['Press militar']);
    expect(strip()[3]!.getAttribute('aria-label')).toBe('jueves 10: Libre, 0 de 1, hoy');
  });

  it('el viernes se ve el Libre del jueves (bloqueado) y se puede empezar otro', () => {
    const d = baseData();
    const thu = addSession(d, { dayId: 'libre', date: '2026-12-10' });
    addSet(d, thu, 'press-militar', 'press-militar.mancuernas', 'working', 16, 10);
    setup(FRI, undefined, d);
    expect(strip()[3]!.getAttribute('aria-label')).toBe('jueves 10: Libre, 0 de 1, bloqueado');
    expect(screen.getByRole('button', { name: 'Añadir un Libre hoy' })).toBeInTheDocument();
  });

  it('la semana siguiente empieza de cero', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-12-07' });
    addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 10);
    setup(new Date(2026, 11, 14, 18), undefined, d);
    expect(strip()[0]!.getAttribute('aria-label')).toBe('lunes 14: Lunes, 0 de 6, hoy');
    expect(cards()).toHaveLength(6);
  });
});
