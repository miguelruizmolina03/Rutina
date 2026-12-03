import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Repository } from '../../data/repository';
import { addSession, addSet, baseData } from '../../domain/fixtures';
import { createStore } from '../../state/store';
import { StoreContext } from '../../state/useApp';
import { ProgressScreen } from './ProgressScreen';

afterEach(() => { vi.useRealTimers(); });

function setup() {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 10, 18)); // jueves
  const d = baseData();
  const old = addSession(d, { dayId: 'lunes', date: '2026-11-23' });
  for (let i = 0; i < 3; i++) addSet(d, old, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 40, 10);
  const mon = addSession(d, { dayId: 'lunes', date: '2026-12-07' });
  for (let i = 0; i < 12; i++) addSet(d, mon, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 45, 10);
  addSet(d, mon, 'jalon-pecho', 'jalon-pecho.neutro', 'working', 50, 8);
  const repo: Repository = { load: () => ({ data: d, issue: null }), save: () => ({ ok: true }), subscribe: () => () => {} };
  render(<StoreContext.Provider value={createStore(repo)}><ProgressScreen /></StoreContext.Provider>);
}

const zone = (name: RegExp) => within(screen.getByRole('group', { name: /Mapa de músculos/ })).getAllByRole('button', { name }).at(0)!;

describe('dashboard de progreso', () => {
  it('cada músculo del mapa dice sus series y se elige con un toque', async () => {
    setup();
    const dorsal = zone(/^Dorsal: 13 series$/);
    expect(dorsal).toHaveClass('lv-2');
    await userEvent.click(dorsal);
    expect(screen.getByRole('heading', { level: 2, name: 'Dorsal' })).toBeInTheDocument();
    expect(screen.getByText('En el objetivo')).toBeInTheDocument();
    const stats = screen.getByRole('list', { name: 'Datos' });
    expect(stats).toHaveTextContent('13');
    expect(stats).toHaveTextContent('16'); // 3 + 13 en las últimas 4 semanas
    expect(screen.getByText('50 × 8')).toBeInTheDocument(); // mejor serie del jalón
  });

  it('se elige también con el teclado y desde la lista', async () => {
    setup();
    const biceps = zone(/^Bíceps/);
    biceps.focus();
    fireEvent.keyDown(biceps, { key: 'Enter' });
    expect(screen.getByRole('heading', { level: 2, name: 'Bíceps' })).toBeInTheDocument();
    expect(screen.getByText('Por debajo del objetivo')).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('region', { name: 'Todos los músculos' })).getByRole('button', { name: /Gemelos/ }));
    expect(screen.getByRole('heading', { level: 2, name: 'Gemelos' })).toBeInTheDocument();
    expect(screen.getByText('Sin trabajar', { selector: '.pg-status' })).toBeInTheDocument();
  });

  it('cambia a las últimas 4 semanas', async () => {
    setup();
    expect(zone(/^Dorsal/)).toHaveAccessibleName('Dorsal: 13 series');
    await userEvent.click(screen.getByRole('radio', { name: 'Últimas 4 semanas' }));
    expect(zone(/^Dorsal/)).toHaveAccessibleName('Dorsal: 16 series');
    expect(zone(/^Dorsal/)).toHaveClass('lv-1'); // 16 < 40 en 4 semanas
  });

  it('racha, gráfica del último ejercicio entrenado y logros con lo que desbloquean', async () => {
    setup();
    const streak = screen.getByRole('region', { name: 'Racha' });
    expect(within(streak).getByText('semana seguida').parentElement).toHaveTextContent('1semana seguida'); // la del 23 no es seguida
    const chart = screen.getByRole('region', { name: 'Por ejercicio' });
    expect(within(chart).getByRole('combobox', { name: 'Ejercicio' })).toHaveValue('jalon-pecho');
    expect(within(chart).getByText('45 kg', { selector: '.ex-chart-value strong' })).toBeInTheDocument();
    expect(within(chart).getByText('+5 kg desde el 23 nov')).toBeInTheDocument();
    expect(within(chart).getByRole('img', { name: /Peso máximo por sesión: de 40 kg/ })).toBeInTheDocument();
    await userEvent.click(within(chart).getByRole('radio', { name: 'Volumen' }));
    expect(within(chart).getByText('5.400 kg', { selector: '.ex-chart-value strong' })).toBeInTheDocument();
    const logros = screen.getByRole('region', { name: /Logros/ });
    expect(logros.querySelector('.ach-item.is-done .ach-name')).toHaveTextContent('Primer entreno, conseguido');
    expect(within(logros).getByText(/Desbloqueado: marco Aro/)).toBeInTheDocument();
    expect(within(logros).getByText(/Desbloquea: color Esmeralda/)).toBeInTheDocument();
  });
});
