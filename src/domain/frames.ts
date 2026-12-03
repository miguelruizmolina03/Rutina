/* Marcos alrededor de la foto de perfil. De momento todos están bloqueados: se enseñan con lo que hará
   falta para conseguirlos (todavía no se pueden desbloquear ni elegir). Los dibuja src/ui/Frame.tsx. */

export type FrameTier = 'facil' | 'media' | 'dificil' | 'premium';

export interface FrameDef {
  id: string;
  label: string;
  tier: FrameTier;
  /** Qué hay que hacer para conseguirlo. */
  how: string;
}

export const FRAME_TIERS: ReadonlyArray<{ id: FrameTier; label: string }> = [
  { id: 'facil', label: 'Fáciles' },
  { id: 'media', label: 'Medios' },
  { id: 'dificil', label: 'Difíciles' },
  { id: 'premium', label: 'Forge Pro' },
];

export const FRAMES: readonly FrameDef[] = [
  { id: 'ring', label: 'Aro', tier: 'facil', how: 'Completa tu primer entreno' },
  { id: 'dotted', label: 'Punteado', tier: 'facil', how: 'Apunta 10 series' },
  { id: 'double', label: 'Doble aro', tier: 'facil', how: 'Entrena 3 días' },
  { id: 'hex', label: 'Hexágono', tier: 'facil', how: 'Pon tu foto de perfil' },

  { id: 'gear', label: 'Engranaje', tier: 'media', how: 'Entrena 4 semanas seguidas' },
  { id: 'neon', label: 'Neón', tier: 'media', how: 'Invita a 1 amigo' },
  { id: 'shield', label: 'Escudo', tier: 'media', how: 'Completa 25 entrenos' },
  { id: 'pixel', label: 'Píxel', tier: 'media', how: 'Apunta 500 series' },

  { id: 'laurel', label: 'Laurel', tier: 'dificil', how: 'Completa 100 entrenos' },
  { id: 'flames', label: 'Llamas', tier: 'dificil', how: 'Entrena 12 semanas seguidas' },
  { id: 'crown', label: 'Corona', tier: 'dificil', how: 'Invita a 10 amigos' },

  { id: 'aurora', label: 'Aurora', tier: 'premium', how: 'Exclusivo de Forge Pro' },
  { id: 'diamond', label: 'Diamante', tier: 'premium', how: 'Exclusivo de Forge Pro' },
  { id: 'galaxy', label: 'Galaxia', tier: 'premium', how: 'Exclusivo de Forge Pro' },
  { id: 'holo', label: 'Holográfico', tier: 'premium', how: 'Exclusivo de Forge Pro' },
];
