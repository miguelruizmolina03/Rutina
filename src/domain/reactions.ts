/* Reacciones a los entrenos de la otra persona. Cada cuenta pone o quita las suyas; una por tipo y sesión. */

export const REACTIONS = [
  { id: 'strong', emoji: '💪', label: 'Fuerza' },
  { id: 'fire', emoji: '🔥', label: 'Fuego' },
  { id: 'clap', emoji: '👏', label: 'Aplausos' },
  { id: 'trophy', emoji: '🏆', label: 'Trofeo' },
  { id: 'wow', emoji: '😮', label: 'Alucinante' },
] as const;

export type ReactionKind = (typeof REACTIONS)[number]['id'];
export const REACTION_IDS = REACTIONS.map(r => r.id) as [ReactionKind, ...ReactionKind[]];

/** Id fijo: poner, quitar y volver a poner la misma reacción es siempre la misma fila. */
export const reactionId = (sessionId: string, profileId: string, kind: ReactionKind) => `${sessionId}~${profileId}~${kind}`;
