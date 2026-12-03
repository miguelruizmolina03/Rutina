import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Repository } from '../../data/repository';
import { getDay, getExercise } from '../../domain/catalog';
import { addSession, addSet, baseData, P1 } from '../../domain/fixtures';
import type { AppData } from '../../domain/types';
import { createStore } from '../../state/store';
import { StoreContext } from '../../state/useApp';
import { ExerciseSheet } from './ExerciseSheet';
import { Toaster } from '../../ui/Toaster';
import { figureSvg } from '../../domain/figures';
import { chosenVariant } from '../../state/variantChoice';

const TODAY = new Date(2026, 11, 2, 18, 0);

function setup(exerciseId: string, data: AppData = baseData()) {
  const repo: Repository = { load: () => ({ data, issue: null }), save: () => ({ ok: true }), subscribe: () => () => {} };
  const store = createStore(repo, () => TODAY);
  const ex = getExercise(exerciseId)!;
  const day = getDay(['lunes', 'martes', 'miercoles'].find(id => getDay(id)!.exercises.includes(ex))!)!;
  render(
    <StoreContext.Provider value={store}>
      <ExerciseSheet day={day} ex={ex} profileId={P1} today={TODAY} onClose={vi.fn()} onGo={vi.fn()} />
      <Toaster />
    </StoreContext.Provider>,
  );
  return store;
}

const rows = () => within(screen.getByRole('list', { name: 'Series' })).getAllByRole('listitem');
const values = (label: 'Kg' | 'Reps') => rows().map(r => (within(r).getByRole('textbox', { name: label }) as HTMLInputElement).value);

describe('ExerciseSheet', () => {
  it('sin historial muestra target.sets filas efectivas con reps = repsMax', () => {
    setup('jalon-pecho');
    expect(rows()).toHaveLength(4);
    expect(values('Reps')).toEqual(['12', '12', '12', '12']);
    expect(values('Kg')).toEqual(['', '', '', '']);
    expect(screen.getByText(/Sin registros con agarre ancho/)).toBeInTheDocument();
  });

  it('con historial de la variante muestra sus kg y reps como sugerencia', () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-11-30' });
    addSet(d, s, 'jalon-pecho', 'jalon-pecho.ancho', 'warmup', 25, 12);
    for (const kg of [40, 42.5, 42.5, 45]) addSet(d, s, 'jalon-pecho', 'jalon-pecho.ancho', 'working', kg, 10);
    setup('jalon-pecho', d);
    expect(values('Kg')).toEqual(['25', '40', '42,5', '42,5', '45']);
    expect(within(rows()[0]!).getByRole('button', { name: /Cambiar a efectiva/ })).toHaveTextContent('C');
    expect(screen.getByText(/Última vez con agarre ancho, 30 nov/)).toBeInTheDocument();
  });

  it('cambiar de variante cambia la sugerencia y no toca las series guardadas', async () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'miercoles', date: '2026-11-25' });
    addSet(d, s, 'dominadas', 'dominadas.asistida', 'working', 30, 8);
    const store = setup('dominadas', d);
    expect(screen.getByRole('radio', { name: 'Asistidas en máquina' })).toBeChecked();
    expect(values('Kg')[0]).toBe('30');

    await userEvent.click(screen.getByRole('button', { name: 'Guardar serie 1' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Con banda' }));
    expect(values('Kg')).toEqual(['30', '', '', '']);
    const today = store.getSnapshot().data.sets.filter(x => x.sessionId !== s.id);
    expect(today.map(x => x.variantId)).toEqual(['dominadas.asistida']);
    expect(screen.getByText('Asistidas en máquina', { selector: '.set-variant' })).toBeInTheDocument();
  });

  it('ejercicio de una sola variante no muestra selector', () => {
    setup('press-maquina-abierto');
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('+ Calentamiento añade una fila de calentamiento al principio', async () => {
    setup('prensa');
    await userEvent.click(screen.getByRole('button', { name: 'Calentamiento' }));
    expect(rows()).toHaveLength(5);
    expect(within(rows()[0]!).getByRole('button', { name: /Cambiar a efectiva/ })).toHaveTextContent('C');
  });

  it('guardar todas las efectivas anuncia «Ejercicio completo»', async () => {
    const store = setup('press-maquina-abierto');
    for (let i = 0; i < 3; i++) {
      await userEvent.click(screen.getAllByRole('button', { name: /^Guardar serie/ })[0]!);
    }
    expect(screen.getByRole('status')).toHaveTextContent('Serie 3 guardada: 12 reps. Ejercicio completo.');
    expect(store.getSnapshot().data.sets).toHaveLength(3);
  });

  it('quitar una serie guardada ofrece deshacer y la devuelve a la tabla', async () => {
    const store = setup('prensa');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar serie 1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Serie 1 guardada. Quitar' }));
    expect(store.getSnapshot().data.sets).toHaveLength(0);
    expect(rows()).toHaveLength(4);
  });

  it('una fila sugerida se puede borrar y recuperar con deshacer', async () => {
    const store = setup('press-maquina');
    expect(rows()).toHaveLength(4);
    await userEvent.click(screen.getByRole('button', { name: 'Borrar serie 4' }));
    expect(rows()).toHaveLength(3);
    expect(store.getSnapshot().data.sets).toHaveLength(0);
    // El aviso más reciente (los de otras pruebas pueden seguir en la lista global de avisos).
    await userEvent.click(screen.getAllByRole('button', { name: 'Deshacer' }).at(-1)!);
    expect(rows()).toHaveLength(4);
  });

  it('al cambiar de agarre cambia la figura y se recuerda la elección de hoy', async () => {
    const { container } = { container: document.body };
    setup('jalon-pecho');
    const fig = () => container.querySelector('.sheet-fig .fig')!.innerHTML;
    // Se compara tras pasar por el DOM, que reescribe las etiquetas autocerradas.
    const html = (key: Parameters<typeof figureSvg>[0]) => { const d = document.createElement('div'); d.innerHTML = figureSvg(key); return d.innerHTML; };
    expect(fig()).toBe(html('jalon'));
    await userEvent.click(screen.getByRole('radio', { name: 'Agarre supino' }));
    expect(fig()).toBe(html('jalon-supino'));
    await userEvent.click(screen.getByRole('radio', { name: 'Agarre neutro estrecho' }));
    expect(fig()).toBe(html('jalon-neutro'));
    expect(chosenVariant(P1, 'jalon-pecho', '2026-12-02')).toBe('jalon-pecho.neutro');
  });

  it('temporizador de descanso: solo si está encendido, al guardar una serie efectiva', async () => {
    const off = setup('jalon-pecho');
    await userEvent.click(within(rows()[0]!).getByRole('button', { name: /Guardar serie 1/ }));
    expect(screen.queryByRole('region', { name: 'Temporizador de descanso' })).toBeNull();
    expect(off.getSnapshot().data.sets).toHaveLength(1);
  });

  it('con el temporizador encendido arranca con el descanso del ejercicio y se puede saltar', async () => {
    const d = baseData();
    d.restTimer = true;
    setup('jalon-pecho', d);
    await userEvent.click(within(rows()[0]!).getByRole('button', { name: /Guardar serie 1/ }));
    const timer = screen.getByRole('region', { name: 'Temporizador de descanso' });
    expect(within(timer).getByRole('timer')).toHaveTextContent('1:30');
    await userEvent.click(within(timer).getByRole('button', { name: 'Añadir 15 segundos' }));
    expect(within(timer).getByRole('timer')).toHaveTextContent('1:45');
    await userEvent.click(within(timer).getByRole('button', { name: 'Saltar descanso' }));
    expect(screen.queryByRole('region', { name: 'Temporizador de descanso' })).toBeNull();
  });

  it('sugiere subir peso si la última vez hizo el máximo en todas, y lo pone con un toque', async () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-11-30' });
    for (let i = 0; i < 4; i++) addSet(d, s, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 40, 12);
    setup('jalon-pecho', d);
    expect(screen.getByText(/toca subir a 42,5 kg/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Usar 42,5 × 10' }));
    expect(values('Kg')).toEqual(['42,5', '42,5', '42,5', '42,5']);
    expect(values('Reps')).toEqual(['10', '10', '10', '10']);
    expect(screen.queryByRole('button', { name: /Usar/ })).toBeNull();
  });

  it('al batir un récord lo celebra y la serie lleva su trofeo', async () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-11-30' });
    addSet(d, s, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 40, 10);
    setup('jalon-pecho', d);
    await userEvent.click(screen.getByRole('button', { name: /Usar 40 × 11/ }));
    await userEvent.click(within(rows()[0]!).getByRole('button', { name: /Guardar serie 1/ }));
    expect(screen.getByText(/¡Récord de 1RM estimado! 40 × 11/, { selector: '.pr-banner' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Récord de 1RM estimado/);
    expect(within(rows()[0]!).getByText('Récord 1RM')).toBeInTheDocument();
  });
});
