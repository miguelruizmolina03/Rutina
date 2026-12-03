/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json' with { type: 'json' };

/* Política de seguridad de contenido. GitHub Pages no deja poner cabeceras, así que va en <meta>.
   Solo en el build: en desarrollo Vite inyecta <style> en línea que esta política bloquearía.
   Si el build trae Supabase (VITE_SUPABASE_URL), su dominio se añade a connect-src y a nada más. */
const cspFor = (cloudOrigin: string | null) => [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  // blob: solo para la vista previa de la foto de perfil elegida (URL.createObjectURL del archivo local).
  "img-src 'self' data: blob:",
  "font-src 'self'",
  cloudOrigin ? `connect-src 'self' ${cloudOrigin}` : "connect-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ');

const csp = (cloudOrigin: string | null): Plugin => ({
  name: 'rutina-csp',
  apply: 'build',
  transformIndexHtml: html =>
    html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${cspFor(cloudOrigin)}">`),
});

function originOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    return u.protocol === 'https:' ? u.origin : null;
  } catch {
    return null;
  }
}

export default defineConfig(({ mode }) => ({
  base: '/Rutina/',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [react(), csp(originOf(loadEnv(mode, process.cwd(), 'VITE_').VITE_SUPABASE_URL))],
  build: { target: 'es2022', sourcemap: false },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    css: false,
  },
}));
