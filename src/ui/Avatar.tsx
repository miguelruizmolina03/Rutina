import { personClass } from '../domain/colors';
import type { Profile } from '../domain/types';

export const initial = (name: string) => (name.trim()[0] ?? '?').toUpperCase();

/** Foto de la persona o, si no tiene, su inicial sobre su color. Decorativo: el nombre va al lado. */
export function Avatar({ profile, className = '' }: { profile: Pick<Profile, 'name' | 'color' | 'photo'>; className?: string }) {
  return (
    <span className={`avatar ${personClass(profile.color)}${profile.photo ? ' has-photo' : ''} ${className}`.trim()} aria-hidden="true">
      {profile.photo ? <img src={profile.photo} alt="" draggable={false} /> : initial(profile.name)}
    </span>
  );
}

/** Nombre pintado del color de la persona. */
export function PersonName({ profile }: { profile: Pick<Profile, 'name' | 'color'> }) {
  return <span className={`person-name ${personClass(profile.color)}`}>{profile.name}</span>;
}
