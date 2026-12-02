/* Avisos breves con «Deshacer». Un único lugar para que cualquier pantalla pueda lanzarlos. */
export interface ToastItem {
  id: number;
  message: string;
  undo?: () => void;
}

let items: ToastItem[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(fn => fn());

export const TOAST_MS = 6000;

export function toast(message: string, opts: { undo?: () => void } = {}): number {
  const id = ++seq;
  items = [...items.slice(-2), { id, message, ...opts }];
  emit();
  return id;
}

export function dismissToast(id: number) {
  items = items.filter(t => t.id !== id);
  emit();
}

export const toastStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  },
  getSnapshot: () => items,
};
