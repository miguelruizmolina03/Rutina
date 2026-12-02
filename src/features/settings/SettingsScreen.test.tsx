import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Repository } from '../../data/repository';
import { exportJson } from '../../data/transfer';
import { addSession, addSet, baseData } from '../../domain/fixtures';
import { createStore } from '../../state/store';
import { StoreContext } from '../../state/useApp';
import { SettingsScreen } from './SettingsScreen';

function setup(data = baseData()) {
  const repo: Repository = { load: () => ({ data, issue: null }), save: () => ({ ok: true }), subscribe: () => () => {} };
  const store = createStore(repo, () => new Date(2026, 11, 2, 18));
  render(<StoreContext.Provider value={store}><SettingsScreen today={new Date(2026, 11, 2, 18)} /></StoreContext.Provider>);
  return store;
}

const fileInput = () => screen.getByLabelText('Importar copia') as HTMLInputElement;
const upload = async (text: string) => {
  const file = new File([text], 'copia.json', { type: 'application/json' });
  await userEvent.upload(fileInput(), file);
};

afterEach(() => vi.restoreAllMocks());

describe('SettingsScreen', () => {
  it('renombrar persona se guarda al salir del campo', async () => {
    const store = setup();
    const input = screen.getByRole('textbox', { name: 'Nombre de la persona 1' });
    await userEvent.clear(input);
    await userEvent.type(input, 'Carla');
    fireEvent.blur(input);
    expect(store.getSnapshot().data.profiles[0]!.name).toBe('Carla');
  });

  it('nombre vacío vuelve a «Persona N»', async () => {
    const store = setup();
    const input = screen.getByRole('textbox', { name: 'Nombre de la persona 2' });
    await userEvent.clear(input);
    fireEvent.blur(input);
    expect(store.getSnapshot().data.profiles[1]!.name).toBe('Persona 2');
    expect(input).toHaveValue('Persona 2');
  });

  it('cambia el tema', async () => {
    const store = setup();
    await userEvent.click(screen.getByRole('radio', { name: 'Oscuro' }));
    expect(store.getSnapshot().data.theme).toBe('dark');
  });

  it('importar un JSON válido muestra vista previa y solo reemplaza al confirmar', async () => {
    const store = setup();
    const other = baseData();
    other.profiles[0]!.name = 'Importada';
    const s = addSession(other, { dayId: 'lunes', date: '2026-11-01' });
    addSet(other, s, 'prensa', 'prensa.45', 'working', 100, 10);
    await upload(exportJson(other));
    const preview = await screen.findByRole('region', { name: 'Copia a importar' });
    expect(preview).toHaveTextContent('1 sesiones');
    expect(preview).toHaveTextContent('1 series');
    expect(preview).toHaveTextContent('Importada');
    expect(store.getSnapshot().data.profiles[0]!.name).toBe('Ana');
    await userEvent.click(within(preview).getByRole('button', { name: 'Reemplazar mis datos' }));
    expect(store.getSnapshot().data.profiles[0]!.name).toBe('Importada');
  });

  it('importar un JSON inválido muestra el error y no cambia nada', async () => {
    const store = setup();
    const before = store.getSnapshot().data;
    await upload('{"hola": 1}');
    expect(await screen.findByRole('alert')).toHaveTextContent('no es una copia de Rutina');
    expect(store.getSnapshot().data).toBe(before);
  });

  it('borrar todo exige escribir el nombre de la persona activa', async () => {
    const d = baseData();
    const s = addSession(d, { dayId: 'lunes', date: '2026-11-01' });
    addSet(d, s, 'prensa', 'prensa.45', 'working', 100, 10);
    const store = setup(d);
    await userEvent.click(screen.getByRole('button', { name: 'Borrar todos los datos…' }));
    const confirm = screen.getByRole('button', { name: 'Borrar todo' });
    expect(confirm).toBeDisabled();
    await userEvent.type(screen.getByRole('textbox', { name: /Escribe «Ana»/ }), 'Ana');
    expect(confirm).toBeEnabled();
    await userEvent.click(confirm);
    expect(store.getSnapshot().data.sets).toEqual([]);
  });

  it('exportar descarga rutina-AAAA-MM-DD.json', async () => {
    setup();
    const createObjectURL = vi.fn(() => 'blob:x');
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('rutina-2026-12-02.json');
    });
    await userEvent.click(screen.getByRole('button', { name: 'Exportar copia' }));
    expect(click).toHaveBeenCalledOnce();
    expect(createObjectURL).toHaveBeenCalledOnce();
  });
});
