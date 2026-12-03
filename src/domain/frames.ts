/* Marcos alrededor de la foto de perfil. Ninguno es libre: los de entreno se desbloquean con logros;
   los de amigos y Forge Pro todavía no se pueden conseguir. Los dibuja src/ui/Frame.tsx. */
import type { Metric, Unlock } from './achievements';

export type FrameTier = 'facil' | 'media' | 'dificil' | 'premium';

export interface FrameDef {
  id: FrameId;
  label: string;
  tier: FrameTier;
  unlock: Unlock;
}

export const FRAME_IDS = ['ring', 'dotted', 'double', 'hex', 'gear', 'neon', 'shield', 'pixel', 'laurel', 'flames', 'crown', 'aurora', 'diamond', 'galaxy', 'holo'] as const;
export type FrameId = (typeof FRAME_IDS)[number];

export const FRAME_TIERS: ReadonlyArray<{ id: FrameTier; label: string }> = [
  { id: 'facil', label: 'Fáciles' },
  { id: 'media', label: 'Medios' },
  { id: 'dificil', label: 'Difíciles' },
  { id: 'premium', label: 'Forge Pro' },
];

const m = (metric: Metric, n: number): Unlock => ({ kind: 'metric', metric, n });

export const FRAMES: readonly FrameDef[] = [
  { id: 'ring', label: 'Aro', tier: 'facil', unlock: m('sessions', 1) },
  { id: 'dotted', label: 'Punteado', tier: 'facil', unlock: m('sets', 10) },
  { id: 'double', label: 'Doble aro', tier: 'facil', unlock: m('days', 3) },
  { id: 'hex', label: 'Hexágono', tier: 'facil', unlock: m('photo', 1) },

  { id: 'gear', label: 'Engranaje', tier: 'media', unlock: m('weekStreak', 4) },
  { id: 'neon', label: 'Neón', tier: 'media', unlock: { kind: 'invite', n: 1 } },
  { id: 'shield', label: 'Escudo', tier: 'media', unlock: m('sessions', 25) },
  { id: 'pixel', label: 'Píxel', tier: 'media', unlock: m('sets', 500) },

  { id: 'laurel', label: 'Laurel', tier: 'dificil', unlock: m('sessions', 100) },
  { id: 'flames', label: 'Llamas', tier: 'dificil', unlock: m('weekStreak', 12) },
  { id: 'crown', label: 'Corona', tier: 'dificil', unlock: { kind: 'invite', n: 10 } },

  { id: 'aurora', label: 'Aurora', tier: 'premium', unlock: { kind: 'premium' } },
  { id: 'diamond', label: 'Diamante', tier: 'premium', unlock: { kind: 'premium' } },
  { id: 'galaxy', label: 'Galaxia', tier: 'premium', unlock: { kind: 'premium' } },
  { id: 'holo', label: 'Holográfico', tier: 'premium', unlock: { kind: 'premium' } },
];
