import { Container, Graphics } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import { BrushOutline } from '../atlas/lighting/brushOutline';
import { strokePolygons } from '../atlas/lighting/exploredEdits';
import { roomDoor } from '../atlas/lighting/roomDoor';
import { areaOf, outlinesWithHoles, ringPoints, type RoomArea } from '../atlas/lighting/rooms';
import { carvedWalls, filledWalls } from '../atlas/lighting/wallCarving';
import { wallSpaces } from '../atlas/lighting/wallSpaces';
import { closesDraft } from '../atlas/pixi/areas/areaGeometry';
import { FogCursorPreview } from '../atlas/pixi/fog/FogCursorPreview';
import { wallEndReach } from '../atlas/pixi/lighting/wallEnds';
import { fillWithHoles } from '../atlas/pixi/utils/fillWithHoles';
import { drawStrokeArea } from '../atlas/pixi/utils/strokePreview';
import { ShapeStroke, STROKE_COLORS } from '../atlas/tools/shapeStroke';
import type { WallInput } from '../atlas/types/wallTypes';
import { wallList } from '../atlas/vision/wallList';
import type { SceneStore } from './sceneStore';
import { segmentsOf } from './wallSegments';

interface Point { x: number; y: number }

/** Qué hace un trazo del modo salas y con qué forma (`RoomToolOptions` de Atlas, sin el cubo). */
export interface RoomChoice {
  action: 'carve' | 'fill' | 'door';
  shape: 'rectangle' | 'polygon' | 'lasso' | 'brush';
  /** Las esquinas caen en el cruce de cuadrícula más cercano. Mayús hace lo contrario mientras se aprieta. */
  snap: boolean;
}

export const DEFAULT_ROOM_CHOICE: RoomChoice = { action: 'carve', shape: 'rectangle', snap: false };

export interface RoomKeys { altKey: boolean; shiftKey: boolean }

export interface RoomToolDeps {
  viewport: Viewport;
  store: SceneStore;
  /** El tamaño del mapa: hasta dónde se oscurece la roca. */
  bounds(): { width: number; height: number } | null;
  /** Aplica una edición de muros entera: saca los de `remove` y pone los de `add`. */
  editWalls(remove: readonly string[], add: readonly WallInput[]): void;
}

/** Cuánto hay que arrastrar una puerta, en píxeles de pantalla, para que sea una. */
const DOOR_DRAG = 5;
/** Cuánto se oscurece la roca: el mapa se sigue leyendo. */
const ROCK_ALPHA = 0.45;
const DOOR_COLOR = 0xd9a441;
/** El radio del pincel: un poco menos que media casilla, como en Atlas (`roomSizesOf`). */
const BRUSH_CELL_SHARE = 0.9 / 2;

/**
 * El modo salas de la herramienta de iluminación, con el comportamiento del editor de Atlas
 * (`pixi/lighting/RoomEditor.ts` y `RoomOverlay.ts`, que no se pueden traer porque leen su propio
 * estado) y su misma lógica (`wallCarving`, `wallSpaces`, `roomDoor`, `ShapeStroke`):
 *
 * - Excavar abre una sala en la roca con un rectángulo, punto a punto, con un lazo o con un pincel;
 *   rellenar la cierra de las mismas formas. Alt hace lo contrario mientras se aprieta.
 * - Una sala son sus muros y nada más: excavar escribe muros como cualquier otro, y una forma
 *   excavada sobre una sala se abre hacia ella.
 * - Una puerta se arrastra a través de una abertura o a lo largo de un muro; sus extremos llegan a los muros de al lado.
 * - Mientras el modo está abierto la roca se ve oscurecida, así las salas se distinguen.
 */
export class RoomTool {
  readonly view = new Container({ label: 'rooms', eventMode: 'none', interactiveChildren: false });
  private readonly shade = new Container();
  private readonly rock = new Graphics();
  private readonly floor = new Graphics();
  private readonly area = new Graphics();
  private readonly preview = new Graphics();
  private readonly cursor: FogCursorPreview;
  private readonly brushOutline = new BrushOutline();
  private readonly stroke = new ShapeStroke();
  private choice: RoomChoice = DEFAULT_ROOM_CHOICE;
  /** Las esquinas puestas de una forma punto a punto. */
  private draft: Point[] = [];
  private pointer: Point | null = null;
  /** Dónde empieza la puerta que se está arrastrando. */
  private door: Point | null = null;
  /** El trazo en curso rellena. */
  private filling = false;
  private shaded: { spaces: readonly RoomArea[]; width: number; height: number } | null = null;
  private readonly unsubscribe: () => void;

  constructor(private readonly deps: RoomToolDeps) {
    this.cursor = new FogCursorPreview(deps.viewport);
    // El piso se recorta de la roca con una máscara.
    this.rock.setMask({ mask: this.floor, inverse: true });
    this.shade.addChild(this.rock, this.floor);
    this.view.addChild(this.shade, this.area, this.preview, this.cursor.getDisplayObject());
    this.view.visible = false;
    deps.viewport.on('zoomed', this.draw);
    this.unsubscribe = deps.store.subscribe((state, previous) => {
      if (state.walls !== previous.walls) this.drawShade();
    });
  }

  get active(): boolean {
    return this.view.visible;
  }

  /** Hay una forma, esquinas o una puerta a medio hacer. */
  get busy(): boolean {
    return this.stroke.active || this.draft.length > 0 || this.door !== null;
  }

  /** Entra al modo salas o sale de él. */
  setActive(on: boolean): void {
    if (on === this.view.visible) return;
    this.view.visible = on;
    this.stop();
  }

  setChoice(choice: RoomChoice): void {
    this.choice = choice;
    this.stop();
  }

  /** El mapa cambió de tamaño: la roca se oscurece de nuevo. */
  refresh(): void {
    this.shaded = null;
    this.drawShade();
  }

  pointerDown(point: Point, keys: RoomKeys): void {
    if (!this.active) return;
    const at = this.snapped(point, keys.shiftKey);
    if (this.choice.action === 'door') {
      this.door = at;
      this.pointer = at;
      this.draw();
      return;
    }
    this.filling = (this.choice.action === 'fill') !== keys.altKey;
    if (this.choice.shape === 'polygon') {
      if (closesDraft(this.draft, point, this.zoom)) this.closeDraft();
      else this.draft.push(at);
    } else {
      this.stroke.mode = this.choice.shape;
      this.stroke.brushRadius = this.brushSize;
      this.stroke.begin(at);
      this.pointer = at;
    }
    this.draw();
  }

  pointerMove(point: Point, keys: RoomKeys): void {
    if (!this.active) return;
    this.pointer = this.snapped(point, keys.shiftKey);
    // Alt, sin nada en curso, cambia lo que hará el próximo trazo; uno empezado sigue con lo que eligió.
    if (!this.stroke.active && this.draft.length === 0) this.filling = (this.choice.action === 'fill') !== keys.altKey;
    if (this.stroke.active) this.stroke.extend(this.stroke.mode === 'rectangle' ? this.pointer : point);
    this.draw();
  }

  /** Devuelve si lo soltado fue un clic sin arrastre en el modo puerta. */
  pointerUp(): 'door-click' | null {
    if (this.door) {
      const from = this.door;
      this.door = null;
      const dragged = !!this.pointer && Math.hypot(this.pointer.x - from.x, this.pointer.y - from.y) * this.zoom > DOOR_DRAG;
      if (dragged) this.placeDoor(from, this.pointer!);
      this.draw();
      return dragged ? null : 'door-click';
    }
    if (!this.stroke.active) return null;
    const shape = this.stroke.finish();
    if (shape) this.apply(areaOf(strokePolygons(shape)));
    this.draw();
    return null;
  }

  pointerLeft(): void {
    this.pointer = null;
    this.draw();
  }

  /** Doble clic o Enter cierran la forma punto a punto. Devuelve si había una. */
  closeShape(): boolean {
    if (!this.active || this.draft.length === 0) return false;
    this.closeDraft();
    return true;
  }

  /** Escape deja la forma en curso. Devuelve si había una. */
  cancel(): boolean {
    if (!this.active || !this.busy) return false;
    this.stop();
    return true;
  }

  destroy(): void {
    this.unsubscribe();
    this.deps.viewport.off('zoomed', this.draw);
    this.rock.setMask({ mask: null, inverse: false });
    this.cursor.destroy();
    this.view.destroy({ children: true });
  }

  private stop(): void {
    this.door = null;
    this.stroke.cancel();
    this.draft = [];
    this.draw();
  }

  private get zoom(): number {
    return this.deps.viewport.scale.x;
  }

  private get brushSize(): number {
    return Math.max(10, Math.min(300, Math.round(BRUSH_CELL_SHARE * this.deps.store.getState().grid.size)));
  }

  /** Una esquina o el extremo de una puerta, en el cruce de cuadrícula más cercano si corresponde; el pincel y el lazo, nunca. */
  private snapped(point: Point, shiftKey: boolean): Point {
    const { grid } = this.deps.store.getState();
    const freehand = this.choice.action !== 'door' && (this.choice.shape === 'brush' || this.choice.shape === 'lasso');
    if (this.choice.snap === shiftKey || freehand || !(grid.size > 0)) return point;
    const snap = (value: number, offset: number): number => Math.round((value - offset) / grid.size) * grid.size + offset;
    return { x: snap(point.x, grid.offsetX), y: snap(point.y, grid.offsetY) };
  }

  private closeDraft(): void {
    // El segundo clic de un doble clic cae sobre la esquina que puso el primero.
    const corners = this.draft.filter((p, i) => i === 0 || p.x !== this.draft[i - 1]!.x || p.y !== this.draft[i - 1]!.y);
    this.draft = [];
    if (corners.length >= 3) this.apply(areaOf([corners]));
    this.draw();
  }

  private placeDoor(a: Point, b: Point): void {
    const state = this.deps.store.getState();
    const reach = Math.min(wallEndReach(this.zoom), state.grid.size / 4);
    const { remove, add } = roomDoor(a, b, wallList(segmentsOf(state.walls)), reach, 'door');
    this.deps.editWalls(remove, add);
  }

  /** Excava `area` o la rellena, como una sola edición de los muros. */
  private apply(area: RoomArea): void {
    if (area.length === 0) return;
    const walls = segmentsOf(this.deps.store.getState().walls);
    const chain = `room_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const { remove, add } = (this.filling ? filledWalls : carvedWalls)(area, wallList(walls), wallSpaces(walls), chain);
    if (remove.length === 0 && add.length === 0) return;
    this.deps.editWalls(remove, add);
  }

  /** Oscurece la roca: todo el mapa menos el piso de las salas. Solo se redibuja si cambiaron las salas o el tamaño del mapa. */
  private drawShade(): void {
    const bounds = this.active ? this.deps.bounds() : null;
    if (!bounds) {
      if (this.shaded) {
        this.rock.clear();
        this.floor.clear();
        this.shaded = null;
      }
      return;
    }
    const spaces = wallSpaces(segmentsOf(this.deps.store.getState().walls));
    if (this.shaded && this.shaded.spaces === spaces && this.shaded.width === bounds.width && this.shaded.height === bounds.height) return;
    this.shaded = { spaces, width: bounds.width, height: bounds.height };
    this.rock.clear().rect(0, 0, bounds.width, bounds.height).fill({ color: 0x000000, alpha: ROCK_ALPHA });
    this.floor.clear();
    for (const space of spaces) {
      for (const { outline, holes } of outlinesWithHoles(space)) fillWithHoles(this.floor, ringPoints(outline), holes.map(ringPoints), { color: 0xffffff });
    }
  }

  private readonly draw = (): void => {
    if (this.view.destroyed) return;
    this.drawShade();
    this.area.clear();
    this.preview.clear();
    this.cursor.hide();
    if (!this.active) return;
    const line = 1 / this.zoom;
    const color = this.filling ? STROKE_COLORS.erase : STROKE_COLORS.paint;
    const { pointer, draft, stroke } = this;
    if (this.door && pointer) this.preview.moveTo(this.door.x, this.door.y).lineTo(pointer.x, pointer.y).stroke({ width: 4 * line, color: DOOR_COLOR });
    if (draft.length > 0) {
      const points = pointer ? [...draft, pointer] : draft;
      this.preview.poly(points.flatMap((p) => [p.x, p.y]), false).stroke({ width: 2 * line, color });
      for (const p of draft) this.preview.circle(p.x, p.y, 4 * line).fill({ color });
    }
    if (stroke.active) {
      const drawn = stroke.shape();
      if (drawn?.type === 'brush') for (const ring of this.brushOutline.of(drawn)) this.preview.poly(ringPoints(ring), true).stroke({ width: 2 * line, color });
      else drawStrokeArea(this.area, stroke, color, 2 * line);
    }
    if (this.choice.action !== 'door' && this.choice.shape === 'brush' && pointer) {
      this.cursor.setBrushRadius(this.brushSize);
      this.cursor.updatePosition(pointer.x, pointer.y);
      this.cursor.show(this.filling);
    }
  };
}
