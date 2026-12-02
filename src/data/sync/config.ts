/* Conexión con Supabase. Se activa solo si el build trae las dos variables (ver .env.example).
   Sin ellas la app funciona como siempre: datos solo en este navegador. */
export interface CloudConfig { url: string; key: string }

export function readCloudConfig(env: Record<string, unknown> = import.meta.env): CloudConfig | null {
  const raw = typeof env.VITE_SUPABASE_URL === 'string' ? env.VITE_SUPABASE_URL.trim() : '';
  const key = typeof env.VITE_SUPABASE_PUBLISHABLE_KEY === 'string' ? env.VITE_SUPABASE_PUBLISHABLE_KEY.trim() : '';
  if (!raw || !key) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return null;
    // Solo el dominio: si se copió con /rest/v1/ u otra ruta, Supabase responde «Invalid path specified».
    return { url: u.origin, key };
  } catch {
    return null;
  }
}
