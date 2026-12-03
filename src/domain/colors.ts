/* Colores de cada persona. Los clásicos se pueden elegir; los especiales se ven con candado
   y la condición para conseguirlos (todavía no se pueden desbloquear). Los tonos están en tokens.css. */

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

export type ProfileColor = (typeof PROFILE_COLORS)[number]['id'];

export const PROFILE_COLOR_IDS = PROFILE_COLORS.map(c => c.id) as [ProfileColor, ...ProfileColor[]];

export const colorLabel = (id: ProfileColor) => PROFILE_COLORS.find(c => c.id === id)?.label ?? id;

export type UnlockKind = 'reto' | 'premium';

export interface LockedColor {
  id: string;
  label: string;
  kind: UnlockKind;
  /** Qué hay que hacer para conseguirlo. */
  how: string;
}

export const LOCKED_COLORS: readonly LockedColor[] = [
  { id: 'copper', label: 'Cobre', kind: 'reto', how: 'Invita a 1 amigo' },
  { id: 'silver', label: 'Plata', kind: 'reto', how: 'Invita a 3 amigos' },
  { id: 'gold', label: 'Oro', kind: 'reto', how: 'Invita a 5 amigos' },
  { id: 'platinum', label: 'Platino', kind: 'reto', how: 'Invita a 10 amigos' },
  { id: 'rose-gold', label: 'Oro rosa', kind: 'reto', how: 'Entrena 30 días' },
  { id: 'ocean', label: 'Océano', kind: 'reto', how: 'Entrena 8 semanas seguidas' },
  { id: 'aurora', label: 'Aurora', kind: 'reto', how: 'Completa 100 entrenos' },
  { id: 'emerald', label: 'Esmeralda', kind: 'reto', how: 'Apunta 1.000 series' },
  { id: 'holo', label: 'Holográfico', kind: 'premium', how: 'Exclusivo de Forge Pro' },
  { id: 'obsidian', label: 'Obsidiana', kind: 'premium', how: 'Exclusivo de Forge Pro' },
  { id: 'sunset', label: 'Atardecer', kind: 'premium', how: 'Exclusivo de Forge Pro' },
  { id: 'galaxy', label: 'Galaxia', kind: 'premium', how: 'Exclusivo de Forge Pro' },
];
