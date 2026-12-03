/* Validación de todo lo que entra a la app desde fuera del código: localStorage e importaciones. */
import { z } from 'zod';
import { newId } from '../domain/id';
import { PROFILE_COLOR_IDS } from '../domain/colors';
import { FRAME_IDS } from '../domain/frames';
import { REACTION_IDS } from '../domain/reactions';
import type { AppData } from '../domain/types';

export const LIMITS = { kgMax: 999, kgStep: 0.25, repsMax: 999, nameMax: 24, photoMax: 150_000 } as const;

/** Foto de perfil: solo imágenes en base64 de los formatos que genera la app, con tamaño acotado. */
export const photoSchema = z.string().max(LIMITS.photoMax).regex(/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/);

const id = z.string().min(1).max(64);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const isoDateTime = z.iso.datetime();
const kg = z.number().min(0).max(LIMITS.kgMax).refine(n => Number.isInteger(n / LIMITS.kgStep), 'kg en pasos de 0,25');
const reps = z.number().int().min(0).max(LIMITS.repsMax);

const profile = z.object({
  id,
  name: z.string().min(1).max(LIMITS.nameMax),
  // Tolerante: un color o una foto que esta versión no conoce (de una versión más nueva) no invalida
  // todos los datos; se usa lima y se quita la foto.
  color: z.enum(PROFILE_COLOR_IDS).catch('lime'),
  photo: photoSchema.optional().catch(undefined),
  frame: z.enum(FRAME_IDS).optional().catch(undefined),
});

const session = z.object({
  id,
  profileId: id,
  dayId: id,
  date: isoDate,
  startedAt: isoDateTime,
  finishedAt: isoDateTime.nullable(),
  source: z.enum(['app', 'legacy']),
});

const setLog = z.object({
  id,
  sessionId: id,
  exerciseId: id,
  variantId: id,
  order: z.number().int().min(0).max(999),
  type: z.enum(['warmup', 'working']),
  kg: kg.nullable(),
  reps: reps.nullable(),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});

const reaction = z.object({
  id: z.string().min(1).max(160),
  sessionId: id,
  profileId: id,
  kind: z.enum(REACTION_IDS),
  createdAt: isoDateTime,
});

export const appDataSchema = z.object({
  schemaVersion: z.literal(3),
  profiles: z.array(profile).min(1).max(10),
  activeProfileId: id,
  theme: z.enum(['auto', 'light', 'dark']),
  sessions: z.array(session).max(20_000),
  sets: z.array(setLog).max(200_000),
  // Reacciones desconocidas (de una versión más nueva) o de antes de existir: se descartan sin romper nada.
  reactions: z.array(z.unknown()).max(50_000).optional()
    .transform(list => (list ?? []).flatMap(r => { const p = reaction.safeParse(r); return p.success ? [p.data] : []; })),
  restTimer: z.boolean().optional().catch(undefined),
}).superRefine((d, ctx) => {
  const profileIds = new Set(d.profiles.map(p => p.id));
  if (!profileIds.has(d.activeProfileId)) ctx.addIssue({ code: 'custom', path: ['activeProfileId'], message: 'persona activa inexistente' });
  const sessionIds = new Set<string>();
  d.sessions.forEach((s, i) => {
    sessionIds.add(s.id);
    if (!profileIds.has(s.profileId)) ctx.addIssue({ code: 'custom', path: ['sessions', i, 'profileId'], message: 'persona inexistente' });
  });
  d.sets.forEach((x, i) => {
    if (!sessionIds.has(x.sessionId)) ctx.addIssue({ code: 'custom', path: ['sets', i, 'sessionId'], message: 'sesión inexistente' });
  });
});

export type ParseResult = { ok: true; data: AppData } | { ok: false; error: string };

export function parseAppData(raw: unknown): ParseResult {
  const r = appDataSchema.safeParse(raw);
  if (r.success) return { ok: true, data: r.data };
  const first = r.error.issues[0];
  const where = first?.path.length ? ` (${first.path.join('.')})` : '';
  return { ok: false, error: `Los datos no tienen el formato esperado${where}.` };
}

export function emptyAppData(): AppData {
  const a = newId();
  return {
    schemaVersion: 3,
    profiles: [{ id: a, name: 'Persona 1', color: 'lime' }, { id: newId(), name: 'Persona 2', color: 'sky' }],
    activeProfileId: a,
    theme: 'auto',
    sessions: [],
    sets: [],
    reactions: [],
  };
}

/** Convierte lo que escribe el usuario en kg válidos (acepta coma) o null. */
export function parseKg(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  if (!/^\d{1,3}(\.\d+)?$/.test(clean)) return null;
  const n = Math.round(Number(clean) / LIMITS.kgStep) * LIMITS.kgStep;
  return n <= LIMITS.kgMax ? n : null;
}

export function parseReps(text: string): number | null {
  const clean = text.trim();
  if (!/^\d{1,3}$/.test(clean)) return null;
  return Number(clean);
}
