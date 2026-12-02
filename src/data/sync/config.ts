/* Conexión con Supabase. Se activa solo si el build trae las dos variables (ver .env.example).
   Sin ellas la app funciona como siempre: datos solo en este navegador. */
export interface CloudConfig { url: string; key: string }

export function readCloudConfig(env: Record<string, unknown> = import.meta.env): CloudConfig | null {
  const url = typeof env.VITE_SUPABASE_URL === 'string' ? env.VITE_SUPABASE_URL.trim().replace(/\/+$/, '') : '';
  const key = typeof env.VITE_SUPABASE_PUBLISHABLE_KEY === 'string' ? env.VITE_SUPABASE_PUBLISHABLE_KEY.trim() : '';
  if (!url || !key) return null;
  try {
    if (new URL(url).protocol !== 'https:') return null;
  } catch {
    return null;
  }
  return { url, key };
}
