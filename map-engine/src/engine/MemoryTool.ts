import type { Texture } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import { DEFAULT_EXPLORED_BRUSH, type ExploredBrushOptions, type ExploredEdit } from '../atlas/lighting/exploredEdits';
import { clampBrushSize } from '../atlas/fog/fogToolChoices';
import { ExploredOverlay } from '../atlas/pixi/lighting/ExploredOverlay';
import { ShapeStroke } from '../atlas/tools/shapeStroke';

interface Point { x: number; y: number }

/** Qué hace un trazo sobre lo explorado (revelar u olvidar), con qué forma y con qué pincel (`ExploredBrushOptions` de Atlas). */
export type MemoryChoice = ExploredBrushOptions;

export const DEFAULT_MEMORY_CHOICE: MemoryChoice = DEFAULT_EXPLORED_BRUSH;

export interface MemoryToolDeps {
  viewport: Viewport;
  /** Aplica el trazo a la memoria. Devuelve si cambió algo. */
  edit(edit: ExploredEdit): boolean;
}

/** El color con que se muestra lo explorado mientras se edita. */
const MEMORY_TINT = 0x6cb6ff;

/**
 * El modo "zonas exploradas" de la herramienta de iluminación, con el comportamiento de
 * `pixi/lighting/ExploredBrush.ts` de Atlas (que no se puede traer porque lee su propio estado) y
 * su misma capa (`ExploredOverlay`): mientras está abierto, lo que los jugadores ya exploraron se
 * ve teñido, y un trazo de pincel, lazo o rectángulo lo revela o lo hace olvidar.
 */
export class MemoryTool {
  private readonly overlay: ExploredOverlay;
  private readonly stroke = new ShapeStroke();
  private choice: MemoryChoice = DEFAULT_MEMORY_CHOICE;
  private pointer: Point | null = null;

  constructor(private readonly deps: MemoryToolDeps) {
    this.overlay = new ExploredOverlay(deps.viewport);
    this.overlay.setTint(MEMORY_TINT);
    this.takeChoice();
    deps.viewport.on('zoomed', this.draw);
  }

  get active(): boolean {
    return this.overlay.view.visible;
  }

  setActive(on: boolean): void {
    if (on === this.overlay.view.visible) return;
    this.overlay.view.visible = on;
    this.stop();
  }

  setChoice(choice: MemoryChoice): void {
    const shapeChanged = choice.shape !== this.choice.shape;
    this.choice = { ...choice, brushSize: clampBrushSize(choice.brushSize) };
    if (shapeChanged) this.stop();
    this.takeChoice();
    this.draw();
  }

  /** La textura de lo explorado: lo que se ve teñido mientras el modo está abierto. */
  setTexture(texture: Texture | null, bounds: { width: number; height: number } | null): void {
    this.overlay.setTexture(texture, bounds);
  }

  pointerDown(point: Point): void {
    if (!this.active) return;
    this.pointer = point;
    this.stroke.begin(point);
    this.draw();
  }

  pointerMove(point: Point): void {
    if (!this.active) return;
    this.pointer = point;
    this.stroke.extend(point);
    this.draw();
  }

  pointerUp(): void {
    if (!this.stroke.active) return;
    const area = this.stroke.finish();
    this.overlay.clearStroke();
    if (area) this.deps.edit({ mode: this.choice.mode, area });
    this.draw();
  }

  pointerLeft(): void {
    this.pointer = null;
    this.draw();
  }

  /** Escape deja el trazo en curso. Devuelve si había uno. */
  cancel(): boolean {
    if (!this.active || !this.stroke.active) return false;
    this.stop();
    return true;
  }

  destroy(): void {
    this.deps.viewport.off('zoomed', this.draw);
    this.overlay.destroy();
  }

  private takeChoice(): void {
    this.stroke.mode = this.choice.shape;
    this.stroke.brushRadius = this.choice.brushSize;
  }

  private stop(): void {
    this.stroke.cancel();
    this.overlay.clearStroke();
    this.draw();
  }

  private readonly draw = (): void => {
    if (this.overlay.view.destroyed) return;
    const { mode } = this.choice;
    this.overlay.drawCursor(this.active ? this.pointer : null, this.stroke, mode);
    if (this.active && this.stroke.active) this.overlay.drawStroke(this.stroke, mode);
  };
}
