import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Repository } from '../../data/repository';
import { addSession, addSet, baseData, P2 } from '../../domain/fixtures';
import type { AppData } from '../../domain/types';
import { createStore } from '../../state/store';
import { StoreContext } from '../../state/useApp';
import { Toaster } from '../../ui/Toaster';
import { HistoryScreen } from './HistoryScreen';

function setup(data: AppData, sessionId?: string) {
  const repo: Repository = { load: () => ({ data, issue: null }), save: () => ({ ok: true }), subscribe: () => () => {} };
  const store = createStore(repo);
  render(
    <StoreContext.Provider value={store}>
      <HistoryScreen route={sessionId ? { tab: 'historial', sessionId } : { tab: 'historial' }} />
      <Toaster />
    </StoreContext.Provider>,
  );
  return store;
}

function sample() {
  const d = baseData();
  const a = addSession(d, { dayId: 'lunes', date: '2026-11-24' });
  addSet(d, a, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 40, 10);
  const b = addSession(d, { dayId: 'martes', date: '2026-11-25' });
  addSet(d, b, 'press-militar', 'press-militar.mancuernas', 'working', 16, 10);
  const other = addSession(d, { dayId: 'lunes', date: '2026-11-26', profileId: P2 });
  addSet(d, other, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 30, 10);
  const legacy = addSession(d, { dayId: 'miercoles', date: '2026-11-20', source: 'legacy' });
  addSet(d, legacy, 'dominadas', 'dominadas.libres', 'working', 0, null);
  return { d, a, b, other, legacy };
}

describe('HistoryScreen', () => {
  it('lista las sesiones de la persona activa, la más reciente primero', () => {
    setup(sample().d);
    const items = screen.getAllByRole('list', { name: /^Sesiones/ }).flatMap(l => within(l).getAllByRole('link'));
    expect(items.map(i => i.querySelector('.hist-day')?.textContent)).toEqual(['Martes', 'Lunes', 'Miércoles']);
  });

  it('no muestra sesiones de la otra persona', () => {
    setup(sample().d);
    expect(screen.getAllByRole('list', { name: /^Sesiones/ }).flatMap(l => within(l).getAllByRole('link'))).toHaveLength(3);
  });

  it('las sesiones importadas se etiquetan', () => {
    setup(sample().d);
    expect(screen.getByText('Importada de la versión anterior')).toBeInTheDocument();
  });

  it('estado vacío', () => {
    setup(baseData());
    expect(screen.getByText('Aún no hay sesiones')).toBeInTheDocument();
    expect(screen.getByText(/Abre un ejercicio y marca tu primera serie/)).toBeInTheDocument();
  });

  it('el detalle muestra C/E, kg × reps y la variante', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'miercoles', date: '2026-11-25' });
    addSet(d, s, 'dominadas', 'dominadas.asistida', 'warmup', 40, 5);
    addSet(d, s, 'dominadas', 'dominadas.asistida', 'working', 30, 8);
    setup(d, s.id);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Miércoles');
    const block = screen.getByRole('heading', { name: 'Dominadas' }).closest('section')!;
    expect(block).toHaveTextContent('Asistidas en máquina');
    const rows = within(block).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('C');
    expect(rows[0]).toHaveTextContent('40 × 5');
    expect(rows[1]).toHaveTextContent('1');
    expect(rows[1]).toHaveTextContent('30 × 8');
  });

  it('borrar la sesión ofrece deshacer y deshacer la restaura', async () => {
    const { d, a } = sample();
    const store = setup(d, a.id);
    await userEvent.click(screen.getByRole('button', { name: 'Borrar sesión' }));
    expect(store.getSnapshot().data.sessions.some(s => s.id === a.id)).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(store.getSnapshot().data.sessions.some(s => s.id === a.id)).toBe(true);
  });

  it('una sesión inexistente avisa y ofrece volver', () => {
    setup(baseData(), 'no-existe');
    expect(screen.getByText('Esta sesión ya no existe.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Volver al historial/ })).toBeInTheDocument();
  });
});

describe('editar una sesión del historial', () => {
  it('cambia kg, añade una serie y borrar se puede deshacer', async () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-11-24' });
    addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 10);
    const store = setup(d, s.id);
    await userEvent.click(screen.getByRole('button', { name: 'Editar series' }));
    const table = screen.getByRole('list', { name: 'Series de Prensa de piernas' });
    const kg = within(table).getByRole('textbox', { name: 'Kg' });
    await userEvent.clear(kg);
    await userEvent.type(kg, '105{Enter}');
    expect(store.getSnapshot().data.sets[0]!.kg).toBe(105);

    await userEvent.click(screen.getByRole('button', { name: 'Serie' }));
    expect(store.getSnapshot().data.sets.map(x => [x.kg, x.reps, x.order])).toEqual([[105, 10, 0], [105, 10, 1]]);

    await userEvent.click(within(table).getByRole('button', { name: 'Serie 2 guardada. Quitar' }));
    expect(store.getSnapshot().data.sets).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(store.getSnapshot().data.sets).toHaveLength(2);
  });
});

describe('variantes en el historial', () => {
  it('una sesión con dos variantes del mismo ejercicio las muestra por separado, con su figura', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'miercoles', date: '2026-11-25' });
    addSet(d, s, 'dominadas', 'dominadas.asistida', 'working', 30, 8);
    addSet(d, s, 'dominadas', 'dominadas.banda', 'working', 0, 6);
    setup(d, s.id);
    const block = screen.getByRole('heading', { name: 'Dominadas' }).closest('section')!;
    expect(within(block).getByText('Asistidas en máquina')).toBeInTheDocument();
    expect(within(block).getByText('Con banda')).toBeInTheDocument();
    expect(block.querySelectorAll('.fig-tile')).toHaveLength(2);
  });
});

describe('historial por semanas', () => {
  it('agrupa las sesiones por semana de lunes a domingo, la más reciente primero', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 2, 18)); // miércoles 2 dic
    const d = baseData();
    const a = addSession(d, { dayId: 'lunes', date: '2026-11-23' });
    addSet(d, a, 'prensa', 'prensa.45', 'working', 100, 10);
    const b = addSession(d, { dayId: 'miercoles', date: '2026-11-25' });
    addSet(d, b, 'prensa', 'prensa.45', 'working', 100, 10);
    const c = addSession(d, { dayId: 'lunes', date: '2026-11-30' });
    addSet(d, c, 'prensa', 'prensa.45', 'working', 100, 10);
    setup(d);
    const titles = screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent).filter(t => t?.startsWith('Semana') || t === 'Esta semana');
    expect(titles).toEqual(['Esta semana', 'Semana del 23 nov al 29 nov']);
    expect(within(screen.getByRole('list', { name: 'Sesiones · Semana del 23 nov al 29 nov' })).getAllByRole('link')).toHaveLength(2);
    vi.useRealTimers();
  });
});
