import type { Route } from '../../ui/useHashRoute';

export function HistoryScreen({ route }: { route: Extract<Route, { tab: 'historial' }> }) {
  return <h1>Historial {route.sessionId}</h1>;
}
