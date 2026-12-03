/* Cada cuenta es una persona del espacio (profiles.id = id de la cuenta) y solo puede cambiar lo suyo:
   su persona, sus sesiones y las series de sus sesiones. Supabase lo impone con RLS; aquí se filtra antes
   de subir para no mandar nada que el servidor vaya a rechazar (y bloquee la cola). */
import { PROFILE_COLORS, type ProfileColor } from '../../domain/colors';
import type { AppData, Profile } from '../../domain/types';
import type { Change } from './rows';

/** Quién es dueño de cada sesión, mirando los datos que se pasen y las propias sesiones pendientes. */
export function sessionOwners(datas: AppData[], changes: Iterable<Change>): Map<string, string> {
  const owners = new Map<string, string>();
  for (const d of datas) for (const s of d.sessions) owners.set(s.id, s.profileId);
  for (const c of changes) if (c.table === 'sessions') owners.set(c.row.id, c.row.profile_id);
  return owners;
}

export function isMine(c: Change, me: string, owners: ReadonlyMap<string, string>): boolean {
  switch (c.table) {
    case 'profiles': return c.row.id === me;
    case 'sessions': return c.row.profile_id === me;
    case 'set_logs': return owners.get(c.row.session_id) === me;
    case 'reactions': return c.row.profile_id === me;
  }
}

/** Nombre inicial a partir del email: «miguel.ruiz@…» → «Miguel». Igual que ensure_profile en schema.sql. */
export function nameFromEmail(email: string | null): string {
  const raw = (email ?? '').split('@')[0]!.replace(/[._+-].*$/, '');
  if (!raw) return 'Persona';
  return (raw[0]!.toUpperCase() + raw.slice(1).toLowerCase()).slice(0, 24);
}

/** La persona de esta cuenta, por si la nube aún no la tiene (sin red o con el SQL de antes). */
export function ownProfile(me: string, email: string | null, others: Profile[]): Profile {
  const used = new Set(others.map(p => p.color));
  const order: ProfileColor[] = ['lime', 'sky', 'coral', 'violet', 'orange', 'mint', 'pink', 'blue', 'yellow', 'teal', 'sand', 'stone'];
  const color = order.find(c => !used.has(c)) ?? PROFILE_COLORS[0].id;
  return { id: me, name: nameFromEmail(email), color };
}
