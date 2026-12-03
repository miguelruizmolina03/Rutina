import { afterEach, describe, expect, it } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/react';
import Intro from './Intro';

// jsdom no trae matchMedia: se simula para decidir si se pide reducir movimiento.
const original = window.matchMedia;
afterEach(() => { window.matchMedia = original; });

const mockReducedMotion = (reduce: boolean) => {
  window.matchMedia = ((q: string) => ({
    matches: reduce && q.includes('reduce'), media: q, onchange: null,
    addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
};

describe('entrada animada', () => {
  it('muestra el logotipo y desaparece sola', async () => {
    mockReducedMotion(false);
    const { container } = render(<Intro />);
    expect(container.querySelector('.intro')).not.toBeNull();
    expect(container.querySelector('.intro-word')?.textContent).toBe('forge');
    await waitFor(() => expect(container.querySelector('.intro')).toBeNull(), { timeout: 3000 });
  });

  it('un toque la salta', async () => {
    mockReducedMotion(false);
    const { container } = render(<Intro />);
    fireEvent.pointerDown(window);
    await waitFor(() => expect(container.querySelector('.intro')).toBeNull(), { timeout: 1500 });
  });

  it('con «reducir movimiento» no se muestra', () => {
    mockReducedMotion(true);
    const { container } = render(<Intro />);
    expect(container.querySelector('.intro')).toBeNull();
  });
});
