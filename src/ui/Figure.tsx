import { useEffect, useRef } from 'react';
import { figureSvg, isAnimated } from '../domain/figures';
import type { FigureKey } from '../domain/types';

interface Props {
  fig: FigureKey;
  /** Quieta en la postura inicial (ejercicio completo). */
  still?: boolean;
  /** Desfase para que no se muevan todas a la vez. */
  offset?: number;
  className?: string;
}

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/* Las figuras animadas (SMIL) solo se mueven si están en pantalla, no están quietas
   y no se ha pedido reducir movimiento. Al pararse vuelven a la postura inicial. */
export function Figure({ fig, still = false, offset = 0, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const svg = ref.current?.querySelector('svg');
    if (!svg || !isAnimated(fig) || typeof svg.pauseAnimations !== 'function') return;
    let visible = false;
    const sync = () => {
      if (still || reduceMotion()) { svg.pauseAnimations(); svg.setCurrentTime(0); return; }
      if (visible) svg.unpauseAnimations(); else svg.pauseAnimations();
    };
    svg.pauseAnimations();
    svg.setCurrentTime(still || reduceMotion() ? 0 : offset * 0.45);
    if (!('IntersectionObserver' in window)) { visible = true; sync(); return; }
    const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; sync(); }, { threshold: 0.35 });
    io.observe(svg);
    return () => io.disconnect();
  }, [fig, still, offset]);

  return (
    <span
      ref={ref}
      className={className ? `fig ${className}` : 'fig'}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: figureSvg(fig) }}
    />
  );
}
