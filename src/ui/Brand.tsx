/* Marca «Forge»: tres discos que crecen sobre una barra (los colores de Lunes, Martes y Miércoles)
   y el punto lima del final. La barra toma el color del texto para funcionar en claro y en oscuro. */
export const BRAND_NAME = 'Forge';

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={className ? `brand-mark ${className}` : 'brand-mark'} viewBox="0 0 64 56" aria-hidden="true" focusable="false">
      <rect x="0" y="25" width="64" height="6" rx="3" fill="currentColor" />
      <rect x="8" y="18" width="10" height="20" rx="4" fill="var(--plate-r)" />
      <rect x="22" y="12" width="10" height="32" rx="4" fill="var(--plate-b)" />
      <rect x="36" y="4" width="10" height="48" rx="4" fill="var(--plate-y)" />
      <circle cx="56" cy="28" r="6" fill="var(--accent)" />
    </svg>
  );
}

/** Logotipo completo: discos + «forge». */
export function Brand() {
  return (
    <>
      <BrandMark />
      <span className="brand-name">forge</span>
    </>
  );
}
