import type { SyncEngine, SyncStatus } from '../../data/sync/engine';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Primera unión con un espacio cuando el móvil tiene entrenos que la nube no tiene. */
export function Choice({ engine, status }: { engine: SyncEngine; status: SyncStatus }) {
  const c = status.choice!;
  return (
    <section className="import-preview" aria-label="Juntar datos">
      <p>
        <strong>Este móvil tiene {plural(c.local.sessions, 'sesión', 'sesiones')} y {plural(c.local.sets, 'serie', 'series')} que no están en la nube.</strong>{' '}
        La nube ya tiene {plural(c.cloud.sessions, 'sesión', 'sesiones')}{c.cloud.profiles.length ? ` de ${c.cloud.profiles.join(' y ')}` : ''}.
      </p>
      <p className="set-note">
        Cada cuenta es una persona. Al juntar, los entrenos de {c.local.name || 'la persona elegida'} de este móvil pasan a tu cuenta;
        los de otras personas de este móvil no se suben (cada uno sube los suyos desde su cuenta).
      </p>
      <div className="set-actions-row">
        <button type="button" className="btn btn-primary" disabled={status.busy} onClick={() => void engine.resolveChoice(true)}>Juntar con la nube</button>
        <button type="button" className="btn btn-ghost" disabled={status.busy} onClick={() => void engine.resolveChoice(false)}>Usar solo lo de la nube</button>
      </div>
      <p className="set-note">En los dos casos, lo que había en este móvil se guarda aparte por si hiciera falta recuperarlo.</p>
    </section>
  );
}
