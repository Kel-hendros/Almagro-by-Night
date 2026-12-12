import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { MosaicCanvasChange, MosaicCanvasView } from '../atlas/pixi/mosaicCanvas/mosaicCanvasView';
import { NO_STRETCH } from '../atlas/grid/mapStretch';
import type { PixelRect } from '../atlas/pixi/mosaicCanvas/pyramid';

/** Color del mundo vacío de una escena sin imagen de fondo. */
const EMPTY_WORLD_COLOR = 0x1c1a1f;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    // Las imágenes vienen de Supabase Storage (otro origen) y WebGL las rechaza sin CORS.
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`No se pudo cargar la imagen del mapa: ${url}`));
    image.src = url;
  });
}

function fitWithin(width: number, height: number, maxSide: number): { resizeWidth: number; resizeHeight: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { resizeWidth: Math.max(1, Math.round(width * scale)), resizeHeight: Math.max(1, Math.round(height * scale)) };
}

/**
 * El fondo de una escena: una imagen en un solo sprite, o un mundo vacío.
 *
 * Cumple la interfaz que la grilla de Atlas espera del mapa (`MosaicCanvasView`). Atlas parte
 * las imágenes enormes en mosaicos; acá alcanza un sprite hasta que haga falta más.
 */
export class MapImage implements MosaicCanvasView {
  readonly mapStretch = NO_STRETCH;
  get imageKey(): string | null { return this.image?.src ?? null; }
  readonly layer = new Container();
  worldRect: PixelRect | null = null;
  imageSize: { width: number; height: number } | null = null;
  /** La textura de la imagen, que cubre todo el mundo; null en un mundo vacío. */
  texture: Texture | null = null;
  private image: HTMLImageElement | null = null;
  private readonly listeners = new Set<(change: MosaicCanvasChange) => void>();
  /** Cada carga pisa a la anterior: una imagen que llega tarde no reemplaza a la más nueva. */
  private generation = 0;

  /** Muestra la imagen de `url` con su esquina en el origen del mundo, a un píxel por unidad. */
  async showImage(url: string): Promise<void> {
    const generation = ++this.generation;
    const image = await loadImage(url);
    if (generation !== this.generation) return;
    this.clear();
    this.image = image;
    this.texture = Texture.from(image);
    this.layer.addChild(new Sprite(this.texture));
    this.imageSize = { width: image.naturalWidth, height: image.naturalHeight };
    this.worldRect = { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight };
    this.emit('image');
  }

  /** Muestra un mundo vacío de `width` × `height` unidades. */
  showEmpty(width: number, height: number): void {
    this.generation++;
    this.clear();
    this.layer.addChild(new Graphics().rect(0, 0, width, height).fill(EMPTY_WORLD_COLOR));
    this.worldRect = { x: 0, y: 0, width, height };
    this.emit('image');
  }

  async overview(maxSide: number): Promise<ImageBitmap | null> {
    if (!this.image) return null;
    return createImageBitmap(this.image, fitWithin(this.image.naturalWidth, this.image.naturalHeight, maxSide));
  }

  async window(rect: PixelRect, maxSide: number): Promise<ImageBitmap | null> {
    if (!this.image) return null;
    return createImageBitmap(this.image, rect.x, rect.y, rect.width, rect.height, fitWithin(rect.width, rect.height, maxSide));
  }

  onChange(listener: (change: MosaicCanvasChange) => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  destroy(): void {
    this.generation++;
    this.listeners.clear();
    this.layer.destroy({ children: true, texture: true, textureSource: true });
  }

  private clear(): void {
    for (const child of this.layer.removeChildren()) child.destroy({ texture: true, textureSource: true });
    this.image = null;
    this.texture = null;
    this.imageSize = null;
    this.worldRect = null;
  }

  private emit(change: MosaicCanvasChange): void {
    for (const listener of [...this.listeners]) listener(change);
  }
}
