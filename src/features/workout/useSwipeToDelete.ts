import { useRef, type MouseEvent, type PointerEvent } from 'react';

/* Deslizar a la izquierda para borrar. Basta un gesto rápido (velocidad) o pasar el umbral;
   hacia la derecha hay fricción en vez de un tope seco. Con el dedo vale empezar en cualquier punto de la
   fila (los campos ocupan casi todo); con el ratón no se empieza en un campo, para poder seleccionar texto.
   Se ignoran los segundos dedos. */
const THRESHOLD = 96;
const VELOCITY = 0.11; // px/ms
const SLOP = 8;

export function useSwipeToDelete(onDelete: (() => void) | undefined) {
  const state = useRef<{ id: number; x: number; y: number; t: number; dx: number; active: boolean } | null>(null);
  const moved = useRef(false);

  const el = (e: PointerEvent<HTMLElement>) => e.currentTarget.querySelector<HTMLElement>('.set-row');

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    if (!onDelete || state.current || e.button !== 0) return;
    if (e.pointerType === 'mouse' && (e.target as HTMLElement).closest('input')) return;
    state.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, active: false };
    moved.current = false;
  }

  function onPointerMove(e: PointerEvent<HTMLElement>) {
    const s = state.current;
    if (!s || e.pointerId !== s.id) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.active) {
      if (Math.abs(dy) > SLOP && Math.abs(dy) > Math.abs(dx)) { state.current = null; return; } // es scroll vertical
      if (Math.abs(dx) < SLOP) return;
      s.active = true;
      moved.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.classList.add('is-swiping');
    }
    s.dx = dx < 0 ? dx : dx * 0.2;
    const row = el(e);
    if (row) row.style.transform = `translateX(${s.dx}px)`;
  }

  function onPointerUp(e: PointerEvent<HTMLElement>) {
    const s = state.current;
    state.current = null;
    if (!s || e.pointerId !== s.id || !s.active) return;
    const host = e.currentTarget;
    host.classList.remove('is-swiping');
    const row = el(e);
    const velocity = Math.abs(s.dx) / Math.max(1, performance.now() - s.t);
    const remove = s.dx < -THRESHOLD || (s.dx < -24 && velocity > VELOCITY);
    if (!row) return;
    // Que el campo donde empezó el gesto no se quede con el foco (y el teclado abierto).
    if (row.contains(document.activeElement) && document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (remove) {
      row.style.transform = 'translateX(-110%)';
      window.setTimeout(() => onDelete?.(), 160);
    } else {
      row.style.transform = '';
    }
  }

  /* Tras arrastrar, el click que dispara el navegador al soltar no debe pulsar el botón de debajo. */
  function onClickCapture(e: MouseEvent<HTMLElement>) {
    if (moved.current) { e.stopPropagation(); e.preventDefault(); moved.current = false; }
  }

  return onDelete
    ? { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onClickCapture }
    : {};
}
