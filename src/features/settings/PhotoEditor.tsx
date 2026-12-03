import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Profile } from '../../domain/types';
import { personClass } from '../../domain/colors';
import { clampCrop, layout, MAX_ZOOM, pan, renderPhoto, type Crop, type Loaded } from './photo';

const STAGE = 248;

/** La imagen colocada con el encuadre dentro de un cuadrado de `size` px (recortado en círculo por CSS). */
function Framed({ loaded, crop, size }: { loaded: Loaded; crop: Crop; size: number }) {
  const l = layout(loaded.size, crop, size);
  return <img src={loaded.src} alt="" draggable={false} style={{ width: l.width, height: l.height, left: l.left, top: l.top }} />;
}

interface Props {
  profile: Profile;
  loaded: Loaded;
  onAccept(photo: string): void;
  onCancel(): void;
}

/** Vista previa antes de poner la foto: se arrastra para encuadrar y se acerca con el deslizador. */
export function PhotoEditor({ profile, loaded, onAccept, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const [crop, setCrop] = useState<Crop>(() => clampCrop(loaded.size, { cx: 0.5, cy: 0.5, zoom: 1 }));
  const [error, setError] = useState('');

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg || dlg.open) return;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }, []);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    const cancel = (e: Event) => { e.preventDefault(); onCancel(); };
    dlg.addEventListener('cancel', cancel);
    return () => dlg.removeEventListener('cancel', cancel);
  }, [onCancel]);

  // La rueda del ratón acerca y aleja sin desplazar la página (listener no pasivo).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      setCrop(c => clampCrop(loaded.size, { ...c, zoom: c.zoom * Math.exp(-e.deltaY / 400) }));
    };
    stage.addEventListener('wheel', wheel, { passive: false });
    return () => stage.removeEventListener('wheel', wheel);
  }, [loaded.size]);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    drag.current = { ...d, x: e.clientX, y: e.clientY };
    setCrop(c => pan(loaded.size, c, dx, dy, STAGE));
  };
  const onUp = () => { drag.current = null; };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 40 : 10;
    const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const m = moves[e.key];
    if (m) { e.preventDefault(); setCrop(c => pan(loaded.size, c, m[0], m[1], STAGE)); }
    if (e.key === '+' || e.key === '-') { e.preventDefault(); setCrop(c => clampCrop(loaded.size, { ...c, zoom: c.zoom + (e.key === '+' ? 0.2 : -0.2) })); }
  };

  function accept() {
    try {
      const bg = stageRef.current ? getComputedStyle(stageRef.current).getPropertyValue('--person').trim() : '';
      onAccept(renderPhoto(loaded, crop, bg));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido preparar la foto.');
    }
  }

  return (
    <dialog ref={ref} className={`photo-dlg ${personClass(profile.color)}`} aria-labelledby="photo-title" onClick={e => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="photo-in">
        <h2 id="photo-title" className="photo-title">Vista previa</h2>
        <p className="set-note">Arrastra para encuadrar y acerca con el deslizador.</p>

        <div
          ref={stageRef}
          className="photo-stage"
          style={{ width: STAGE, height: STAGE }}
          role="img"
          aria-label="Encuadre de la foto. Usa las flechas para moverla y + o − para acercarla."
          tabIndex={0}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={onKey}
        >
          <Framed loaded={loaded} crop={crop} size={STAGE} />
          <span className="photo-ring" aria-hidden="true" />
        </div>

        <label className="photo-zoom">
          <span className="field-label">Zoom</span>
          <input
            type="range" min={1} max={MAX_ZOOM} step={0.01} value={crop.zoom}
            onChange={e => setCrop(c => clampCrop(loaded.size, { ...c, zoom: Number(e.target.value) }))}
          />
        </label>

        <div className="photo-sample" aria-label="Así se verá">
          <span className={`avatar avatar-lg photo-mini ${personClass(profile.color)}`} aria-hidden="true"><Framed loaded={loaded} crop={crop} size={44} /></span>
          <span className={`avatar photo-mini ${personClass(profile.color)}`} aria-hidden="true"><Framed loaded={loaded} crop={crop} size={32} /></span>
          <span className="person-name">{profile.name}</span>
        </div>

        {error && <p className="set-error" role="alert">{error}</p>}

        <div className="set-actions-row photo-actions">
          <button type="button" className="btn btn-primary" onClick={accept} autoFocus>Usar esta foto</button>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancelar</button>
        </div>
      </div>
    </dialog>
  );
}
