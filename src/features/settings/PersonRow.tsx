import { useEffect, useId, useState, type ChangeEvent } from 'react';
import { LIMITS } from '../../data/schema';
import { colorLabel, LOCKED_COLORS, PROFILE_COLORS } from '../../domain/colors';
import type { Profile } from '../../domain/types';
import { useStore } from '../../state/useApp';
import { FRAME_TIERS, FRAMES } from '../../domain/frames';
import { Avatar, PersonName } from '../../ui/Avatar';
import { Frame } from '../../ui/Frame';
import { Icon } from '../../ui/Icon';
import { toast } from '../../ui/toast';
import { loadImage, PhotoError, type Loaded } from './photo';
import { PhotoEditor } from './PhotoEditor';

/** Colores especiales: se enseñan con candado y lo que hará falta para conseguirlos. Aún no se pueden ganar. */
function LockedColors() {
  const retos = LOCKED_COLORS.filter(c => c.kind === 'reto');
  const premium = LOCKED_COLORS.filter(c => c.kind === 'premium');
  const group = (title: string, list: typeof LOCKED_COLORS) => (
    <div className="gem-group">
      <h4 className="palette-sub">{title}</h4>
      <ul className="gems">
        {list.map(c => (
          <li key={c.id} className={`gem-card gem-${c.id}`} aria-label={`${c.label}, bloqueado. ${c.how}.`}>
            <span className="gem" aria-hidden="true">
              <span className="gem-lock"><Icon name="lock" /></span>
            </span>
            <span className="gem-text" aria-hidden="true">
              <strong className="gem-name">{c.label}</strong>
              <span className="gem-how"><Icon name={c.kind === 'premium' ? 'crown' : 'users-three'} />{c.how}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <section className="gem-wrap" aria-label="Colores especiales">
      <h3 className="palette-title"><Icon name="sparkle" />Especiales</h3>
      <p className="set-note">Metálicos y degradados que se desbloquean con retos o con Forge Pro. Muy pronto.</p>
      {group('Con retos', retos)}
      {group('Forge Pro', premium)}
    </section>
  );
}

/** Marcos alrededor de la foto. Ninguno libre por ahora: se ven sobre tu propia foto, con candado. */
function FramePicker({ profile, id }: { profile: Profile; id: string }) {
  return (
    <section className="palette" id={id} aria-label="Marcos">
      <h3 className="palette-title"><Icon name="sparkle" />Marcos</h3>
      <p className="set-note">Así quedarían alrededor de tu foto. Se consiguen con retos o con Forge Pro. Muy pronto.</p>
      {FRAME_TIERS.map(t => (
        <div key={t.id} className="gem-group">
          <h4 className={`palette-sub tier-${t.id}`}>{t.label}</h4>
          <ul className="frames">
            {FRAMES.filter(f => f.tier === t.id).map(f => (
              <li key={f.id} className={`frame-card tier-${f.tier}`} aria-label={`Marco ${f.label}, bloqueado. ${f.how}.`}>
                <Frame id={f.id} profile={profile} />
                <span className="frame-lock" aria-hidden="true"><Icon name="lock" /></span>
                <span className="gem-text" aria-hidden="true">
                  <strong className="gem-name">{f.label}</strong>
                  <span className="gem-how"><Icon name={f.tier === 'premium' ? 'crown' : f.how.startsWith('Invita') ? 'users-three' : 'barbell'} />{f.how}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function ColorPicker({ profile, id }: { profile: Profile; id: string }) {
  const store = useStore();
  return (
    <div className="palette" id={id}>
      <fieldset className="palette-classic">
        <legend className="palette-title">Clásicos</legend>
        <div className="swatches">
          {PROFILE_COLORS.map(c => (
            <label key={c.id} className={`swatch-opt person-${c.id}`}>
              <input type="radio" name={`color-${profile.id}`} checked={profile.color === c.id} onChange={() => store.setProfileColor(profile.id, c.id)} />
              <span className="swatch-dot" aria-hidden="true"><Icon name="check" /></span>
              <span className="swatch-name">{c.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <LockedColors />
    </div>
  );
}

/** Persona de otra cuenta: se ve, pero solo su cuenta la puede cambiar. */
function OtherPerson({ profile }: { profile: Profile }) {
  return (
    <li className={`person-row person-other person-${profile.color}`}>
      <Avatar profile={profile} className="avatar-lg" />
      <div className="person-other-text">
        <PersonName profile={profile} />
        <span className="set-note"><Icon name="lock" />Solo su cuenta puede cambiar su nombre, color y foto.</span>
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
    <li className={`person-row person-${profile.color}`}>
      <label className="avatar-pick" title="Cambiar foto">
        <Avatar profile={profile} className="avatar-lg" />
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
            <span>Marco: ninguno</span>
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
