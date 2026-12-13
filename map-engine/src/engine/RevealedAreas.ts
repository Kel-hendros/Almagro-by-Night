import { Container, RenderTexture, Sprite, Texture, type Renderer } from 'pixi.js';

/** Componer la capa ajena solo al dibujar. El jugador superpone los trazos del
 * narrador. En la previsualización, el narrador superpone la memoria del jugador.
 * Solo se guarda la textura propia, incluso al cerrar. */
export class RevealedAreas {
  private source: string | null = null;
  private overlay: Texture | null = null;
  private personal: Texture | null = null;
  private combined: RenderTexture | null = null;
  private readonly layers = new Container();
  private readonly below = new Sprite();
  private readonly above = new Sprite();
  private generation = 0;
  private dirty = false;

  constructor(private readonly renderer: Renderer, private readonly show: (texture: Texture) => void) {
    this.above.blendMode = 'max';
    this.layers.addChild(this.below, this.above);
  }

  setPersonal(texture: Texture | null): void {
    this.personal = texture;
    this.below.texture = texture ?? Texture.EMPTY;
    // Liberar el enlace del filtro antes de que Atlas destruya la textura anterior.
    this.show(this.below.texture);
    this.combined?.destroy(true);
    this.combined = null;
    this.changed();
  }

  async setOverlay(mask: string | null): Promise<void> {
    if (this.source === mask) return;
    this.source = mask;
    const current = ++this.generation;
    this.above.texture = Texture.EMPTY;
    this.overlay?.destroy(true);
    this.overlay = null;
    this.changed();
    if (!mask) return;
    const image = new Image();
    image.src = mask;
    try {
      await image.decode();
    } catch {
      if (current === this.generation) this.source = null;
      return;
    }
    if (current !== this.generation) return;
    this.overlay = Texture.from(image);
    this.above.texture = this.overlay;
    this.changed();
  }

  changed(): void {
    this.dirty = !!this.overlay || !!this.combined;
  }

  update(): void {
    if (!this.dirty || !this.personal) return;
    this.dirty = false;
    if (!this.overlay) {
      this.show(this.personal);
      this.combined?.destroy(true);
      this.combined = null;
      return;
    }
    const { width, height } = this.personal;
    this.combined ??= RenderTexture.create({ width, height });
    this.above.width = width;
    this.above.height = height;
    this.renderer.render({ container: this.layers, target: this.combined, clear: true });
    this.show(this.combined);
  }

  destroy(): void {
    ++this.generation;
    this.layers.destroy({ children: true });
    this.overlay?.destroy(true);
    this.combined?.destroy(true);
  }
}
