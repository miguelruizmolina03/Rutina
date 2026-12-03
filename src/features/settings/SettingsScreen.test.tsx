import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Repository } from '../../data/repository';
import { exportJson } from '../../data/transfer';
import { addSession, addSet, baseData } from '../../domain/fixtures';
import { createStore } from '../../state/store';
import { StoreContext } from '../../state/useApp';
import { SettingsScreen } from './SettingsScreen';
import { loadImage, PhotoError, renderPhoto } from './photo';

// jsdom no decodifica imágenes ni dibuja en canvas: se simula abrir y comprimir la foto.
vi.mock('./photo', async importOriginal => ({
  ...(await importOriginal<typeof import('./photo')>()),
  loadImage: vi.fn(),
  renderPhoto: vi.fn(),
}));
const PHOTO = 'data:image/webp;base64,UklGRg==';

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
    expect(await screen.findByRole('alert')).toHaveTextContent('no es una copia de Forge');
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

  it('el botón de color enseña los clásicos y los especiales con candado', async () => {
    const store = setup();
    expect(screen.queryByRole('radio', { name: 'Coral' })).toBeNull();
    const btn = screen.getAllByRole('button', { name: /Color: Lima/ })[0]!;
    await userEvent.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('radio')).toHaveLength(12 + 3);
    await userEvent.click(screen.getByRole('radio', { name: 'Coral' }));
    expect(store.getSnapshot().data.profiles[0]!.color).toBe('coral');
    expect(screen.getByRole('button', { name: /Color: Coral/ })).toBeInTheDocument();
    const gold = screen.getByRole('listitem', { name: 'Oro, bloqueado. Invita a 5 amigos.' });
    expect(within(gold).queryByRole('radio')).toBeNull();
    expect(screen.getByRole('listitem', { name: /Holográfico, bloqueado. Exclusivo de Forge Pro/ })).toBeInTheDocument();
  });

  it('foto: vista previa, solo se pone al aceptar y se puede volver a la inicial', async () => {
    const store = setup();
    const release = vi.fn();
    vi.mocked(loadImage).mockResolvedValue({ src: 'blob:x', size: { w: 400, h: 300 }, img: new Image(), release });
    vi.mocked(renderPhoto).mockReturnValue(PHOTO);
    const file = new File(['x'], 'yo.png', { type: 'image/png' });

    await userEvent.upload(screen.getByLabelText('Foto de Ana'), file);
    let dlg = await screen.findByRole('dialog', { name: 'Vista previa' });
    await userEvent.click(within(dlg).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.getSnapshot().data.profiles[0]!.photo).toBeUndefined();
    expect(release).toHaveBeenCalled();

    await userEvent.upload(screen.getByLabelText('Foto de Ana'), file);
    dlg = await screen.findByRole('dialog', { name: 'Vista previa' });
    await userEvent.click(within(dlg).getByRole('button', { name: 'Usar esta foto' }));
    expect(store.getSnapshot().data.profiles[0]!.photo).toBe(PHOTO);

    await userEvent.click(screen.getByRole('button', { name: 'Usar inicial' }));
    expect(store.getSnapshot().data.profiles[0]).not.toHaveProperty('photo');
    expect(screen.queryByRole('button', { name: 'Usar inicial' })).toBeNull();
  });

  it('si la imagen no se puede abrir lo dice y no abre la vista previa', async () => {
    setup();
    vi.mocked(loadImage).mockRejectedValue(new PhotoError('No se ha podido abrir esta imagen. Prueba con una JPG, PNG o WebP.'));
    await userEvent.upload(screen.getByLabelText('Foto de Luis'), new File(['x'], 'raro.png', { type: 'image/png' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No se ha podido abrir esta imagen');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('marcos: ninguno libre al empezar; se ven todos con candado y cómo conseguirlos, por dificultad', async () => {
    setup();
    await userEvent.click(screen.getAllByRole('button', { name: /Marco: ninguno/ })[0]!);
    const frames = screen.getByRole('region', { name: 'Marcos' });
    const items = within(frames).getAllByRole('listitem');
    expect(items).toHaveLength(15);
    expect(items.every(li => /bloqueado/.test(li.getAttribute('aria-label') ?? ''))).toBe(true);
    const radios = within(frames).getAllByRole('radio');
    expect(radios).toHaveLength(1);
    expect(radios[0]).toHaveAccessibleName('Sin marco');
    expect(within(frames).getByRole('listitem', { name: 'Marco Aro, bloqueado. Completa tu primer entreno (llevas 0 de 1).' })).toBeInTheDocument();
    expect(within(frames).getByRole('listitem', { name: 'Marco Corona, bloqueado. Invita a 10 amigos.' })).toBeInTheDocument();
    expect(within(frames).getByRole('listitem', { name: /Marco Diamante, bloqueado. Exclusivo de Forge Pro/ })).toBeInTheDocument();
    for (const t of ['Fáciles', 'Medios', 'Difíciles', 'Forge Pro']) expect(within(frames).getByRole('heading', { name: t })).toBeInTheDocument();
  });

  it('los logros de entreno desbloquean marcos y colores de verdad; amigos y Forge Pro siguen cerrados', async () => {
    const data = baseData();
    // 30 días entrenando con 2 series cada uno: primer entreno, 10 series, 3 días y 25 entrenos, y oro rosa (30 días).
    for (let i = 0; i < 30; i++) {
      const s = addSession(data, { dayId: 'lunes', date: `2026-10-${String(i + 1).padStart(2, '0')}` });
      addSet(data, s, 'e', 'v', 'working', 40, 8);
      addSet(data, s, 'e', 'v', 'working', 40, 8);
    }
    const store = setup(data);
    await userEvent.click(screen.getAllByRole('button', { name: /Marco: ninguno/ })[0]!);
    const frames = screen.getByRole('region', { name: 'Marcos' });
    await userEvent.click(within(frames).getByRole('radio', { name: /Aro/ }));
    expect(store.getSnapshot().data.profiles[0]!.frame).toBe('ring');
    expect(within(frames).getByRole('radio', { name: /Escudo/ })).toBeInTheDocument();
    expect(within(frames).getByRole('listitem', { name: /Marco Laurel, bloqueado. Completa 100 entrenos \(llevas 30 de 100\)/ })).toBeInTheDocument();
    expect(within(frames).getByRole('listitem', { name: /Marco Neón, bloqueado. Invita a 1 amigo/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Marco: Aro/ })).toBeInTheDocument();
    await userEvent.click(within(frames).getByRole('radio', { name: /Sin marco/ }));
    expect(store.getSnapshot().data.profiles[0]!.frame).toBeUndefined();

    await userEvent.click(screen.getAllByRole('button', { name: /Color: Lima/ })[0]!);
    await userEvent.click(screen.getByRole('radio', { name: /Oro rosa/ }));
    expect(store.getSnapshot().data.profiles[0]!.color).toBe('rose-gold');
    expect(screen.getByRole('listitem', { name: /Oro, bloqueado/ })).toBeInTheDocument();
  });
});
