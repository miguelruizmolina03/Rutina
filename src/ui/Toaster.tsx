import { useEffect, useSyncExternalStore } from 'react';
import { Icon } from './Icon';
import { dismissToast, TOAST_MS, toastStore, type ToastItem } from './toast';
import './Toaster.css';

function Toast({ item }: { item: ToastItem }) {
  useEffect(() => {
    // El tiempo se para con la pestaña oculta: al volver, el aviso sigue ahí.
    let left = TOAST_MS;
    let started = Date.now();
    let timer = window.setTimeout(() => dismissToast(item.id), left);
    const onVis = () => {
      if (document.hidden) {
        window.clearTimeout(timer);
        left -= Date.now() - started;
      } else {
        started = Date.now();
        timer = window.setTimeout(() => dismissToast(item.id), Math.max(left, 1500));
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [item.id]);

  return (
    <li className="toast">
      <span className="toast-msg">{item.message}</span>
      {item.undo && (
        <button
          type="button"
          className="toast-undo"
          onClick={() => { item.undo?.(); dismissToast(item.id); }}
        >
          <Icon name="arrow-counter-clockwise" />Deshacer
        </button>
      )}
      <button type="button" className="toast-close" aria-label="Cerrar aviso" onClick={() => dismissToast(item.id)}>
        <Icon name="x" />
      </button>
    </li>
  );
}

export function Toaster() {
  const items = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot, toastStore.getSnapshot);
  return (
    <section className="toaster" aria-label="Avisos">
      <ol aria-live="polite" aria-relevant="additions">
        {items.map(t => <Toast key={t.id} item={t} />)}
      </ol>
    </section>
  );
}
