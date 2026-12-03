import { useEffect, useId, useMemo, useState, type ChangeEvent } from 'react';
import { LIMITS } from '../../data/schema';
import { isUnlocked, profileStats, progressOf, unlockText, type Unlock } from '../../domain/achievements';
import { colorLabel, personClass, PROFILE_COLORS, SPECIAL_COLORS } from '../../domain/colors';
import { FRAME_TIERS, FRAMES } from '../../domain/frames';
import { localDate } from '../../domain/sessions';
import type { Profile } from '../../domain/types';
import { useData, useStore } from '../../state/useApp';
import { Avatar, PersonName } from '../../ui/Avatar';
import { Frame } from '../../ui/Frame';
import { Icon, type IconName } from '../../ui/Icon';
import { toast } from '../../ui/toast';
import { loadImage, PhotoError, type Loaded } from './photo';
import { PhotoEditor } from './PhotoEditor';

type Stats = ReturnType<typeof profileStats>;

/** Estadísticas de la persona (para saber qué colores y marcos tiene desbloqueados). */
function useStats(profileId: string): Stats {
  const data = useData();
  return useMemo(() => profileStats(data, profileId, localDate(new Date())), [data, profileId]);
}

function unlockIcon(u: Unlock): IconName {
  return u.kind === 'premium' ? 'crown' : u.kind === 'invite' ? 'users-three' : 'barbell';
}

/** Lo que falta para desbloquear: texto, y barra de avance si depende de entrenar. */
function UnlockHint({ unlock, stats }: { unlock: Unlock; stats: Stats }) {
  const p = progressOf(unlock, stats);
  return (
    <span className="gem-how">
      <Icon name={unlockIcon(unlock)} />
      <span>{unlockText(unlock)}{p && <span className="unlock-count"> · {p.value}/{p.target}</span>}</span>
      {p && <span className="unlock-bar" aria-hidden="true"><span style={{ width: `${(p.value / p.target) * 100}%` }} /></span>}
    </span>
  );
}

const hintLabel = (u: Unlock, stats: Stats) => {
  const p = progressOf(u, stats);
  return `${unlockText(u)}${p ? ` (llevas ${p.value} de ${p.target})` : ''}`;
};

const SPECIAL_GROUPS = [
  { title: 'Entrenando', test: (u: Unlock) => u.kind === 'metric' },
  { title: 'Con amigos', test: (u: Unlock) => u.kind === 'invite' },
  { title: 'Forge Pro', test: (u: Unlock) => u.kind === 'premium' },
] as const;

/** Colores especiales: los de entreno se pueden elegir al conseguirlos; amigos y Forge Pro aún no se pueden ganar. */
function SpecialColors({ profile, stats }: { profile: Profile; stats: Stats }) {
  const store = useStore();
  return (
    <section className="gem-wrap" aria-label="Colores especiales">
      <h3 className="palette-title"><Icon name="sparkle" />Especiales</h3>
      <p className="set-note">Metálicos y degradados. Los de entreno se desbloquean solos al conseguir el logro.</p>
      {SPECIAL_GROUPS.map(g => (
        <div key={g.title} className="gem-group">
          <h4 className="palette-sub">{g.title}</h4>
          <ul className="gems">
            {SPECIAL_COLORS.filter(c => g.test(c.unlock)).map(c => {
              if (isUnlocked(c.unlock, stats)) {
                return (
                  <li key={c.id}>
                    <label className={`gem-card gem-opt ${personClass(c.id)}`}>
                      <input type="radio" name={`color-${profile.id}`} checked={profile.color === c.id} onChange={() => store.setProfileColor(profile.id, c.id)} />
                      <span className="gem" aria-hidden="true"><span className="gem-check"><Icon name="check" /></span></span>
                      <span className="gem-text">
                        <strong className="gem-name">{c.label}</strong>
                        <span className="gem-how"><Icon name="check-circle" />Desbloqueado</span>
                      </span>
                    </label>
                  </li>
                );
              }
              return (
                <li key={c.id} className={`gem-card ${personClass(c.id)}`} aria-label={`${c.label}, bloqueado. ${hintLabel(c.unlock, stats)}.`}>
                  <span className="gem" aria-hidden="true"><span className="gem-lock"><Icon name="lock" /></span></span>
                  <span className="gem-text" aria-hidden="true">
                    <strong className="gem-name">{c.label}</strong>
                    <UnlockHint unlock={c.unlock} stats={stats} />
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

/** Marcos alrededor de la foto. Los de entreno se eligen al conseguirlos; el resto se ven con candado. */
function FramePicker({ profile, id }: { profile: Profile; id: string }) {
  const store = useStore();
  const stats = useStats(profile.id);
  const name = `frame-${profile.id}`;
  return (
    <section className="palette" id={id} aria-label="Marcos">
      <h3 className="palette-title"><Icon name="sparkle" />Marcos</h3>
      <p className="set-note">Se ven sobre tu foto. Los de entreno se desbloquean solos al conseguir el logro.</p>
      <label className="frame-card frame-opt frame-none-opt">
        <input type="radio" name={name} checked={!profile.frame} onChange={() => store.setProfileFrame(profile.id, null)} />
        <Frame id="" profile={profile} />
        <span className="gem-text"><strong className="gem-name">Sin marco</strong></span>
      </label>
      {FRAME_TIERS.map(t => (
        <div key={t.id} className="gem-group">
          <h4 className={`palette-sub tier-${t.id}`}>{t.label}</h4>
          <ul className="frames">
            {FRAMES.filter(f => f.tier === t.id).map(f => (isUnlocked(f.unlock, stats) ? (
              <li key={f.id}>
                <label className={`frame-card frame-opt tier-${f.tier}`}>
                  <input type="radio" name={name} checked={profile.frame === f.id} onChange={() => store.setProfileFrame(profile.id, f.id)} />
                  <Frame id={f.id} profile={profile} />
                  <span className="gem-text">
                    <strong className="gem-name">{f.label}</strong>
                    <span className="gem-how"><Icon name="check-circle" />Desbloqueado</span>
                  </span>
                </label>
              </li>
            ) : (
              <li key={f.id} className={`frame-card tier-${f.tier}`} aria-label={`Marco ${f.label}, bloqueado. ${hintLabel(f.unlock, stats)}.`}>
                <Frame id={f.id} profile={profile} />
                <span className="frame-lock" aria-hidden="true"><Icon name="lock" /></span>
                <span className="gem-text" aria-hidden="true">
                  <strong className="gem-name">{f.label}</strong>
                  <UnlockHint unlock={f.unlock} stats={stats} />
                </span>
              </li>
            )))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function ColorPicker({ profile, id }: { profile: Profile; id: string }) {
  const store = useStore();
  const stats = useStats(profile.id);
  return (
    <div className="palette" id={id}>
      <fieldset className="palette-classic">
        <legend className="palette-title">Clásicos</legend>
        <div className="swatches">
          {PROFILE_COLORS.map(c => (
            <label key={c.id} className={`swatch-opt ${personClass(c.id)}`}>
              <input type="radio" name={`color-${profile.id}`} checked={profile.color === c.id} onChange={() => store.setProfileColor(profile.id, c.id)} />
              <span className="swatch-dot" aria-hidden="true"><Icon name="check" /></span>
              <span className="swatch-name">{c.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <SpecialColors profile={profile} stats={stats} />
    </div>
  );
}

/** Foto con su marco (o sin él). */
function PersonPhoto({ profile }: { profile: Profile }) {
  return profile.frame
    ? <Frame id={profile.frame} profile={profile} />
    : <Avatar profile={profile} className="avatar-lg" />;
}

/** Persona de otra cuenta: se ve, pero solo su cuenta la puede cambiar. */
function OtherPerson({ profile }: { profile: Profile }) {
  return (
    <li className={`person-row person-other ${personClass(profile.color)}`}>
      <PersonPhoto profile={profile} />
      <div className="person-other-text">
        <PersonName profile={profile} />
        <span className="set-note"><Icon name="lock" />Solo su cuenta puede cambiar su nombre, color, foto y marco.</span>
      </div>
    </li>
  );
}

export function PersonRow({ profile, index, editable = true, isMe = false }: { profile: Profile; index: number; editable?: boolean; isMe?: boolean }) {
  if (!editable) return <OtherPerson profile={profile} />;
  return <EditablePerson profile={profile} index={index} isMe={isMe} />;
}

function EditablePerson({ profile, index, isMe }: { profile: Profile; index: number; isMe: boolean }) {
  const store = useStore();
  const [name, setName] = useState<string | null>(null);
  const [open, setOpen] = useState<'color' | 'frame' | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState('');
  const paletteId = useId();
  const framesId = useId();
  const fileId = useId();

  useEffect(() => () => loaded?.release(), [loaded]);

  const commit = () => {
    if (name === null) return;
    store.renameProfile(profile.id, name);
    setName(null);
  };

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      setLoaded(await loadImage(file));
    } catch (err) {
      setError(err instanceof PhotoError ? err.message : 'No se ha podido abrir esta imagen.');
    }
  }

  function accept(photo: string) {
    store.setProfilePhoto(profile.id, photo);
    setLoaded(null);
    toast('Foto puesta');
  }

  function removePhoto() {
    store.setProfilePhoto(profile.id, null);
    toast('Vuelve a verse la inicial');
  }

  const who = profile.name || `la persona ${index + 1}`;

  return (
    <li className={`person-row ${personClass(profile.color)}`}>
      <label className="avatar-pick" title="Cambiar foto">
        <PersonPhoto profile={profile} />
        <span className="avatar-cam" aria-hidden="true"><Icon name="camera" /></span>
        <input id={fileId} type="file" accept="image/*,.heic,.heif,.avif,.webp" aria-label={`Foto de ${who}`} onChange={onFile} />
      </label>
      <div className="person-fields">
        <input
          className="text-input person-input"
          type="text"
          aria-label={isMe ? 'Tu nombre' : `Nombre de la persona ${index + 1}`}
          maxLength={LIMITS.nameMax}
          autoComplete="off"
          value={name ?? profile.name}
          onChange={e => setName(e.target.value)}
          onBlur={commit}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        />
        <div className="person-tools">
          <button type="button" className="btn color-btn" aria-expanded={open === 'color'} aria-controls={paletteId} onClick={() => setOpen(o => (o === 'color' ? null : 'color'))}>
            <span className="color-dot" aria-hidden="true" />
            <span>Color: {colorLabel(profile.color)}</span>
            <Icon name="caret-down" className="color-caret" />
          </button>
          <button type="button" className="btn color-btn" aria-expanded={open === 'frame'} aria-controls={framesId} onClick={() => setOpen(o => (o === 'frame' ? null : 'frame'))}>
            <span>Marco: {FRAMES.find(f => f.id === profile.frame)?.label ?? 'ninguno'}</span>
            <Icon name="caret-down" className="color-caret" />
          </button>
          <label htmlFor={fileId} className="btn btn-ghost">
            <Icon name="camera" />{profile.photo ? 'Cambiar foto' : 'Poner foto'}
          </label>
          {profile.photo && (
            <button type="button" className="btn btn-ghost" onClick={removePhoto}>
              <Icon name="arrow-counter-clockwise" />Usar inicial
            </button>
          )}
        </div>
        {error && <p className="set-error" role="alert"><Icon name="warning" />{error}</p>}
        {open === 'color' && <ColorPicker profile={profile} id={paletteId} />}
        {open === 'frame' && <FramePicker profile={profile} id={framesId} />}
      </div>
      {loaded && <PhotoEditor profile={profile} loaded={loaded} onAccept={accept} onCancel={() => setLoaded(null)} />}
    </li>
  );
}
