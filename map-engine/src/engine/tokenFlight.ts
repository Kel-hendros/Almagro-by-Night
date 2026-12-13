import { CanvasSource, Sprite, Texture } from 'pixi.js';
import { textureCanvas } from '../atlas/pixi/utils/textureCanvas';

// Una sola textura por mesa. La elipse se forma al escalar el sprite, sin filtros por cuadro.
export function flightShadow(): Texture {
  const art = textureCanvas(128, 128);
  if (!art) return Texture.EMPTY;
  const { context, canvas } = art;
  const shade = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  shade.addColorStop(0, '#000');
  shade.addColorStop(0.55, 'rgba(0,0,0,.75)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  context.fillStyle = shade;
  context.fillRect(0, 0, 128, 128);
  return new Texture({ source: new CanvasSource({ resource: canvas, autoGenerateMipmaps: true }) });
}

export class TokenFlight {
  readonly shadow: Sprite;
  private readonly phase: number;
  private progress = 0;
  lift = 0;

  constructor(texture: Texture, id: string) {
    this.shadow = new Sprite(texture);
    this.shadow.label = 'flight-shadow';
    this.shadow.eventMode = 'none';
    this.shadow.anchor.set(0.5);
    this.shadow.zIndex = -0.5; // Sobre decorados y bajo todos los tokens.
    let seed = 0;
    for (const ch of id) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
    this.phase = (seed % 360) * Math.PI / 180;
  }

  advance(flying: boolean, elapsed: number, delta: number, reduced: boolean, radius: number, opacity: number): void {
    const step = reduced ? 1 : delta / 260;
    this.progress = Math.min(1, Math.max(0, this.progress + (flying ? step : -step)));
    const t = this.progress;
    const ease = t * t * (3 - 2 * t);
    // Ritmo del mapa táctico anterior. La separación sigue el tamaño del token al hacer zoom.
    const bob = reduced ? 0 : Math.sin(elapsed / 420 + this.phase);
    this.lift = radius * (0.62 + 0.09 * bob) * ease;
    const spread = radius * (1 - 0.075 * bob);
    this.shadow.width = spread * 2.04;
    this.shadow.height = spread * 0.78;
    this.shadow.alpha = (0.66 - 0.075 * bob) * opacity * ease;
  }
}
