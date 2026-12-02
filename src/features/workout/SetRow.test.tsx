import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SetRow, type SetRowProps } from './SetRow';

function setup(props: Partial<SetRowProps> = {}) {
  const handlers = { onToggleType: vi.fn(), onKg: vi.fn(), onReps: vi.fn(), onCheck: vi.fn() };
  render(<ul><SetRow number={2} type="working" kg={40} reps={10} saved={false} {...handlers} {...props} /></ul>);
  return handlers;
}

describe('SetRow', () => {
  it('pulsar la etiqueta alterna calentamiento/efectiva', async () => {
    const h = setup();
    const btn = screen.getByRole('button', { name: /serie efectiva/ });
    expect(btn).toHaveTextContent('2');
    expect(btn.getAttribute('aria-label')).toContain(btn.textContent ?? 'x');
    await userEvent.click(btn);
    expect(h.onToggleType).toHaveBeenCalledOnce();
  });

  it('una de calentamiento se etiqueta C', () => {
    setup({ type: 'warmup', number: null });
    const btn = screen.getByRole('button', { name: /Cambiar a efectiva/ });
    expect(btn).toHaveTextContent('C');
    expect(btn.getAttribute('aria-label')?.startsWith('C')).toBe(true);
  });

  it('el check guarda la fila', async () => {
    const h = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar serie 2' }));
    expect(h.onCheck).toHaveBeenCalledOnce();
  });

  it('Enter en el campo de reps guarda una fila sin guardar', async () => {
    const h = setup();
    await userEvent.type(screen.getByRole('textbox', { name: 'Reps' }), '{Enter}');
    expect(h.onCheck).toHaveBeenCalledOnce();
  });

  it('guardada: el check está pulsado y ofrece quitarla', () => {
    setup({ saved: true });
    expect(screen.getByRole('button', { name: 'Serie 2 guardada. Quitar' })).toHaveAttribute('aria-pressed', 'true');
  });
});
