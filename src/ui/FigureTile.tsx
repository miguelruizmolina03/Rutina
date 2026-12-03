import { dayOfExercise, getVariant } from '../domain/catalog';
import { Figure } from './Figure';
import './FigureTile.css';

/** Figura pequeña de la variante, sobre baldosa del color de su día. Se queda quieta: es una lista. */
export function FigureTile({ exerciseId, variantId, size = 'sm' }: { exerciseId: string; variantId: string; size?: 'sm' | 'md' }) {
  const variant = getVariant(exerciseId, variantId);
  if (!variant) return null;
  const plate = dayOfExercise(exerciseId)?.plate;
  return <Figure fig={variant.fig} still className={`fig-tile fig-${size}${plate ? ` plate-${plate}` : ''}`} />;
}
