import { figure as raw, isAnimated as rawAnimated } from './figures-data.js';
import type { FigureKey } from './types';

export const FIGURE_KEYS: readonly FigureKey[] = [
  'jalon', 'remo', 'inclinado', 'pressab', 'prensa', 'extension', 'curl', 'martillo',
  'frances', 'polea', 'militar', 'laterales', 'incl2', 'pred', 'tras', 'press',
  'aperturas', 'remoalto', 'dominadas', 'rumano', 'femoral', 'gemelos',
];

/** Marcado SVG estático de la figura. Nunca contiene datos del usuario. */
export const figureSvg = (key: FigureKey): string => raw(key);
export const isAnimated = (key: FigureKey): boolean => rawAnimated(key);
