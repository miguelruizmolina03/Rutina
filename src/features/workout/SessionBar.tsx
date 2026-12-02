import type { Session } from '../../domain/types';
import { useStore } from '../../state/useApp';
import { Icon } from '../../ui/Icon';

interface Props {
  session: Session | undefined;
  hasSets: boolean;
}

export function SessionBar({ session, hasSets }: Props) {
  const store = useStore();
  if (!session || !hasSets || session.finishedAt) return null;
  return (
    <div className="session-bar">
      <button type="button" className="btn btn-primary btn-block" onClick={() => store.finishSession(session.id)}>
        <Icon name="check-circle" />Terminar entreno
      </button>
    </div>
  );
}
