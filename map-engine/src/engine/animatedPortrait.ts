import { Rectangle, Texture } from 'pixi.js';

// El navegador anima el WebP de la iniciativa. En Pixi, todas las invocaciones
// comparten la misma imagen y solo se desplaza la región de cada token.
export const ARM = 'images/map-powers/brazo-del-abismo.webp';
export const ARM_SHEET = 'images/map-powers/brazo-del-abismo-frames.webp';
const SIDE = 8;
const FRAME_MS = 50;

export class AnimatedPortrait {
  readonly texture: Texture;
  private readonly offset: number;
  private index = -1;

  constructor(sheet: Texture, id: string) {
    const frame = new Rectangle(0, 0, sheet.width / SIDE, sheet.height / SIDE);
    this.texture = new Texture({ source: sheet.source, frame, dynamic: true });
    let hash = 0;
    for (const char of id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
    this.offset = hash % (SIDE * SIDE);
    this.advance(0);
  }

  advance(ms: number): boolean {
    const index = (Math.floor(ms / FRAME_MS) + this.offset) % (SIDE * SIDE);
    if (index === this.index) return false;
    this.index = index;
    const { frame } = this.texture;
    frame.x = (index % SIDE) * frame.width;
    frame.y = Math.floor(index / SIDE) * frame.height;
    this.texture.update();
    return true;
  }
}
