/* Colores de cada persona. Los clásicos se pueden elegir siempre; los especiales (metales y degradados)
   se desbloquean con logros de entreno, o todavía no se pueden conseguir (amigos y Forge Pro).
   Los tonos están en tokens.css. */
import type { Unlock } from './achievements';

export const PROFILE_COLORS = [
  { id: 'lime', label: 'Lima' },
  { id: 'mint', label: 'Menta' },
  { id: 'teal', label: 'Turquesa' },
  { id: 'sky', label: 'Celeste' },
  { id: 'blue', label: 'Azul' },
  { id: 'violet', label: 'Violeta' },
  { id: 'pink', label: 'Rosa' },
  { id: 'coral', label: 'Coral' },
  { id: 'orange', label: 'Naranja' },
  { id: 'yellow', label: 'Amarillo' },
  { id: 'sand', label: 'Arena' },
  { id: 'stone', label: 'Piedra' },
] as const;

const m = (metric: Extract<Unlock, { kind: 'metric' }>['metric'], n: number): Unlock => ({ kind: 'metric', metric, n });

export const SPECIAL_COLORS = [
  { id: 'copper', label: 'Cobre', unlock: { kind: 'invite', n: 1 } },
  { id: 'silver', label: 'Plata', unlock: { kind: 'invite', n: 3 } },
  { id: 'gold', label: 'Oro', unlock: { kind: 'invite', n: 5 } },
  { id: 'platinum', label: 'Platino', unlock: { kind: 'invite', n: 10 } },
  { id: 'rose-gold', label: 'Oro rosa', unlock: m('days', 30) },
  { id: 'ocean', label: 'Océano', unlock: m('weekStreak', 8) },
  { id: 'aurora', label: 'Aurora', unlock: m('sessions', 100) },
  { id: 'emerald', label: 'Esmeralda', unlock: m('sets', 1000) },
  { id: 'holo', label: 'Holográfico', unlock: { kind: 'premium' } },
  { id: 'obsidian', label: 'Obsidiana', unlock: { kind: 'premium' } },
  { id: 'sunset', label: 'Atardecer', unlock: { kind: 'premium' } },
  { id: 'galaxy', label: 'Galaxia', unlock: { kind: 'premium' } },
] as const satisfies ReadonlyArray<{ id: string; label: string; unlock: Unlock }>;

export type ClassicColor = (typeof PROFILE_COLORS)[number]['id'];
export type SpecialColor = (typeof SPECIAL_COLORS)[number]['id'];
export type ProfileColor = ClassicColor | SpecialColor;

/** Todos los colores que puede tener una persona (los especiales, solo si los ha desbloqueado). */
export const PROFILE_COLOR_IDS = [...PROFILE_COLORS.map(c => c.id), ...SPECIAL_COLORS.map(c => c.id)] as [ProfileColor, ...ProfileColor[]];

export const isSpecial = (id: ProfileColor): id is SpecialColor => SPECIAL_COLORS.some(c => c.id === id);

export const colorLabel = (id: ProfileColor) =>
  [...PROFILE_COLORS, ...SPECIAL_COLORS].find(c => c.id === id)?.label ?? id;

/** Clases CSS del color de una persona (los especiales llevan además person-gem: avatar y nombre con degradado). */
export const personClass = (id: ProfileColor) => `person-${id}${isSpecial(id) ? ' person-gem' : ''}`;
