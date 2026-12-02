import type { Route } from '../../ui/useHashRoute';

export function WorkoutScreen({ route }: { route: Extract<Route, { tab: 'entreno' }> }) {
  return <h1>Entreno {route.dayId}</h1>;
}
