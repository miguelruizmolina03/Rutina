/* Formatos en español: coma decimal, separador de miles y fechas cortas. */
import type { SetLog, Target } from '../domain/types';

const num = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const thousands = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: true });

export const fmtKg = (n: number): string => num.format(n);
/** Intl no agrupa los números de 4 cifras en es-ES; para volúmenes queremos «4.320». */
export const fmtVolume = (n: number): string =>
  n >= 1000 && n < 10000 ? `${Math.floor(n / 1000)}.${String(Math.round(n % 1000)).padStart(3, '0')}` : thousands.format(Math.round(n));

export function fmtSet(s: Pick<SetLog, 'kg' | 'reps'>): string {
  if (s.kg !== null && s.reps !== null) return `${fmtKg(s.kg)} × ${s.reps}`;
  if (s.kg !== null) return `${fmtKg(s.kg)} kg`;
  if (s.reps !== null) return `${s.reps} reps`;
  return 'sin datos';
}

export const fmtTarget = (t: Target): string =>
  `${t.sets} × ${t.repsMin === t.repsMax ? t.repsMin : `${t.repsMin}-${t.repsMax}`}`;

export const fmtRest = (sec: number): string =>
  sec % 60 === 0 ? `${sec / 60} min` : sec < 120 ? `${sec} s` : `${Math.floor(sec / 60)} min ${sec % 60} s`;

const parseLocal = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
};

export const fmtDateShort = (date: string): string =>
  parseLocal(date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');

export const fmtDateDay = (date: string): string =>
  parseLocal(date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

export const fmtDateLong = (date: string): string =>
  parseLocal(date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

export function fmtDuration(fromIso: string, toIso: string, compact = false): string {
  const min = Math.max(0, Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60000));
  if (min < 60) return `${min} min`;
  const hm = `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`;
  return compact ? hm : `${hm} min`;
}
