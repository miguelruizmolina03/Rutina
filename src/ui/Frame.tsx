/* Marcos de perfil: la foto (o inicial) en el centro y el marco alrededor, en CSS o SVG.
   Todo es dibujo fijo del código; no recibe datos del usuario salvo el avatar. */
import type { ReactNode } from 'react';
import { personClass } from '../domain/colors';
import type { Profile } from '../domain/types';
import { Avatar } from './Avatar';
import './Frame.css';

const round = (n: number) => Math.round(n * 100) / 100;
const polar = (r: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [round(50 + r * Math.sin(a)), round(50 - r * Math.cos(a))];
};

/** Rueda dentada de 12 dientes. */
const GEAR = (() => {
  const teeth = 12;
  const step = 360 / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    pts.push(polar(42, a).join(','), polar(48.5, a + step * 0.18).join(','), polar(48.5, a + step * 0.5).join(','), polar(42, a + step * 0.68).join(','));
  }
  return `M${pts.join(' L')}Z`;
})();

/** Hojas de laurel en dos ramas que suben desde abajo. */
const LAUREL = [-1, 1].flatMap(side =>
  Array.from({ length: 7 }, (_, k) => {
    const t = 28 + k * 19; // grados desde abajo
    const r = k % 2 ? 46 : 42;
    const a = (t * Math.PI) / 180;
    const x = round(50 + side * r * Math.sin(a));
    const y = round(50 + r * Math.cos(a));
    const tangent = (Math.atan2(-Math.sin(a), side * Math.cos(a)) * 180) / Math.PI;
    return { x, y, rot: round(tangent - 90 + side * 28), key: `${side}-${k}` };
  }));

const FLAMES = Array.from({ length: 12 }, (_, i) => ({ deg: i * 30, delay: `${(i % 4) * -0.18}s`, big: i % 2 === 0 }));

const PLANETS = [
  { deg: 20, r: 3.4, fill: '#FFD56B' },
  { deg: 150, r: 2.4, fill: '#8AD8FF' },
  { deg: 255, r: 2.8, fill: '#FF7AD9' },
];

function Art({ id }: { id: string }) {
  switch (id) {
    case 'gear':
      return (
        <svg className="frame-svg frame-spin-slow" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="fr-steel" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#E9EEF2" /><stop offset=".45" stopColor="#8D9AA6" /><stop offset="1" stopColor="#4B535C" />
            </linearGradient>
          </defs>
          <path d={GEAR} fill="url(#fr-steel)" stroke="rgba(0,0,0,.25)" strokeWidth=".8" />
          <circle cx="50" cy="50" r="37" fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="1" />
        </svg>
      );
    case 'shield':
      return (
        <svg className="frame-svg" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="fr-shield" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#6E9BFF" /><stop offset="1" stopColor="#1E2F6B" />
            </linearGradient>
          </defs>
          <path d="M50 2 L91 15 V47 C91 73 72 89 50 98 C28 89 9 73 9 47 V15 Z" fill="url(#fr-shield)" />
          <path d="M50 8 L85 19 V47 C85 69 69 83 50 91 C31 83 15 69 15 47 V19 Z" fill="none" stroke="#F4C95D" strokeWidth="2" />
        </svg>
      );
    case 'laurel':
      return (
        <svg className="frame-svg" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="fr-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#8A5D0C" /><stop offset=".45" stopColor="#FFF1B8" /><stop offset=".6" stopColor="#E2B13C" /><stop offset="1" stopColor="#7A5410" />
            </linearGradient>
          </defs>
          {LAUREL.map(l => <ellipse key={l.key} cx={l.x} cy={l.y} rx="3.6" ry="8" transform={`rotate(${l.rot} ${l.x} ${l.y})`} fill="url(#fr-gold)" />)}
          <path d="M42 93 L50 88 L58 93 L55 98 L50 95 L45 98 Z" fill="#B23A28" />
        </svg>
      );
    case 'flames':
      return (
        <svg className="frame-svg" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="fr-fire" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFE38A" /><stop offset=".5" stopColor="#FF8A3D" /><stop offset="1" stopColor="#E8364C" />
            </linearGradient>
          </defs>
          {FLAMES.map(f => (
            <g key={f.deg} transform={`rotate(${f.deg} 50 50) translate(50 ${f.big ? 12 : 13})`}>
              <path className="frame-flame" style={{ animationDelay: f.delay }} d={f.big ? 'M0 -10 C5 -3 7 2 0 8 C-7 2 -5 -3 0 -10Z' : 'M0 -7 C4 -2 5 2 0 7 C-5 2 -4 -2 0 -7Z'} fill="url(#fr-fire)" />
            </g>
          ))}
        </svg>
      );
    case 'crown':
      return (
        <svg className="frame-svg frame-crown" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="fr-crown" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFF1B8" /><stop offset=".5" stopColor="#E2B13C" /><stop offset="1" stopColor="#8A5D0C" />
            </linearGradient>
          </defs>
          <path d="M31 19 L34 3 L42 11 L50 0 L58 11 L66 3 L69 19 Z" fill="url(#fr-crown)" stroke="#7A5410" strokeWidth=".8" strokeLinejoin="round" />
          <circle cx="50" cy="13" r="2.2" fill="#E8364C" /><circle cx="40" cy="15" r="1.5" fill="#6E9BFF" /><circle cx="60" cy="15" r="1.5" fill="#6E9BFF" />
        </svg>
      );
    case 'galaxy':
      return (
        <svg className="frame-svg frame-spin" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth=".6" strokeDasharray="1 3" />
          {PLANETS.map(p => { const [x, y] = polar(44, p.deg); return <circle key={p.deg} cx={x} cy={y} r={p.r} fill={p.fill} />; })}
        </svg>
      );
    case 'holo':
      return (
        <svg className="frame-svg frame-twinkle" viewBox="0 0 100 100" aria-hidden="true">
          {[[86, 14, 5], [14, 80, 4], [90, 70, 3]].map(([x, y, s]) => (
            <path key={`${x}`} d={`M${x} ${y! - s!} Q${x} ${y} ${x! + s!} ${y} Q${x} ${y} ${x} ${y! + s!} Q${x} ${y} ${x! - s!} ${y} Q${x} ${y} ${x} ${y! - s!}Z`} fill="#fff" />
          ))}
        </svg>
      );
    default:
      return null;
  }
}

/** La foto de la persona con un marco alrededor. `id` vacío: sin marco. */
export function Frame({ id, profile, children }: { id: string; profile: Pick<Profile, 'name' | 'color' | 'photo'>; children?: ReactNode }) {
  return (
    <span className={`frame frame-${id || 'none'} ${personClass(profile.color)}`} aria-hidden="true">
      <Avatar profile={profile} className="frame-avatar" />
      <Art id={id} />
      {children}
    </span>
  );
}
