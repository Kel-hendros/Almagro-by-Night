import { Container, Sprite, Texture, type Renderer } from 'pixi.js';
import { FogCoverageCache } from '../atlas/fog/FogCoverageCache';
import type { FogCoverage } from '../atlas/fog/fogCoverage';
import { fogCanvasLimits, NO_FOG_BUDGET, sameFogCanvasLimits, type FogCanvasLimits } from '../atlas/fog/fogCanvasSize';
import { DEFAULT_GM_FOG_OPACITY } from '../atlas/fog/gmFogOpacity';
import { FogCanvasCompositor } from '../atlas/pixi/fog/FogCanvasCompositor';
import { fogBoundsChanged, fogCanvasBounds } from '../atlas/pixi/fog/fogBounds';
import { maxTextureSide } from '../atlas/pixi/lighting/engine/gpu';
import { RectCanvasSource } from '../atlas/pixi/utils/RectCanvasSource';
import type { FogBounds, FogOperation } from '../atlas/types/fogTypes';
import type { SceneStore } from './sceneStore';

/** Cuántos píxeles del canvas de la niebla hay por píxel del mapa, como en Atlas. */
const CANVAS_SCALE = 0.5;

export interface FogLayerDeps {
  store: SceneStore;
  renderer(): Renderer;
  /** Dónde está el mapa en el mundo. */
  mapRect(): FogBounds | null;
  /** Quien mira lo hace como jugador: la niebla le tapa todo. El narrador ve a través de ella. */
  playerView(): boolean;
  requestRender(): void;
}

function canvasTexture(canvas: HTMLCanvasElement): Texture<RectCanvasSource> {
  return new Texture<RectCanvasSource>({ source: new RectCanvasSource(canvas) });
}

/**
 * La niebla pintada sobre el mapa. Hace lo que `pixi/fog/FogPicture.ts` de Atlas (que no se puede
 * traer porque lee su propio estado) con sus mismas piezas: la cobertura sale de los trazos
 * (`fogCoverage`), se dibuja en un canvas a media resolución (`FogCanvasCompositor`) y ese canvas
 * se muestra como una imagen sobre el mapa. Todavía sin el borde difuso ni el fundido de Atlas.
 */
export class FogLayer {
  readonly view = new Container({ label: 'fog', eventMode: 'none', interactiveChildren: false });
  private readonly coverageCache = new FogCoverageCache();
  private readonly compositor: FogCanvasCompositor;
  private readonly sprite: Sprite;
  private texture: Texture<RectCanvasSource>;
  /** Hay un trazo sin terminar dibujado sobre la niebla. */
  private stroke = false;
  private readonly unsubscribe: () => void;

  constructor(private readonly deps: FogLayerDeps) {
    const bounds = this.bounds();
    this.compositor = new FogCanvasCompositor(bounds, CANVAS_SCALE, this.coverageCache, () => null, this.limits());
    this.texture = canvasTexture(this.compositor.getCanvas());
    this.sprite = new Sprite(this.texture);
    this.sprite.eventMode = 'none';
    this.view.addChild(this.sprite);
    this.place(bounds);
    this.unsubscribe = deps.store.subscribe((state, previous) => {
      if (state.fog !== previous.fog) this.showCommitted();
    });
    this.showCommitted();
  }

  /** Lo tapado por la niebla guardada. */
  get coverage(): FogCoverage | null {
    return this.coverageCache.get(this.deps.store.getState().fog);
  }

  /** El mapa cambió de tamaño o cambió quién mira. */
  refresh(): void {
    this.showCommitted();
  }

  /** Dibuja la niebla guardada. */
  showCommitted(): void {
    this.stroke = false;
    this.draw();
  }

  /** Dibuja la niebla guardada con un trazo en curso encima; sin trazo, solo la guardada. */
  showStroke(stroke: readonly FogOperation[]): void {
    if (stroke.length === 0 && !this.stroke) return;
    this.stroke = stroke.length > 0;
    this.draw(stroke);
  }

  destroy(): void {
    this.unsubscribe();
    this.compositor.destroy();
    if (!this.texture.destroyed) this.texture.destroy(true);
    this.view.destroy({ children: true });
  }

  private bounds(): FogBounds {
    return fogCanvasBounds(this.deps.mapRect(), this.deps.store.getState().fog);
  }

  private limits(): FogCanvasLimits {
    return fogCanvasLimits(NO_FOG_BUDGET, maxTextureSide(this.deps.renderer()), CANVAS_SCALE);
  }

  private place(bounds: FogBounds): void {
    this.sprite.position.set(bounds.x, bounds.y);
    this.sprite.width = bounds.width;
    this.sprite.height = bounds.height;
  }

  /** El canvas sigue al mapa: si cambió de lugar o de tamaño, se arma de nuevo. */
  private fit(): void {
    const bounds = this.bounds();
    const limits = this.limits();
    if (!fogBoundsChanged(bounds, this.compositor.getBounds()) && sameFogCanvasLimits(limits, this.compositor.getLimits())) return;
    this.compositor.updateBounds(bounds, limits);
    if (!this.texture.destroyed) this.texture.destroy(true);
    this.texture = canvasTexture(this.compositor.getCanvas());
    this.sprite.texture = this.texture;
    this.place(bounds);
  }

  private draw(stroke: readonly FogOperation[] = []): void {
    if (this.view.destroyed) return;
    this.fit();
    const { fog } = this.deps.store.getState();
    this.compositor.composite(fog, stroke.length === 1 ? stroke[0] : stroke.length > 1 ? stroke : undefined);
    this.texture.source.update();
    this.sprite.alpha = this.deps.playerView() ? 1 : DEFAULT_GM_FOG_OPACITY;
    this.sprite.visible = Object.keys(fog).length > 0 || stroke.length > 0;
    this.deps.requestRender();
  }
}
