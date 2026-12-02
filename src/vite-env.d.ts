/// <reference types="vite/client" />
declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** URL del proyecto de Supabase (https://xxxx.supabase.co). Sin ella, datos solo en el navegador. */
  readonly VITE_SUPABASE_URL?: string;
  /** Clave pública (publishable o anon). Nunca la service_role. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}
