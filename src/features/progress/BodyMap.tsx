import type { KeyboardEvent } from 'react';
import type { MuscleId } from '../../domain/muscles';

/* Figura de frente y de espalda. Cada zona es un músculo pulsable (ratón, dedo o teclado).
   La silueta va debajo en gris; los músculos encima, con el color de su nivel. */
type Shape = { e: [number, number, number, number] } | { r: [number, number, number, number, number] };
const E = (cx: number, cy: number, rx: number, ry: number): Shape => ({ e: [cx, cy, rx, ry] });
const R = (x: number, y: number, w: number, h: number, rx: number): Shape => ({ r: [x, y, w, h, rx] });

export const FRONT: Array<[MuscleId, Shape[]]> = [
  ['hombro', [E(52, 64, 12, 10), E(108, 64, 12, 10)]],
  ['pecho', [R(57, 58, 22, 26, 8), R(81, 58, 22, 26, 8)]],
  ['abdomen', [R(65, 88, 30, 44, 8)]],
  ['biceps', [E(44, 94, 8, 17), E(116, 94, 8, 17)]],
  ['cuadriceps', [E(69, 172, 11, 30), E(91, 172, 11, 30)]],
  ['gemelos', [E(69, 236, 8, 20), E(91, 236, 8, 20)]],
];
export const BACK: Array<[MuscleId, Shape[]]> = [
  ['trapecio', [R(224, 50, 32, 18, 9)]],
  ['deltoides-post', [E(212, 64, 12, 10), E(268, 64, 12, 10)]],
  ['espalda-alta', [R(226, 70, 28, 22, 7)]],
  ['dorsal', [R(214, 92, 22, 38, 10), R(244, 92, 22, 38, 10)]],
  ['triceps', [E(204, 94, 8, 17), E(276, 94, 8, 17)]],
  ['gluteo', [E(230, 146, 12, 12), E(250, 146, 12, 12)]],
  ['isquios', [E(229, 184, 11, 27), E(251, 184, 11, 27)]],
  ['gemelos', [E(229, 238, 9, 20), E(251, 238, 9, 20)]],
];

function Silhouette({ cx }: { cx: number }) {
  return (
    <g className="bm-body" aria-hidden="true">
      <circle cx={cx} cy={28} r={14} />
      <rect x={cx - 6} y={40} width={12} height={10} rx={3} />
      <rect x={cx - 34} y={50} width={68} height={92} rx={20} />
      <rect x={cx - 46} y={56} width={14} height={92} rx={7} />
      <rect x={cx + 32} y={56} width={14} height={92} rx={7} />
      <rect x={cx - 23} y={136} width={21} height={128} rx={9} />
      <rect x={cx + 2} y={136} width={21} height={128} rx={9} />
    </g>
  );
}

interface Props {
  levels: Record<MuscleId, 0 | 1 | 2 | 3>;
  labels: Record<MuscleId, string>;
  selected: MuscleId;
  onSelect(id: MuscleId): void;
}

function Zone({ id, shapes, props }: { id: MuscleId; shapes: Shape[]; props: Props }) {
  const pick = () => props.onSelect(id);
  const onKey = (e: KeyboardEvent<SVGGElement>) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } };
  return (
    <g
      className={`bm-zone lv-${props.levels[id]}${props.selected === id ? ' is-selected' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={props.labels[id]}
      aria-pressed={props.selected === id}
      data-muscle={id}
      onClick={pick}
      onMouseEnter={e => { if (e.nativeEvent instanceof MouseEvent && matchMedia?.('(hover: hover)').matches) pick(); }}
      onKeyDown={onKey}
    >
      {shapes.map((s, i) => ('e' in s
        ? <ellipse key={i} cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} />
        : <rect key={i} x={s.r[0]} y={s.r[1]} width={s.r[2]} height={s.r[3]} rx={s.r[4]} />))}
    </g>
  );
}

export function BodyMap(props: Props) {
  return (
    <svg className="body-map" viewBox="0 0 320 276" role="group" aria-label="Mapa de músculos: frente y espalda">
      <text className="bm-caption" x={80} y={274} textAnchor="middle">Frente</text>
      <text className="bm-caption" x={240} y={274} textAnchor="middle">Espalda</text>
      <Silhouette cx={80} />
      <Silhouette cx={240} />
      {FRONT.map(([id, shapes]) => <Zone key={`f-${id}`} id={id} shapes={shapes} props={props} />)}
      {BACK.map(([id, shapes]) => <Zone key={`b-${id}`} id={id} shapes={shapes} props={props} />)}
    </svg>
  );
}
