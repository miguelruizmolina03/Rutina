/* Paso de los datos de la v2 (kg guardados por posición) al modelo de sesiones.
   Cada kg se convierte en una serie efectiva de una sesión «legacy» fechada el día anterior a la migración,
   para que la primera sugerencia salga con los kilos de siempre. Lo marcado como hecho no se migra: no tiene fecha. */
import { DAYS, defaultVariant } from '../domain/catalog';
import { newId } from '../domain/id';
import { localDate } from '../domain/sessions';
import type { AppData, Session, SetLog } from '../domain/types';
import { emptyAppData, LIMITS, parseKg } from './schema';

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export function migrateV2(raw: unknown, now: Date): AppData | null {
  if (!isObject(raw)) return null;
  const data = emptyAppData();

  const names = Array.isArray(raw.names) ? raw.names : [];
  data.profiles.forEach((p, i) => {
    const name = typeof names[i] === 'string' ? names[i].trim().slice(0, LIMITS.nameMax) : '';
    if (name) p.name = name;
  });
  if (raw.active === 1) data.activeProfileId = data.profiles[1]!.id;
  if (raw.theme === 'light' || raw.theme === 'dark') data.theme = raw.theme;

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const date = localDate(yesterday);
  const stamp = yesterday.toISOString();

  const people = Array.isArray(raw.people) ? raw.people : [];
  data.profiles.forEach((profile, i) => {
    const person = people[i];
    const kgByKey = isObject(person) && isObject(person.kg) ? person.kg : {};
    for (const day of DAYS) {
      let session: Session | null = null;
      day.exercises.forEach((ex, j) => {
        const value = kgByKey[`${day.id}${j}`];
        const kg = typeof value === 'string' ? parseKg(value) : null;
        if (kg === null) return;
        if (!session) {
          session = { id: newId(), profileId: profile.id, dayId: day.id, date, startedAt: stamp, finishedAt: stamp, source: 'legacy' };
          data.sessions.push(session);
        }
        const set: SetLog = {
          id: newId(), sessionId: session.id, exerciseId: ex.id, variantId: defaultVariant(ex).id,
          order: 0, type: 'working', kg, reps: null, createdAt: stamp, updatedAt: stamp,
        };
        data.sets.push(set);
      });
    }
  });
  return data;
}
