/* Conexión con Supabase. Se activa solo si el build trae las dos variables (ver .env.example).
   Sin ellas la app funciona como siempre: datos solo en este navegador. */
export interface CloudConfig { url: string; key: string }

/** true si la clave es secreta (sb_secret_… o un JWT con role service_role): saltaría todas las políticas RLS. */
export function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  const payload = /^eyJ[\w-]+\.([\w-]+)\.[\w-]+$/.exec(key)?.[1];
  if (!payload) return false;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { role?: unknown };
    return json.role === 'service_role';
  } catch {
    return false;
  }
}

export function readCloudConfig(env: Record<string, unknown> = import.meta.env): CloudConfig | null {
  const raw = typeof env.VITE_SUPABASE_URL === 'string' ? env.VITE_SUPABASE_URL.trim() : '';
  const key = typeof env.VITE_SUPABASE_PUBLISHABLE_KEY === 'string' ? env.VITE_SUPABASE_PUBLISHABLE_KEY.trim() : '';
  if (!raw || !key) return null;
  if (isSecretKey(key)) {
    console.error('Rutina: VITE_SUPABASE_PUBLISHABLE_KEY es una clave secreta y no se usará. Pon la publishable y rota la secreta en Supabase.');
    return null;
  }
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return null;
    // Solo el dominio: si se copió con /rest/v1/ u otra ruta, Supabase responde «Invalid path specified».
    return { url: u.origin, key };
  } catch {
    return null;
  }
}
