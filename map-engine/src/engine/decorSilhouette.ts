import { maskOutline } from '../atlas/lighting/bucketFill/maskOutline';
import { simplifyStroke } from '../atlas/pixi/lighting/wallEdits';
import type { Point } from '../atlas/types/visionTypes';

const MAX_SIDE = 192;
const MIN_ALPHA = 64;
const MAX_RINGS = 4;
const MAX_CORNERS = 24;

interface Region {
  label: number;
  size: number;
  solid: boolean;
}

/** Identificar partes separadas y huecos sin unirlos con paredes artificiales.
 * Los píxeles transparentes conectados al borde son el fondo. */
function regions(alpha: Uint8ClampedArray, w: number, h: number, threshold: number) {
  const labels = new Uint32Array(w * h);
  const queue = new Uint32Array(labels.length);
  const parts: Region[] = [];
  const solidAt = (i: number) => alpha[i * 4 + 3]! >= threshold;
  for (let start = 0; start < labels.length; start++) {
    if (labels[start]) continue;
    const label = start + 1;
    const solid = solidAt(start);
    let count = 0;
    let border = false;
    const add = (i: number) => {
      if (labels[i] || solidAt(i) !== solid) return;
      queue[count++] = i;
      labels[i] = label;
    };
    add(start);
    for (let j = 0; j < count; j++) {
      const i = queue[j]!;
      const x = i % w;
      if (!x || x === w - 1 || i < w || i >= labels.length - w) border = true;
      if (x > 0) add(i - 1);
      if (x < w - 1) add(i + 1);
      if (i >= w) add(i - w);
      if (i < labels.length - w) add(i + w);
    }
    if (solid || !border) parts.push({ label, size: count, solid });
  }
  parts.sort((a, b) => b.size - a.size);
  return { labels, parts };
}

function simplify(outline: Point[], w: number, h: number): Point[] {
  // Acotar el trabajo recursivo también para imágenes con un borde muy dentado.
  const stride = Math.ceil(outline.length / 1024);
  const closed = outline.filter((_, i) => i % stride === 0);
  closed.push(closed[0]!);
  let tolerance = Math.max(w, h) * 0.008;
  let points = simplifyStroke(closed, tolerance).slice(0, -1);
  while (points.length > MAX_CORNERS) {
    tolerance *= 1.15;
    points = simplifyStroke(closed, tolerance).slice(0, -1);
  }
  // Conservar objetos muy finos, incluso los de un solo píxel de ancho.
  if (points.length < 3) {
    points = simplifyStroke(closed, 0.25).slice(0, -1);
    if (points.length > MAX_CORNERS) {
      const xs = closed.map((p) => p.x), ys = closed.map((p) => p.y);
      const x = Math.min(...xs), y = Math.min(...ys), right = Math.max(...xs), bottom = Math.max(...ys);
      points = [{ x, y }, { x: right, y }, { x: right, y: bottom }, { x, y: bottom }];
    }
  }
  return points.map(({ x, y }) => ({ x: x / w, y: y / h }));
}

export function traceContours(rgba: Uint8ClampedArray, w: number, h: number): Point[][] {
  let peak = 0;
  for (let i = 3; i < rgba.length; i += 4) peak = Math.max(peak, rgba[i]!);
  if (!peak) throw new Error('La imagen es completamente transparente.');
  const { labels, parts } = regions(rgba, w, h, Math.min(MIN_ALPHA, peak));
  const main = parts.find((part) => part.solid)!;
  const rings: Point[][] = [];
  for (const part of [main, ...parts.filter((p) => p !== main && p.size >= Math.max(4, main.size * 0.01))].slice(0, MAX_RINGS)) {
    const outline = maskOutline((x, y) => labels[y * w + x] === part.label, w, h);
    if (outline) rings.push(simplify(outline, w, h));
  }
  return rings;
}

/** Guardar coordenadas relativas al archivo final, no a la vista previa del recorte. */
export async function silhouetteOf(source: Blob | string) {
  const image = new Image();
  const url = typeof source === 'string' ? source : URL.createObjectURL(source);
  try {
    image.crossOrigin = 'anonymous';
    image.src = url;
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height) throw new Error('La imagen no tiene dimensiones.');
    const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
    const canvas = document.createElement('canvas');
    const w = canvas.width = Math.max(1, Math.round(width * scale));
    const h = canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo leer la silueta.');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, w, h);
    const rings = traceContours(ctx.getImageData(0, 0, w, h).data, w, h);
    return { version: 1, aspect: width / height, rings };
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(url);
  }
}
