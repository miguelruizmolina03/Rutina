/* Navegación por hash: recargar en GitHub Pages nunca da 404. */
import { useSyncExternalStore } from 'react';
import { getDay } from '../domain/catalog';

export type Route =
  | { tab: 'entreno'; dayId?: string; exerciseId?: string }
  | { tab: 'historial'; sessionId?: string }
  | { tab: 'progreso' }
  | { tab: 'ajustes' };

const decode = (s: string | undefined) => {
  if (!s) return undefined;
  try { return decodeURIComponent(s); } catch { return undefined; }
};

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, '');
  if (!raw.startsWith('/')) {
    // Enlaces de la v2: #lunes, #martes, #miercoles.
    return raw && getDay(raw) ? { tab: 'entreno', dayId: raw } : { tab: 'entreno' };
  }
  const [tab, a, b] = raw.slice(1).split('/');
  if (tab === 'historial') {
    const sessionId = decode(a);
    return sessionId ? { tab, sessionId } : { tab };
  }
  if (tab === 'ajustes') return { tab };
  if (tab === 'progreso') return { tab };
  if (tab === 'entreno') {
    const dayId = decode(a);
    const exerciseId = decode(b);
    if (dayId && exerciseId) return { tab, dayId, exerciseId };
    if (dayId) return { tab, dayId };
  }
  return { tab: 'entreno' };
}

export function toHash(r: Route): string {
  const parts: string[] = [r.tab];
  if (r.tab === 'entreno') {
    if (r.dayId) parts.push(r.dayId);
    if (r.dayId && r.exerciseId) parts.push(r.exerciseId);
  } else if (r.tab === 'historial' && r.sessionId) {
    parts.push(r.sessionId);
  }
  return `#/${parts.map(encodeURIComponent).join('/')}`;
}

const subscribe = (fn: () => void) => {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
};
const getHash = () => window.location.hash;

export function navigate(r: Route, opts: { replace?: boolean } = {}) {
  const hash = toHash(r);
  if (hash === window.location.hash) return;
  if (opts.replace) {
    history.replaceState(history.state, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = hash;
  }
}

export function useHashRoute(): [Route, typeof navigate] {
  const hash = useSyncExternalStore(subscribe, getHash, () => '');
  return [parseHash(hash), navigate];
}
