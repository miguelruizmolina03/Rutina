import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SetRow } from './SetRow';

function setup(deletable = true) {
  const onDelete = vi.fn();
  const onCheck = vi.fn();
  render(<ul><SetRow number={1} type="working" kg={40} reps={10} saved={false} onToggleType={vi.fn()} onKg={vi.fn()} onReps={vi.fn()} onCheck={onCheck} {...(deletable ? { onDelete } : {})} /></ul>);
  const li = screen.getByRole('listitem');
  // jsdom no implementa la captura de puntero.
  li.setPointerCapture = vi.fn();
  return { li, onDelete, onCheck };
}

const swipe = (el: HTMLElement, dx: number, dy = 0) => {
  fireEvent.pointerDown(el, { pointerId: 1, button: 0, clientX: 200, clientY: 100 });
  fireEvent.pointerMove(el, { pointerId: 1, clientX: 200 + dx / 2, clientY: 100 + dy / 2 });
  fireEvent.pointerMove(el, { pointerId: 1, clientX: 200 + dx, clientY: 100 + dy });
  fireEvent.pointerUp(el, { pointerId: 1, clientX: 200 + dx, clientY: 100 + dy });
};

describe('deslizar para borrar', () => {
  it('pasado el umbral borra la serie', () => {
    vi.useFakeTimers();
    const { li, onDelete } = setup();
    swipe(li, -140);
    vi.advanceTimersByTime(200);
    expect(onDelete).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('un arrastre corto y lento vuelve a su sitio', () => {
    vi.useFakeTimers();
    const { li, onDelete } = setup();
    fireEvent.pointerDown(li, { pointerId: 1, button: 0, clientX: 200, clientY: 100 });
    vi.advanceTimersByTime(1000);
    fireEvent.pointerMove(li, { pointerId: 1, clientX: 170, clientY: 100 });
    vi.advanceTimersByTime(1000);
    fireEvent.pointerUp(li, { pointerId: 1, clientX: 170, clientY: 100 });
    vi.advanceTimersByTime(300);
    expect(onDelete).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('un gesto vertical es scroll, no borra', () => {
    vi.useFakeTimers();
    const { li, onDelete } = setup();
    swipe(li, -20, 120);
    vi.advanceTimersByTime(300);
    expect(onDelete).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('una fila sin onDelete no se desliza', () => {
    vi.useFakeTimers();
    const { li, onDelete } = setup(false);
    swipe(li, -200);
    vi.advanceTimersByTime(300);
    expect(onDelete).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('la papelera borra la fila y nombra la serie', () => {
    const { onDelete } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Borrar serie 1' }));
    expect(onDelete).toHaveBeenCalledOnce();
  });
});
