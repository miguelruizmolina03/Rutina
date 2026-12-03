/* Foto de perfil: abrir la imagen elegida, encuadrarla en un círculo y guardarla pequeña.
   Se guarda ya recortada a 256 px (unos 20-40 KB) para que quepa en el navegador y en la nube. */
import { LIMITS, photoSchema } from '../../data/schema';

export const OUTPUT = 256;
export const MAX_ZOOM = 4;
/** Hasta este tamaño se intenta abrir; las fotos de móvil rara vez pasan de 20 MB. */
export const MAX_FILE = 40 * 1024 * 1024;

/** Encuadre: qué punto de la imagen (0-1) queda en el centro del círculo y cuánto se amplía. */
export interface Crop { cx: number; cy: number; zoom: number }
export interface Size { w: number; h: number }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Ajusta el encuadre para que la imagen siempre cubra todo el círculo. */
export function clampCrop(img: Size, c: Crop): Crop {
  const zoom = clamp(c.zoom, 1, MAX_ZOOM);
  const side = Math.min(img.w, img.h) / zoom;
  const hx = side / 2 / img.w;
  const hy = side / 2 / img.h;
  return { zoom, cx: clamp(c.cx, hx, 1 - hx), cy: clamp(c.cy, hy, 1 - hy) };
}

/** Posición y tamaño de la imagen dentro de un cuadrado de `size` px con ese encuadre. */
export function layout(img: Size, c: Crop, size: number) {
  const k = (size / Math.min(img.w, img.h)) * c.zoom;
  return { width: img.w * k, height: img.h * k, left: size / 2 - c.cx * img.w * k, top: size / 2 - c.cy * img.h * k };
}

/** Mueve el encuadre al arrastrar dx, dy píxeles en un cuadrado de `size` px. */
export function pan(img: Size, c: Crop, dx: number, dy: number, size: number): Crop {
  const k = (size / Math.min(img.w, img.h)) * c.zoom;
  return clampCrop(img, { ...c, cx: c.cx - dx / (img.w * k), cy: c.cy - dy / (img.h * k) });
}

export interface Loaded { src: string; size: Size; img: HTMLImageElement; release(): void }

export class PhotoError extends Error {}

const looksLikeImage = (f: File) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|avif|bmp|svg|ico|heic|heif|tiff?|jxl)$/i.test(f.name);

/** Abre la imagen elegida con lo que sepa leer el navegador (JPG, PNG, WebP, GIF, AVIF, BMP, SVG…). */
export function loadImage(file: File): Promise<Loaded> {
  if (!looksLikeImage(file)) return Promise.reject(new PhotoError('Ese archivo no es una imagen.'));
  if (file.size > MAX_FILE) return Promise.reject(new PhotoError('La imagen pasa de 40 MB.'));
  const src = URL.createObjectURL(file);
  const release = () => URL.revokeObjectURL(src);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) { release(); reject(new PhotoError('No se ha podido leer esta imagen.')); return; }
      resolve({ src, size: { w, h }, img, release });
    };
    img.onerror = () => {
      release();
      const heic = /\.(heic|heif)$/i.test(file.name) || /hei[cf]/i.test(file.type);
      reject(new PhotoError(heic
        ? 'Este navegador no abre fotos HEIC. Elige la foto desde la galería del móvil o pásala a JPG.'
        : 'No se ha podido abrir esta imagen. Prueba con una JPG, PNG o WebP.'));
    };
    img.src = src;
  });
}

/** Dibuja el encuadre a 256 px y lo comprime (WebP si el navegador sabe, si no JPEG). */
export function renderPhoto(loaded: Loaded, crop: Crop, background: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = OUTPUT;
  canvas.height = OUTPUT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new PhotoError('Este navegador no deja preparar la foto.');
  ctx.fillStyle = background || '#ffffff';
  ctx.fillRect(0, 0, OUTPUT, OUTPUT);
  ctx.imageSmoothingQuality = 'high';
  const l = layout(loaded.size, crop, OUTPUT);
  ctx.drawImage(loaded.img, l.left, l.top, l.width, l.height);

  let out = '';
  for (const q of [0.86, 0.78, 0.68, 0.56]) {
    out = canvas.toDataURL('image/webp', q);
    if (!out.startsWith('data:image/webp')) out = canvas.toDataURL('image/jpeg', q);
    if (out.length <= LIMITS.photoMax * 0.8) break;
  }
  if (!photoSchema.safeParse(out).success) throw new PhotoError('No se ha podido preparar la foto. Prueba con otra.');
  return out;
}
