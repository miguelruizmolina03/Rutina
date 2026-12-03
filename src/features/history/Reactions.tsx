/* Reacciones a los entrenos (solo con la nube: son entre cuentas del espacio).
   En los entrenos de los demás se ponen y se quitan; en los propios se ve quién ha reaccionado. */
import { REACTIONS } from '../../domain/reactions';
import type { Reaction, Session } from '../../domain/types';
import { useData, useStore } from '../../state/useApp';
import { useMe, useSyncEngine } from '../../state/useSync';
import { PersonName } from '../../ui/Avatar';

export const reactionsOf = (reactions: Reaction[], sessionId: string) => reactions.filter(r => r.sessionId === sessionId);

const emojiOf = (kind: Reaction['kind']) => REACTIONS.find(r => r.id === kind)?.emoji ?? '';

export function Reactions({ session }: { session: Session }) {
  const data = useData();
  const store = useStore();
  const engine = useSyncEngine();
  const me = useMe();
  if (!engine || !me) return null;
  const list = reactionsOf(data.reactions, session.id);
  const mine = session.profileId === me;
  const people = new Map(data.profiles.map(p => [p.id, p]));

  if (mine) {
    return (
      <section className="reactions card" aria-labelledby="reacciones">
        <h2 id="reacciones" className="reactions-title">Reacciones</h2>
        {list.length === 0
          ? <p className="set-note">Aún nadie ha reaccionado a este entreno.</p>
          : (
            <ul className="reactions-who">
              {list.map(r => {
                const p = people.get(r.profileId);
                return (
                  <li key={r.id}>
                    <span className="reaction-emoji" aria-hidden="true">{emojiOf(r.kind)}</span>
                    {p ? <PersonName profile={p} /> : 'Alguien'}
                    <span className="sr-only">: {REACTIONS.find(x => x.id === r.kind)?.label}</span>
                  </li>
                );
              })}
            </ul>
          )}
      </section>
    );
  }

  return (
    <section className="reactions card" aria-labelledby="reacciones">
      <h2 id="reacciones" className="reactions-title">Reacciona</h2>
      <div className="reaction-bar">
        {REACTIONS.map(k => {
          const count = list.filter(r => r.kind === k.id).length;
          const pressed = list.some(r => r.kind === k.id && r.profileId === me);
          return (
            <button
              key={k.id}
              type="button"
              className="reaction-btn"
              aria-pressed={pressed}
              aria-label={`${k.label}${count ? `, ${count}` : ''}`}
              onClick={() => store.toggleReaction(session.id, me, k.id)}
            >
              <span className="reaction-emoji" aria-hidden="true">{k.emoji}</span>
              {count > 0 && <span className="reaction-count mono" aria-hidden="true">{count}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** Resumen pequeño para la lista del historial: 🔥2 💪1. */
export function ReactionChips({ sessionId }: { sessionId: string }) {
  const data = useData();
  const engine = useSyncEngine();
  if (!engine) return null;
  const list = reactionsOf(data.reactions, sessionId);
  if (list.length === 0) return null;
  const counts = REACTIONS.map(k => ({ ...k, n: list.filter(r => r.kind === k.id).length })).filter(k => k.n > 0);
  return (
    <span className="reaction-chips" aria-label={`Reacciones: ${counts.map(k => `${k.n} ${k.label}`).join(', ')}`}>
      {counts.map(k => <span key={k.id} aria-hidden="true">{k.emoji}{k.n > 1 && <small>{k.n}</small>}</span>)}
    </span>
  );
}
