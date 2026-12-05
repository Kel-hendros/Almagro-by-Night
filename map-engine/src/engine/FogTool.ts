import { Container, Graphics } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import { CellStroke, cellShapes, cellsOnSegment, hasCells } from '../atlas/fog/fogCells';
import { squaredCorner } from '../atlas/fog/fogConstrain';
import { roomAt } from '../atlas/fog/fogRooms';
import { clampBrushSize, DEFAULT_FOG_TOOL, fogStrokeErases, type FogShape } from '../atlas/fog/fogToolChoices';
import { closesDraft } from '../atlas/pixi/areas/areaGeometry';
import { FogCursorPreview } from '../atlas/pixi/fog/FogCursorPreview';
import { FOG_MARK, strokeFogOutlines } from '../atlas/pixi/fog/fogMarkLines';
import { drawFogOutlines } from '../atlas/pixi/fog/fogOutlines';
import { FogRevealWash } from '../atlas/pixi/fog/FogRevealWash';
import { drawStrokeArea } from '../atlas/pixi/utils/strokePreview';
import { ShapeStroke, STROKE_COLORS, type StrokeShape } from '../atlas/tools/shapeStroke';
import type { FogBounds, FogOperation } from '../atlas/types/fogTypes';
import { wallList } from '../atlas/vision/wallList';
import type { FogLayer } from './FogLayer';
import type { SceneStore } from './sceneStore';
import { segmentsOf } from './wallSegments';

interface Point { x: number; y: number }

/** Lo elegido en la herramienta de niebla (`FogToolChoices` de Atlas, más si es el borrador). */
export interface FogChoice {
  /** El borrador destapa; la niebla tapa. Alt hace lo contrario mientras se aprieta. */
  erase: boolean;
  shape: FogShape;
  /** El radio del pincel, en píxeles del mapa. */
  brushSize: number;
}

export const DEFAULT_FOG_CHOICE: FogChoice = { erase: false, ...DEFAULT_FOG_TOOL };

export interface FogKeys { altKey: boolean; shiftKey: boolean }

export interface FogToolDeps {
  viewport: Viewport;
  store: SceneStore;
  layer: FogLayer;
  mapRect(): FogBounds | null;
  /** Quien mira lo hace como jugador (el narrador en la vista de jugadores): lo destapado no se le marca. */
  playerView(): boolean;
  /** Un clic del modo sala cayó donde los muros no cierran ninguna. */
  onRoomOpen(): void;
}

/** Cuánto puede moverse el puntero, en píxeles de pantalla, para que apretar y soltar sea un clic. */
const CLICK_SLOP = 4;
const ROOM_COLOR = 0x6cb6ff;

/**
 * La herramienta de niebla, con el comportamiento de la de Atlas (`pixi/fog/FogGesture.ts`,
 * `FogStroke.ts`, `FogDrag.ts`, `FogRoomClick.ts` y `fogStrokeOutcome.ts`, que no se pueden traer
 * porque leen su propio estado) y su misma lógica (`ShapeStroke`, `CellStroke`, `roomAt`):
 *
 * - Niebla tapa y borrador destapa, con pincel, rectángulo (Mayús: cuadrado), punto a punto, lazo,
 *   casillas de la cuadrícula o la sala entera bajo el puntero. Alt hace lo contrario mientras se aprieta.
 * - Mientras se traza, lo que se tapa se ve ya como niebla; lo que se destapa con una forma, lavado en rojo.
 * - Cada trazo terminado es una operación más de la niebla de la escena.
 *
 * Todavía sin el ajuste a la cuadrícula de Atlas (`FogSnapping`).
 */
export class FogTool {
  readonly view = new Container({ label: 'fog-tool', eventMode: 'none', interactiveChildren: false });
  private readonly outline = new Graphics();
  private readonly wash: FogRevealWash;
  private readonly ring: FogCursorPreview;
  private readonly stroke = new ShapeStroke();
  private readonly cells = new CellStroke();
  private choice: FogChoice = DEFAULT_FOG_CHOICE;
  /** Alt apretado: el trazo hace lo contrario de lo elegido. */
  private flipped = false;
  /** Las esquinas puestas de una forma punto a punto. */
  private draft: Point[] = [];
  private pointer: Point | null = null;
  /** La primera esquina del rectángulo en curso. */
  private anchor: Point | null = null;
  /** Dónde se apretó, en pantalla, en el modo sala. */
  private pressed: Point | null = null;

  constructor(private readonly deps: FogToolDeps) {
    this.wash = new FogRevealWash(() => !deps.playerView());
    this.ring = new FogCursorPreview(deps.viewport);
    this.view.addChild(this.wash.view, this.outline, this.ring.getDisplayObject());
    this.view.visible = false;
    deps.viewport.on('zoomed', this.redraw);
  }

  get active(): boolean {
    return this.view.visible;
  }

  /** Hay un trazo o una forma punto a punto a medio hacer. */
  get busy(): boolean {
    return this.stroke.active || this.cells.active || this.draft.length > 0;
  }

  setActive(on: boolean): void {
    if (on === this.view.visible) return;
    this.view.visible = on;
    this.drop();
  }

  setChoice(choice: FogChoice): void {
    const shapeChanged = choice.shape !== this.choice.shape;
    this.choice = { ...choice, brushSize: clampBrushSize(choice.brushSize) };
    this.ring.setBrushRadius(this.choice.brushSize);
    if (shapeChanged) this.drop();
    else this.redraw();
  }

  pointerDown(point: Point, screen: Point, keys: FogKeys): void {
    if (!this.active) return;
    this.flipped = keys.altKey;
    this.pointer = point;
    const { shape } = this.choice;
    if (shape === 'room') {
      this.pressed = screen;
      return;
    }
    if (shape === 'polygon') {
      if (closesDraft(this.draft, point, this.zoom)) this.closeDraft();
      else this.draft.push(point);
    } else if (shape === 'cells') {
      const grid = this.deps.store.getState().grid;
      if (hasCells(grid)) this.cells.begin(grid, point);
    } else {
      this.stroke.mode = shape;
      this.stroke.brushRadius = this.choice.brushSize;
      this.anchor = shape === 'rectangle' ? point : null;
      this.stroke.begin(point);
    }
    this.redraw();
  }

  pointerMove(point: Point, screen: Point, keys: FogKeys): void {
    if (!this.active) return;
    this.flipped = keys.altKey;
    this.pointer = point;
    if (this.pressed && Math.hypot(screen.x - this.pressed.x, screen.y - this.pressed.y) >= CLICK_SLOP) this.pressed = null;
    if (this.cells.active) this.cells.extend(point);
    else if (this.stroke.active) this.stroke.extend(this.anchor && keys.shiftKey ? squaredCorner(this.anchor, point) : point);
    this.redraw();
  }

  pointerUp(): void {
    if (!this.active) return;
    if (this.cells.active) this.commit(this.cells.finish());
    else if (this.stroke.active) {
      const shape = this.stroke.finish();
      this.anchor = null;
      this.commit(shape ? [shape] : []);
    } else if (this.pressed && this.pointer) {
      this.pressed = null;
      this.fillRoom(this.pointer);
    }
  }

  pointerLeft(): void {
    this.pointer = null;
    this.redraw();
  }

  /** Doble clic o Enter cierran la forma punto a punto. Devuelve si había una. */
  closeShape(): boolean {
    if (!this.active || this.draft.length === 0) return false;
    this.closeDraft();
    return true;
  }

  /** Escape deja el trazo en curso. Devuelve si había uno. */
  cancel(): boolean {
    if (!this.active || !this.busy) return false;
    this.drop();
    return true;
  }

  destroy(): void {
    this.deps.viewport.off('zoomed', this.redraw);
    this.ring.destroy();
    this.wash.destroy();
    this.view.destroy({ children: true });
  }

  private get zoom(): number {
    return this.deps.viewport.scale.x;
  }

  private get erases(): boolean {
    return fogStrokeErases(this.choice.erase ? 'eraser' : 'fog', this.flipped);
  }

  private drop(): void {
    this.stroke.cancel();
    this.cells.cancel();
    this.draft = [];
    this.anchor = null;
    this.pressed = null;
    this.redraw();
  }

  private closeDraft(): void {
    // El segundo clic de un doble clic cae sobre la esquina que puso el primero.
    const corners = this.draft.filter((p, i) => i === 0 || p.x !== this.draft[i - 1]!.x || p.y !== this.draft[i - 1]!.y);
    this.draft = [];
    this.commit(corners.length >= 3 ? [{ type: 'lasso', points: corners }] : []);
  }

  private room(point: Point): readonly Point[] | null {
    const state = this.deps.store.getState();
    const mapRect = this.deps.mapRect();
    return mapRect ? roomAt(point, wallList(segmentsOf(state.walls)), mapRect, state.grid.size) : null;
  }

  private fillRoom(point: Point): void {
    const room = this.room(point);
    if (!room) {
      this.deps.onRoomOpen();
      return;
    }
    this.commit([{ type: 'lasso', points: room.map(({ x, y }) => ({ x, y })) }]);
  }

  /** El trazo terminado pasa a ser niebla de la escena (o un hueco en ella). */
  private commit(shapes: readonly StrokeShape[]): void {
    const isErasing = this.erases;
    this.wash.clear();
    this.outline.clear();
    if (shapes.length === 0) this.deps.layer.showCommitted();
    else this.deps.store.getState().addFog(shapes.map((shape) => ({ ...shape, isErasing })));
    this.redraw();
  }

  /** Las formas del trazo en curso. */
  private shapes(): readonly StrokeShape[] {
    if (this.cells.active) return this.cells.shapes();
    if (this.stroke.active) {
      const shape = this.stroke.shape();
      return shape ? [shape] : [];
    }
    if (this.draft.length >= 2 && this.pointer) return [{ type: 'lasso', points: [...this.draft, this.pointer] }];
    return [];
  }

  private readonly redraw = (): void => {
    if (this.view.destroyed) return;
    const { layer } = this.deps;
    this.outline.clear();
    this.ring.hide();
    if (!this.active) {
      this.wash.clear();
      layer.showStroke([]);
      return;
    }
    const erases = this.erases;
    const color = erases ? STROKE_COLORS.erase : STROKE_COLORS.paint;
    const shapes = this.shapes();
    // Como en Atlas: lo que se destapa con una forma se lava en rojo; lo demás se ve ya como quedará la niebla.
    if (erases && !shapes.some((shape) => shape.type === 'brush')) {
      this.wash.show(shapes);
      layer.showStroke([]);
    } else {
      this.wash.clear();
      layer.showStroke(shapes.map((shape): FogOperation => ({ id: '__preview__', kind: 'fog', timestamp: Date.now(), isErasing: erases, ...shape })));
    }

    const { zoom, pointer } = this;
    const { shape } = this.choice;
    if (this.cells.active) strokeFogOutlines(this.outline, this.cells.shapes().map((cell) => cell.points), color, zoom);
    else if (this.stroke.active && shape !== 'brush') drawStrokeArea(this.outline, this.stroke, color, FOG_MARK.width / zoom, false);
    else if (this.draft.length > 0) {
      const points = pointer ? [...this.draft, pointer] : this.draft;
      this.outline.poly(points.flatMap((p) => [p.x, p.y]), false).stroke({ width: FOG_MARK.width / zoom, color });
      for (const p of this.draft) this.outline.circle(p.x, p.y, 4 / zoom).fill({ color });
    } else if (pointer && shape === 'cells') {
      const grid = this.deps.store.getState().grid;
      const [cell] = hasCells(grid) ? cellShapes(grid, cellsOnSegment(grid, pointer, pointer)) : [];
      if (cell) strokeFogOutlines(this.outline, [cell.points], color, zoom);
    } else if (pointer && shape === 'room') {
      const room = this.room(pointer);
      if (room) drawFogOutlines(this.outline, [room], zoom, ROOM_COLOR);
    }
    if (pointer && shape === 'brush') {
      this.ring.updatePosition(pointer.x, pointer.y);
      this.ring.show(erases);
    }
  };
}
