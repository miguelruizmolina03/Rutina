/* Filas de Supabase (profiles, sessions, set_logs) y su conversión desde y hacia AppData.
   Lo que llega del servidor se valida con zod como todo lo que entra de fuera. */
import { z } from 'zod';
import { FRAME_IDS } from '../../domain/frames';
import { REACTION_IDS } from '../../domain/reactions';
import type { AppData, Profile, Reaction, Session, SetLog } from '../../domain/types';
import { PROFILE_COLOR_IDS } from '../../domain/colors';
import { LIMITS, photoSchema } from '../schema';

export const TABLES = ['profiles', 'sessions', 'set_logs', 'reactions'] as const;
export type Table = (typeof TABLES)[number];

export interface ProfileRow {
  id: string; name: string; color: Profile['color']; photo: string | null; frame: Profile['frame'] | null; position: number; deleted_at: string | null;
}
export interface SessionRow {
  id: string; profile_id: string; day_id: string; date: string; started_at: string; finished_at: string | null;
  source: Session['source']; deleted_at: string | null;
}
export interface SetRow {
  id: string; session_id: string; exercise_id: string; variant_id: string; ord: number; type: SetLog['type'];
  kg: number | null; reps: number | null; created_at: string; updated_at: string; deleted_at: string | null;
}
export interface ReactionRow { id: string; session_id: string; profile_id: string; kind: Reaction['kind']; created_at: string; deleted_at: string | null }
export interface RowOf { profiles: ProfileRow; sessions: SessionRow; set_logs: SetRow; reactions: ReactionRow }
export type AnyRow = ProfileRow | SessionRow | SetRow | ReactionRow;

/** Un cambio pendiente de subir. deleted_at en la fila marca el borrado. */
export type Change =
  | { table: 'profiles'; row: ProfileRow }
  | { table: 'sessions'; row: SessionRow }
  | { table: 'set_logs'; row: SetRow }
  | { table: 'reactions'; row: ReactionRow };

export const changeKey = (c: { table: Table; row: { id: string } }) => `${c.table}:${c.row.id}`;

/* ---- Desde AppData ---- */

export const profileRow = (p: Profile, position: number): ProfileRow =>
  ({ id: p.id, name: p.name, color: p.color, photo: p.photo ?? null, frame: p.frame ?? null, position, deleted_at: null });

export const sessionRow = (s: Session): SessionRow => ({
  id: s.id, profile_id: s.profileId, day_id: s.dayId, date: s.date, started_at: s.startedAt,
  finished_at: s.finishedAt, source: s.source, deleted_at: null,
});

export const setRow = (x: SetLog): SetRow => ({
  id: x.id, session_id: x.sessionId, exercise_id: x.exerciseId, variant_id: x.variantId, ord: x.order,
  type: x.type, kg: x.kg, reps: x.reps, created_at: x.createdAt, updated_at: x.updatedAt, deleted_at: null,
});

export const reactionRow = (r: Reaction): ReactionRow =>
  ({ id: r.id, session_id: r.sessionId, profile_id: r.profileId, kind: r.kind, created_at: r.createdAt, deleted_at: null });

/* ---- Hacia AppData ---- */

export function toProfile(r: ProfileRow): Profile {
  const p: Profile = { id: r.id, name: r.name, color: r.color };
  if (r.photo) p.photo = r.photo;
  if (r.frame) p.frame = r.frame;
  return p;
}

export const toReaction = (r: ReactionRow): Reaction =>
  ({ id: r.id, sessionId: r.session_id, profileId: r.profile_id, kind: r.kind, createdAt: r.created_at });

export const toSession = (r: SessionRow): Session => ({
  id: r.id, profileId: r.profile_id, dayId: r.day_id, date: r.date, startedAt: r.started_at,
  finishedAt: r.finished_at, source: r.source,
});

export const toSet = (r: SetRow): SetLog => ({
  id: r.id, sessionId: r.session_id, exerciseId: r.exercise_id, variantId: r.variant_id, order: r.ord,
  type: r.type, kg: r.kg, reps: r.reps, createdAt: r.created_at, updatedAt: r.updated_at,
});

/* ---- Validación de lo que llega del servidor ---- */

const id = z.string().min(1).max(64);
/* Postgres devuelve «2026-12-02T10:00:00.123+00:00»; la app guarda «…Z». Se normaliza para que ida y vuelta
   den el mismo texto y no aparezcan cambios fantasma. */
const stamp = z.string().refine(s => !Number.isNaN(Date.parse(s)), 'fecha no válida').transform(s => new Date(s).toISOString());
/* numeric puede llegar como número o como texto. */
const kg = z.union([z.number(), z.string()]).transform(Number)
  .pipe(z.number().min(0).max(LIMITS.kgMax).refine(n => Number.isInteger(n / LIMITS.kgStep)));
const reps = z.number().int().min(0).max(LIMITS.repsMax);
const deleted = stamp.nullable().optional().transform(v => v ?? null);

export const remoteSchemas = {
  profiles: z.object({
    id, name: z.string().min(1).max(LIMITS.nameMax), color: z.enum(PROFILE_COLOR_IDS).catch('lime'),
    photo: photoSchema.nullable().optional().catch(null).transform(v => v ?? null),
    frame: z.enum(FRAME_IDS).nullable().optional().catch(null).transform(v => v ?? null),
    position: z.number().int().min(0).max(9), deleted_at: deleted, server_updated_at: stamp,
  }),
  sessions: z.object({
    id, profile_id: id, day_id: id, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), started_at: stamp,
    finished_at: stamp.nullable(), source: z.enum(['app', 'legacy']), deleted_at: deleted, server_updated_at: stamp,
  }),
  set_logs: z.object({
    id, session_id: id, exercise_id: id, variant_id: id, ord: z.number().int().min(0).max(999),
    type: z.enum(['warmup', 'working']), kg: kg.nullable(), reps: reps.nullable(),
    created_at: stamp, updated_at: stamp, deleted_at: deleted, server_updated_at: stamp,
  }),
  reactions: z.object({
    id: z.string().min(1).max(160), session_id: id, profile_id: id, kind: z.enum(REACTION_IDS),
    created_at: stamp, deleted_at: deleted, server_updated_at: stamp,
  }),
} as const;

export type Remote<T extends Table> = RowOf[T] & { server_updated_at: string };
export interface RemoteBatch {
  profiles: Remote<'profiles'>[]; sessions: Remote<'sessions'>[]; set_logs: Remote<'set_logs'>[]; reactions: Remote<'reactions'>[];
}

export const emptyBatch = (): RemoteBatch => ({ profiles: [], sessions: [], set_logs: [], reactions: [] });

/** Valida filas del servidor. Las que no valen se descartan (y se cuentan) en vez de romper la sincronización. */
export function parseRemoteRows<T extends Table>(table: T, raw: unknown[]): { rows: Remote<T>[]; rejected: number } {
  const rows: Remote<T>[] = [];
  let rejected = 0;
  for (const r of raw) {
    const parsed = remoteSchemas[table].safeParse(r);
    if (parsed.success) rows.push(parsed.data as unknown as Remote<T>);
    else rejected++;
  }
  return { rows, rejected };
}

/** Todas las filas de AppData, tabla a tabla. */
export function rowsOf(data: AppData): { [T in Table]: Map<string, RowOf[T]> } {
  return {
    profiles: new Map(data.profiles.map((p, i) => [p.id, profileRow(p, i)])),
    sessions: new Map(data.sessions.map(s => [s.id, sessionRow(s)])),
    set_logs: new Map(data.sets.map(x => [x.id, setRow(x)])),
    reactions: new Map(data.reactions.map(r => [r.id, reactionRow(r)])),
  };
}
