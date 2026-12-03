import { describe, expect, it } from 'vitest';
import { clampCrop, layout, pan } from './photo';

const wide = { w: 400, h: 200 };

describe('encuadre de la foto', () => {
  it('sin zoom la imagen cubre justo el círculo y queda centrada', () => {
    const c = clampCrop(wide, { cx: 0.5, cy: 0.5, zoom: 1 });
    expect(layout(wide, c, 100)).toEqual({ width: 200, height: 100, left: -50, top: 0 });
  });

  it('no deja mover la imagen fuera del círculo', () => {
    const c = clampCrop(wide, { cx: 0, cy: 0, zoom: 1 });
    expect(c).toEqual({ cx: 0.25, cy: 0.5, zoom: 1 });
    expect(layout(wide, c, 100).left).toBe(0);
  });

  it('arrastrar a la derecha enseña lo que hay a la izquierda', () => {
    const c = pan(wide, { cx: 0.5, cy: 0.5, zoom: 1 }, 20, 0, 100);
    expect(c.cx).toBeCloseTo(0.4);
    expect(pan(wide, c, 500, 0, 100).cx).toBe(0.25);
  });

  it('el zoom va de 1 a 4', () => {
    expect(clampCrop(wide, { cx: 0.5, cy: 0.5, zoom: 0.2 }).zoom).toBe(1);
    expect(clampCrop(wide, { cx: 0.5, cy: 0.5, zoom: 9 }).zoom).toBe(4);
  });
});
