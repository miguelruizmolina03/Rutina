/* Qué hay que subir: diferencia fila a fila entre dos estados de la app.
   El store es inmutable, así que lo que no cambia conserva la misma referencia y se salta sin comparar. */
import type { AppData } from '../../domain/types';
import { profileRow, reactionRow, sessionRow, setRow, type Change, type Table } from './rows';

interface WithId { id: string }

function diffList<T extends WithId, R extends { id: string; deleted_at: string | null }>(
  prev: T[], next: T[], toRow: (x: T, i: number) => R, push: (row: R) => void, deletedAt: string, positional = false,
) {
  const before = new Map(prev.map((x, i) => [x.id, { x, i }]));
  next.forEach((x, i) => {
    const old = before.get(x.id);
    before.delete(x.id);
    if (old && old.x === x && (!positional || old.i === i)) return;
    const row = toRow(x, i);
    if (old && JSON.stringify(toRow(old.x, old.i)) === JSON.stringify(row)) return; // toRow fija el orden de las claves
    push(row);
  });
  for (const { x, i } of before.values()) push({ ...toRow(x, i), deleted_at: deletedAt });
}

export function diffData(prev: AppData, next: AppData, deletedAt: string): Change[] {
  if (prev === next) return [];
  const out: Change[] = [];
  const add = <T extends Table>(table: T) => (row: Extract<Change, { table: T }>['row']) => out.push({ table, row } as Change);
  if (prev.profiles !== next.profiles) diffList(prev.profiles, next.profiles, profileRow, add('profiles'), deletedAt, true);
  if (prev.sessions !== next.sessions) diffList(prev.sessions, next.sessions, sessionRow, add('sessions'), deletedAt);
  if (prev.sets !== next.sets) diffList(prev.sets, next.sets, setRow, add('set_logs'), deletedAt);
  if (prev.reactions !== next.reactions) diffList(prev.reactions ?? [], next.reactions ?? [], reactionRow, add('reactions'), deletedAt);
  return out;
}
