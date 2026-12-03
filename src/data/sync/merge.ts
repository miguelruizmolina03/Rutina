/* Cómo entra en la app lo que baja de la nube. Gana la última escritura, salvo lo que este móvil
   tiene pendiente de subir: eso se respeta porque al subirse pasará a ser lo último. */
import type { AppData, Profile, Reaction, Session, SetLog } from '../../domain/types';
import { ownProfile } from './own';
import {
  sessionRow, setRow, toProfile, toReaction, toSession, toSet, type RemoteBatch, type Table,
} from './rows';

interface Live { profiles: Profile[]; sessions: Session[]; sets: SetLog[]; reactions: Reaction[] }

/** Igualdad de registros planos, sin depender del orden de las claves. */
const flat = (o: object) => JSON.stringify(o, Object.keys(o).sort());
const same = (a: object, b: object) => flat(a) === flat(b);

function mergeList<T extends { id: string }, R extends { id: string; deleted_at: string | null }>(
  list: T[], rows: R[], table: Table, convert: (r: R) => T, pending: ReadonlySet<string>,
): T[] {
  if (rows.length === 0) return list;
  const byId = new Map(list.map(x => [x.id, x]));
  const order = list.map(x => x.id);
  let changed = false;
  for (const r of rows) {
    if (pending.has(`${table}:${r.id}`)) continue;
    const current = byId.get(r.id);
    if (r.deleted_at) {
      if (current) { byId.delete(r.id); changed = true; }
      continue;
    }
    const incoming = convert(r);
    if (current && same(current, incoming)) continue;
    if (!current) order.push(r.id);
    byId.set(r.id, incoming);
    changed = true;
  }
  return changed ? order.filter(id => byId.has(id)).map(id => byId.get(id)!) : list;
}

/** Quita sesiones de personas que ya no existen y series de sesiones que ya no existen. */
function dropOrphans(data: AppData): AppData {
  const profileIds = new Set(data.profiles.map(p => p.id));
  const sessions = data.sessions.every(s => profileIds.has(s.profileId)) ? data.sessions : data.sessions.filter(s => profileIds.has(s.profileId));
  const sessionIds = new Set(sessions.map(s => s.id));
  const sets = data.sets.every(x => sessionIds.has(x.sessionId)) ? data.sets : data.sets.filter(x => sessionIds.has(x.sessionId));
  const okReaction = (r: Reaction) => sessionIds.has(r.sessionId) && profileIds.has(r.profileId);
  const reactions = data.reactions.every(okReaction) ? data.reactions : data.reactions.filter(okReaction);
  const activeProfileId = profileIds.has(data.activeProfileId) ? data.activeProfileId : data.profiles[0]!.id;
  if (sessions === data.sessions && sets === data.sets && reactions === data.reactions && activeProfileId === data.activeProfileId) return data;
  return { ...data, sessions, sets, reactions, activeProfileId };
}

/** Aplica filas del servidor. Devuelve el mismo objeto si no cambia nada. */
export function applyRemote(data: AppData, batch: RemoteBatch, pending: ReadonlySet<string>): AppData {
  let profiles = mergeList(data.profiles, batch.profiles, 'profiles', toProfile, pending);
  if (profiles.length === 0) profiles = data.profiles;
  if (batch.profiles.length) {
    const position = new Map(data.profiles.map((p, i) => [p.id, i]));
    for (const r of batch.profiles) if (!r.deleted_at && !pending.has(`profiles:${r.id}`)) position.set(r.id, r.position);
    const sorted = [...profiles].sort((a, b) => (position.get(a.id) ?? 99) - (position.get(b.id) ?? 99));
    if (sorted.some((p, i) => p !== profiles[i])) profiles = sorted;
  }
  const sessions = mergeList(data.sessions, batch.sessions, 'sessions', toSession, pending);
  const sets = mergeList(data.sets, batch.set_logs, 'set_logs', toSet, pending);
  const reactions = mergeList(data.reactions, batch.reactions, 'reactions', toReaction, pending);
  if (profiles === data.profiles && sessions === data.sessions && sets === data.sets && reactions === data.reactions) return data;
  return dropOrphans({ ...data, profiles, sessions, sets, reactions });
}

/** Lo que hay vivo en la nube, en el formato de la app. */
export function liveData(batch: RemoteBatch): Live {
  const live = <R extends { deleted_at: string | null }>(rows: R[]) => {
    const last = new Map<string, R>();
    for (const r of rows) last.set((r as unknown as { id: string }).id, r);
    return [...last.values()].filter(r => !r.deleted_at);
  };
  return {
    profiles: live(batch.profiles).sort((a, b) => a.position - b.position).map(toProfile),
    sessions: live(batch.sessions).map(toSession),
    sets: live(batch.set_logs).map(toSet),
    reactions: live(batch.reactions).map(toReaction),
  };
}

/** Sesiones de este móvil que pasarían a la cuenta al juntar: las de la persona elegida aquí y las ya suyas. */
const fromHere = (local: AppData, me: string) => new Set([local.activeProfileId, me]);

/** Sesiones y series de este móvil (de quien se une) que la nube no tiene (o tiene distintas). */
export function localOnly(local: AppData, cloud: Live, me: string): { sessions: number; sets: number } {
  const who = fromHere(local, me);
  const sessions = local.sessions.filter(s => who.has(s.profileId));
  const ids = new Set(sessions.map(s => s.id));
  const cloudSessions = new Map(cloud.sessions.map(s => [s.id, sessionRow(s)]));
  const cloudSets = new Map(cloud.sets.map(x => [x.id, setRow(x)]));
  return {
    sessions: sessions.filter(s => { const c = cloudSessions.get(s.id); return !c || !same(c, sessionRow({ ...s, profileId: me })); }).length,
    sets: local.sets.filter(x => ids.has(x.sessionId)).filter(x => { const c = cloudSets.get(x.id); return !c || !same(c, setRow(x)); }).length,
  };
}

/**
 * Junta lo de este móvil con lo de la nube al unirse a un espacio. Las personas son las cuentas del espacio
 * (las de la nube, más la propia si aún no está). Con keepLocal, los entrenos de la persona que estaba elegida
 * en este móvil pasan a ser de esta cuenta; los de otras personas de este móvil se quedan fuera (son de otra
 * cuenta). Con keepLocal = false se queda solo lo de la nube.
 */
export function joinWithCloud(local: AppData, cloud: Live, keepLocal: boolean, me: string, email: string | null): AppData {
  const profiles = cloud.profiles.some(p => p.id === me) ? [...cloud.profiles] : [...cloud.profiles, ownProfile(me, email, cloud.profiles)];
  const base: AppData = { ...local, profiles, activeProfileId: me };
  if (!keepLocal) return dropOrphans({ ...base, sessions: cloud.sessions, sets: cloud.sets, reactions: cloud.reactions });
  const who = fromHere(local, me);
  const cloudOwner = new Map(cloud.sessions.map(s => [s.id, s.profileId]));
  const mine = local.sessions
    .filter(s => who.has(s.profileId) && (cloudOwner.get(s.id) ?? me) === me)
    .map(s => (s.profileId === me ? s : { ...s, profileId: me }));
  const ids = new Set(mine.map(s => s.id));
  return dropOrphans({
    ...base,
    sessions: unionById(cloud.sessions, mine),
    sets: unionById(cloud.sets, local.sets.filter(x => ids.has(x.sessionId))),
    // Las reacciones solo existen en la nube (entre cuentas): no hay nada de este móvil que conservar.
    reactions: cloud.reactions,
  });
}

/** Une dos listas por id; si un id está en las dos, gana el de la segunda. */
function unionById<T extends { id: string }>(base: T[], winners: T[]): T[] {
  const ids = new Set(winners.map(x => x.id));
  return [...base.filter(x => !ids.has(x.id)), ...winners];
}
