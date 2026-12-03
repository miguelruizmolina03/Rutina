/* Entrada con el logotipo, al abrir la app: la barra se dibuja, los tres discos suben uno tras otro,
   aparece el punto lima y entra «forge». Unos 1,6 s; un toque o una tecla la saltan.
   Con «reducir movimiento» no se muestra. Mientras tanto la app ya carga debajo. */
import { useEffect, useState } from 'react';
import { AnimatePresence, domAnimation, LazyMotion, type Variants } from 'motion/react';
import * as m from 'motion/react-m';
import './Intro.css';

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const INTRO_MS = 1650;

const bar: Variants = {
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.42, ease: EASE_OUT } },
};
const plate: Variants = {
  hidden: { y: 22, scaleY: 0.55, opacity: 0 },
  show: (i: number) => ({
    y: 0, scaleY: 1, opacity: 1,
    transition: { type: 'spring', duration: 0.55, bounce: 0.28, delay: 0.22 + i * 0.09 },
  }),
};
const dot: Variants = {
  hidden: { scale: 0.4, opacity: 0 },
  show: { scale: 1, opacity: 1, transition: { type: 'spring', duration: 0.45, bounce: 0.4, delay: 0.6 } },
};
const letter: Variants = {
  hidden: { y: '0.5em', opacity: 0 },
  show: (i: number) => ({ y: 0, opacity: 1, transition: { duration: 0.42, ease: EASE_OUT, delay: 0.62 + i * 0.05 } }),
};

const PLATES = [
  { x: 8, y: 18, h: 20, color: 'var(--plate-r)' },
  { x: 22, y: 12, h: 32, color: 'var(--plate-b)' },
  { x: 36, y: 4, h: 48, color: 'var(--plate-y)' },
];

export default function Intro() {
  // Se mira al montar (Motion guarda la preferencia la primera vez y no la vuelve a leer).
  const [reduce] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const [show, setShow] = useState(true);

  useEffect(() => {
    if (reduce) return;
    const t = window.setTimeout(() => setShow(false), INTRO_MS);
    const skip = () => setShow(false);
    window.addEventListener('pointerdown', skip, { once: true });
    window.addEventListener('keydown', skip, { once: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
    };
  }, [reduce]);

  if (reduce) return null;

  return (
    <LazyMotion features={domAnimation} strict>
      <AnimatePresence>
        {show && (
          <m.div
            className="intro"
            aria-hidden="true"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.32, ease: EASE_OUT } }}
          >
            <m.div
              className="intro-lockup"
              initial="hidden"
              animate="show"
              exit={{ scale: 0.96, y: -6, transition: { duration: 0.32, ease: EASE_OUT } }}
            >
              <svg className="intro-mark" viewBox="0 0 64 56" focusable="false">
                <m.rect variants={bar} x="0" y="25" width="64" height="6" rx="3" fill="currentColor" style={{ originX: 0 }} />
                {PLATES.map((p, i) => (
                  <m.rect key={p.x} variants={plate} custom={i} x={p.x} y={p.y} width="10" height={p.h} rx="4" fill={p.color} style={{ originY: 1 }} />
                ))}
                <m.circle variants={dot} cx="56" cy="28" r="6" fill="var(--accent)" />
              </svg>
              <span className="intro-word">
                {'forge'.split('').map((ch, i) => (
                  <m.span key={i} variants={letter} custom={i} className="intro-letter">{ch}</m.span>
                ))}
              </span>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </LazyMotion>
  );
}
