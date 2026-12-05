import { Graphics, type Application, type FederatedPointerEvent } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import { GENERIC_LIGHT_PRESETS } from '../atlas/gameSystems/lightPresets/generic';
import { placeDoor, splitWall } from '../atlas/pixi/lighting/wallEdits';
import { endsAt, snapToWallEnd, wallEndNear, wallEndReach, type WallEnd } from '../atlas/pixi/lighting/wallEnds';
import { beginHistoryTransaction, endHistoryTransaction } from '../atlas/stores/history';
import { WallTool } from '../atlas/tools/WallTool';
import type { WallInput, WallType } from '../atlas/types/wallTypes';
import { EventEmitter } from '../atlas/utils/typedEmitter';
import type { FogLayer } from './FogLayer';
import { FogTool, type FogChoice } from './FogTool';
import type { ExploredBrushOptions, ExploredEdit } from '../atlas/lighting/exploredEdits';
import { ExploredBrush } from '../atlas/pixi/lighting/ExploredBrush';
import type { AtlasStore } from './atlasStore';
import { DEFAULT_ROOM_CHOICE, RoomTool, type RoomChoice } from './RoomTool';
import type { MapLight, MapWall, SceneStore } from './sceneStore';
import { segmentsOf } from './wallSegments';

/** Lo que hace el puntero sobre el mapa. */
/** Qué hace un trazo sobre lo explorado (revelar u olvidar), con qué forma y con qué pincel. */
export type MemoryChoice = ExploredBrushOptions;

export type SceneTool = 'move' | 'wall' | 'room' | 'light' | 'fog' | 'memory' | 'measure';

/** Distancia en píxeles de pantalla dentro de la cual el puntero toma una luz, una pared o una puerta. */
const GRAB_PX = 12;
/** Lo mismo para seleccionar una pared (más justo, como en Atlas) y cuánto debe viajar un extremo apretado para que sea un arrastre. */
const WALL_HIT_PX = 6;
const DRAG_THRESHOLD_PX = 3;
const PREVIEW_COLOR = 0xffffff;
const DOOR_PREVIEW_COLOR = 0xd9a441;

/** Lo que una luz nueva toma del tipo elegido. */
export type LightLook = Omit<MapLight, 'id' | 'x' | 'y'>;

/**
 * Los tipos de luz que se pueden poner: los genéricos de Atlas (vela, antorcha, linterna, luz
 * mágica), con sus radios en celdas. La oscuridad mágica queda afuera hasta que una luz pueda guardarla.
 */
export const LIGHT_KINDS: Readonly<Record<string, LightLook>> = Object.fromEntries(
  GENERIC_LIGHT_PRESETS.filter((preset) => !preset.darkness).map((preset) => [
    preset.id,
    { bright: preset.bright, dim: preset.dim, color: preset.color, intensity: preset.intensity ?? 1, animation: preset.animation },
  ]),
);

export interface SceneToolsDeps {
  app: Application;
  viewport: Viewport;
  store: SceneStore;
  /** Dónde se dibuja lo que todavía no está puesto: el tramo de pared hasta el puntero, la puerta que un clic pondría. */
  preview: Graphics;
  /** Si quien mira puede editar la escena. */
  canEdit(): boolean;
  /** Los tokens se pueden tomar con el puntero (solo con la herramienta de mover). */
  setTokensInteractive(on: boolean): void;
  /** El tamaño del mapa. */
  bounds(): { width: number; height: number } | null;
  /** Dónde se dibuja la niebla. */
  fogLayer: FogLayer;
  /** Quien mira lo hace como jugador. */
  playerView(): boolean;
  /** Un clic de la niebla por sala cayó donde los muros no cierran ninguna. */
  onRoomOpen(): void;
  /** La regla toma el puntero o lo deja (lo suyo lo escucha ella misma, como en Atlas). */
  setMeasuring(on: boolean): void;
  /** Escape con la regla: deja la medición en curso. Devuelve si había una. */
  cancelMeasuring(): boolean;
  /** Nuestra escena como el estado de Atlas: lo leen las piezas de Atlas traídas enteras. */
  atlas: AtlasStore;
  /** Aplica un trazo a lo explorado. Devuelve si cambió algo. */
  editExplored(edit: ExploredEdit): boolean;
  requestRender(): void;
  /** Cambió lo seleccionado: quien dibuja las paredes y las luces lo resalta. */
  onSelection(walls: ReadonlySet<string>, lights: ReadonlySet<string>): void;
}

interface Point { x: number; y: number }
interface SegmentEvent { p1: Point; p2: Point; type: WallType }

/** Una unión tomada con el puntero: todos los extremos de pared que hay ahí se mueven juntos (`WallInteraction` de Atlas). */
interface JointDrag {
  joint: Point;
  pressedAt: Point;
  ends: WallEnd[];
  /** Los otros extremos de esas paredes, que se quedan donde están. */
  farEnds: Point[];
  moved: boolean;
  /** Apretada sin sumar a la selección: soltarla en el lugar es un clic sobre la unión. */
  plain: boolean;
}

function distanceToSegment(point: Point, wall: MapWall): number {
  const dx = wall.x2 - wall.x1;
  const dy = wall.y2 - wall.y1;
  const lengthSquared = dx * dx + dy * dy;
  const along = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - wall.x1) * dx + (point.y - wall.y1) * dy) / lengthSquared));
  return Math.hypot(point.x - (wall.x1 + dx * along), point.y - (wall.y1 + dy * along));
}

function toWall(piece: WallInput): MapWall {
  return {
    id: crypto.randomUUID(),
    x1: piece.p1.x,
    y1: piece.p1.y,
    x2: piece.p2.x,
    y2: piece.p2.y,
    type: piece.type === 'solid' ? 'solid' : 'door',
  };
}

/**
 * Las herramientas del narrador sobre el mapa, con el comportamiento del editor de Atlas
 * (`pixi/lighting/WallEditor.ts`), del que usan la misma lógica (`WallTool`, `wallEnds`, `wallEdits`):
 *
 * - Pared: un clic pone una esquina y el siguiente la pared; con Mayús la cadena sigue de esquina
 *   en esquina. Doble clic la termina y Escape la deja. Una esquina cae sobre el extremo de una
 *   pared cercana; con Alt, donde está el puntero. No se ajusta a la grilla.
 * - Salas: excavar, rellenar y arrastrar puertas (`RoomTool`). En el modo puerta, además, un clic
 *   sobre una pared pone una puerta de una celda de ancho que la parte a sus lados.
 * - Niebla: tapar y destapar partes del mapa (`FogTool`).
 * - Zonas exploradas: revelar u olvidar lo que los jugadores ya vieron (`ExploredBrush` de Atlas, entero).
 * - Luz: un clic la pone; arrastrada, se mueve.
 * - Selección, con las herramientas de pared y de luz (`pixi/vision/WallInteraction.ts`): un clic sobre
 *   una pared o una luz la selecciona, con Ctrl se suma o se quita; el extremo de una pared se arrastra
 *   con todas las que se unen ahí; Mayús sobre una pared la parte y sobre un extremo sigue desde él;
 *   Suprimir borra lo seleccionado y Escape lo suelta.
 * - Con la herramienta de mover, un clic sobre una puerta la abre o la cierra.
 *
 * Mientras se edita, el botón izquierdo es de la herramienta y el mapa se desplaza con el derecho o el del medio.
 */
export class SceneTools {
  private current: SceneTool = 'move';
  private readonly events = new EventEmitter();
  private readonly wallTool = new WallTool(this.events);
  /** La esquina desde la que sale el tramo que se está por poner. */
  private anchor: Point | null = null;
  /** Las paredes que puso la cadena en curso: Escape las quita. */
  private chainWalls: string[] = [];
  private movingLight: string | null = null;
  /** El tipo de luz que pone un clic. */
  private lightKind = 'torch';
  private roomChoice: RoomChoice = DEFAULT_ROOM_CHOICE;
  private selectedWalls = new Set<string>();
  private selectedLights = new Set<string>();
  private drag: JointDrag | null = null;
  /** El modo salas; va dentro del mapa, debajo de las paredes. */
  readonly rooms: RoomTool;
  /** La herramienta de niebla; sus marcas van dentro del mapa, encima de todo. */
  readonly fog: FogTool;
  /** El modo de zonas exploradas: el pincel de Atlas, tal cual. */
  readonly memory: ExploredBrush;

  constructor(private readonly deps: SceneToolsDeps) {
    const { stage } = deps.app;
    this.memory = new ExploredBrush({
      viewport: deps.viewport,
      canvas: deps.app.canvas,
      store: deps.atlas.store,
      eventBus: this.events,
      bounds: deps.bounds,
      edit: deps.editExplored,
      // Su capa se ve solo con el modo abierto, como en Atlas (`LightingModes.layers`).
      onActiveChange: () => {
        this.memory.view.visible = this.memory.active;
        this.memory.afterVisibilityChange();
        deps.requestRender();
      },
      // Deshacer con la capa cerrada: Atlas le avisa al narrador; todavía no tenemos dónde.
      announce: () => undefined,
    });
    this.fog = new FogTool({
      viewport: deps.viewport,
      store: deps.store,
      layer: deps.fogLayer,
      mapRect: () => {
        const bounds = deps.bounds();
        return bounds && { x: 0, y: 0, ...bounds };
      },
      playerView: deps.playerView,
      onRoomOpen: deps.onRoomOpen,
    });
    this.rooms = new RoomTool({
      viewport: deps.viewport,
      store: deps.store,
      bounds: deps.bounds,
      editWalls: (remove, add) => deps.store.getState().editWalls(remove, add.map(toWall)),
    });
    stage.eventMode = 'static';
    stage.hitArea = deps.app.screen;
    stage.on('pointerdown', this.onDown);
    stage.on('pointermove', this.onMove);
    stage.on('pointerup', this.onUp);
    stage.on('pointerupoutside', this.onUp);
    stage.on('pointertap', this.onTap);
    deps.app.canvas.addEventListener('dblclick', this.onDoubleClick);
    deps.app.canvas.addEventListener('pointerleave', this.onLeave);

    this.events.on('wall-chain-start', (point: Point) => {
      this.anchor = point;
      this.chainWalls = [];
    });
    this.events.on('wall-segment-created', ({ p1, p2, type }: SegmentEvent) => {
      const wall = toWall({ type, p1, p2 });
      this.deps.store.getState().putWall(wall);
      this.chainWalls.push(wall.id);
      this.anchor = p2;
    });
    this.events.on('wall-chain-finish', () => this.endChain());
    this.events.on('wall-drawing-cancelled', () => {
      const state = this.deps.store.getState();
      for (const id of this.chainWalls) state.removeWall(id);
      this.endChain();
    });
  }

  get tool(): SceneTool {
    return this.current;
  }

  setTool(tool: SceneTool): void {
    if (tool !== 'move' && !this.deps.canEdit()) tool = 'move';
    // Lo que la cadena ya puso queda, como al dejar la herramienta en Atlas con paredes ya puestas.
    this.wallTool.finishChain();
    this.releaseLight();
    this.deps.preview.clear();
    this.current = tool;
    this.rooms.setActive(tool === 'room');
    this.fog.setActive(tool === 'fog');
    // El modo de zonas exploradas es, como en Atlas, un modo de la herramienta de iluminación: su pincel lo escucha.
    this.wallTool.setSubMode(tool === 'memory' ? 'explored-memory' : 'draw');
    this.deps.setMeasuring(tool === 'measure');
    if (this.drag?.moved) endHistoryTransaction(this.deps.store);
    this.drag = null;
    if (tool === 'move' || tool === 'room' || tool === 'fog' || tool === 'memory' || tool === 'measure') this.clearSelection();
    const editing = tool !== 'move';
    this.deps.viewport.drag({ mouseButtons: editing ? 'middle-right' : 'all' });
    this.deps.setTokensInteractive(!editing);
    this.deps.app.canvas.style.cursor = editing ? 'crosshair' : '';
  }

  /** Elige el tipo de las luces que se pongan de acá en más; uno que no existe no cambia nada. */
  setLightKind(kind: string): void {
    if (LIGHT_KINDS[kind]) this.lightKind = kind;
  }

  /** Qué hace el modo salas y con qué forma. */
  setRoomChoice(choice: RoomChoice): void {
    this.roomChoice = choice;
    this.rooms.setChoice(choice);
    this.deps.preview.clear();
  }

  /** Qué hace la herramienta de niebla y con qué forma. */
  setFogChoice(choice: FogChoice): void {
    this.fog.setChoice(choice);
  }

  /** Qué hace el modo de zonas exploradas y con qué forma. */
  setMemoryChoice(choice: MemoryChoice): void {
    this.deps.atlas.setExploredBrush(choice);
  }

  /** Enter: cierra la forma que se está trazando punto a punto. Devuelve si había una. */
  confirm(): boolean {
    if (this.current === 'fog') return this.fog.closeShape();
    return this.current === 'room' && this.rooms.closeShape();
  }

  /** Escape: deja la cadena o la sala que se está trazando. Devuelve si había algo que dejar. */
  cancel(): boolean {
    this.releaseLight();
    if (this.rooms.cancel() || this.fog.cancel() || this.memory.handleEscape() || this.deps.cancelMeasuring()) return true;
    if (!this.wallTool.isCurrentlyDrawing() && this.hasSelection) {
      this.clearSelection();
      return true;
    }
    if (!this.wallTool.isCurrentlyDrawing()) return false;
    this.wallTool.cancelDrawing();
    return true;
  }

  destroy(): void {
    const { stage } = this.deps.app;
    stage.off('pointerdown', this.onDown);
    stage.off('pointermove', this.onMove);
    stage.off('pointerup', this.onUp);
    stage.off('pointerupoutside', this.onUp);
    stage.off('pointertap', this.onTap);
    this.deps.app.canvas.removeEventListener('dblclick', this.onDoubleClick);
    this.deps.app.canvas.removeEventListener('pointerleave', this.onLeave);
    this.events.removeAllListeners();
    this.rooms.destroy();
    this.fog.destroy();
    this.memory.destroy();
  }

  private get hasSelection(): boolean {
    return this.selectedWalls.size > 0 || this.selectedLights.size > 0;
  }

  private showSelection(): void {
    this.deps.onSelection(new Set(this.selectedWalls), new Set(this.selectedLights));
  }

  private clearSelection(): void {
    if (!this.hasSelection) return;
    this.selectedWalls.clear();
    this.selectedLights.clear();
    this.showSelection();
  }

  /** Selecciona `id` en `set`; con `add` lo suma o lo quita, sin él reemplaza toda la selección. */
  private select(set: Set<string>, id: string, add: boolean): void {
    if (add) {
      if (!set.delete(id)) set.add(id);
    } else {
      this.selectedWalls.clear();
      this.selectedLights.clear();
      set.add(id);
    }
    this.showSelection();
  }

  /** Suprimir: borra las paredes y las luces seleccionadas. Devuelve si había algo. */
  deleteSelection(): boolean {
    if (!this.hasSelection) return false;
    const state = this.deps.store.getState();
    state.editWalls([...this.selectedWalls].filter((id) => state.walls[id]), []);
    for (const id of this.selectedLights) state.removeLight(id);
    this.clearSelection();
    return true;
  }

  /** El extremo de pared bajo el puntero. */
  private vertexAt(point: Point): { wall: MapWall; at: Point } | null {
    const reach = GRAB_PX / this.zoom;
    let nearest: { wall: MapWall; at: Point } | null = null;
    let nearestDistance = reach;
    for (const wall of Object.values(this.deps.store.getState().walls)) {
      for (const at of [{ x: wall.x1, y: wall.y1 }, { x: wall.x2, y: wall.y2 }]) {
        const distance = Math.hypot(at.x - point.x, at.y - point.y);
        if (distance <= nearestDistance) {
          nearest = { wall, at };
          nearestDistance = distance;
        }
      }
    }
    return nearest;
  }

  /**
   * Un clic sobre lo que ya está puesto: toma el extremo de una pared para arrastrarlo, o selecciona
   * la pared (y si es una puerta, un clic sin Ctrl la abre o la cierra). Sobre nada, suelta la
   * selección salvo con Ctrl. Devuelve si había algo.
   */
  private pressWalls(point: Point, add: boolean): boolean {
    const state = this.deps.store.getState();
    const vertex = this.vertexAt(point);
    if (vertex) {
      if (add || !this.selectedWalls.has(vertex.wall.id)) this.select(this.selectedWalls, vertex.wall.id, add);
      const segments = segmentsOf(state.walls);
      const ends = endsAt(vertex.at, segments);
      const farEnds = ends.flatMap((end) => segments[end.wallId]?.[end.end === 'p1' ? 'p2' : 'p1'] ?? []);
      this.drag = { joint: vertex.at, pressedAt: point, ends, farEnds, moved: false, plain: !add };
      return true;
    }
    const wall = this.wallAt(point, undefined, WALL_HIT_PX);
    if (wall) {
      this.select(this.selectedWalls, wall.id, add);
      if (!add && wall.type === 'door') state.putWall({ ...wall, open: !wall.open });
      return true;
    }
    if (!add) this.clearSelection();
    return false;
  }

  /** La unión tomada sigue al puntero y cae sobre el extremo de otra pared cercana, salvo con Alt. */
  private dragJoint(event: FederatedPointerEvent): void {
    const drag = this.drag;
    if (!drag) return;
    const point = this.world(event);
    if (!drag.moved && Math.hypot(point.x - drag.pressedAt.x, point.y - drag.pressedAt.y) < DRAG_THRESHOLD_PX / this.zoom) return;
    // Cada movimiento escribe la escena; la transacción los junta en un solo paso de deshacer.
    if (!drag.moved) beginHistoryTransaction(this.deps.store);
    drag.moved = true;
    const state = this.deps.store.getState();
    // Nunca sobre el otro extremo de una pared que se mueve con ella: la dejaría sin largo.
    const to = event.altKey ? point : snapToWallEnd(point, segmentsOf(state.walls), this.zoom, { skip: new Set(drag.ends.map((end) => end.wallId)), avoid: drag.farEnds });
    const moved: MapWall[] = [];
    for (const end of drag.ends) {
      const wall = moved.find((other) => other.id === end.wallId) ?? state.walls[end.wallId];
      if (!wall) continue;
      const next = end.end === 'p1' ? { ...wall, x1: to.x, y1: to.y } : { ...wall, x2: to.x, y2: to.y };
      const index = moved.findIndex((other) => other.id === next.id);
      if (index >= 0) moved[index] = next;
      else moved.push(next);
    }
    state.editWalls([], moved);
  }

  /** Toma una luz con el puntero: lo que se mueva hasta soltarla es un solo paso de deshacer. */
  private holdLight(id: string): void {
    this.releaseLight();
    this.movingLight = id;
    beginHistoryTransaction(this.deps.store);
  }

  private releaseLight(): void {
    if (!this.movingLight) return;
    this.movingLight = null;
    endHistoryTransaction(this.deps.store);
  }

  private endChain(): void {
    this.anchor = null;
    this.chainWalls = [];
    this.deps.preview.clear();
  }

  private get zoom(): number {
    return this.deps.viewport.scale.x;
  }

  private world(event: FederatedPointerEvent): Point {
    const point = this.deps.viewport.toWorld(event.global);
    return { x: point.x, y: point.y };
  }

  /** La esquina que pone el puntero: el extremo de pared cercano, o donde está con Alt. */
  private corner(event: FederatedPointerEvent): { at: Point; onEnd: boolean } {
    const point = this.world(event);
    if (event.altKey) return { at: point, onEnd: false };
    const chain = this.wallTool.getCurrentChain();
    const end = wallEndNear(point, segmentsOf(this.deps.store.getState().walls), this.zoom, { also: chain.slice(0, 1) });
    return { at: end ?? point, onEnd: end !== null };
  }

  private lightAt(point: Point): MapLight | null {
    const grab = GRAB_PX / this.zoom;
    return Object.values(this.deps.store.getState().lights).find((light) => Math.hypot(light.x - point.x, light.y - point.y) <= grab) ?? null;
  }

  private wallAt(point: Point, only?: MapWall['type'], reachPx = GRAB_PX): MapWall | null {
    let nearest: MapWall | null = null;
    let nearestDistance = reachPx / this.zoom;
    for (const wall of Object.values(this.deps.store.getState().walls)) {
      if (only && wall.type !== only) continue;
      const distance = distanceToSegment(point, wall);
      if (distance <= nearestDistance) {
        nearest = wall;
        nearestDistance = distance;
      }
    }
    return nearest;
  }

  /** La pared sobre la que está el puntero partida con una puerta de una celda de ancho en ese punto (`placeDoor` de Atlas). */
  private doorAt(point: Point): { wall: MapWall; pieces: WallInput[] } | null {
    const wall = this.wallAt(point, 'solid');
    if (!wall) return null;
    const state = this.deps.store.getState();
    const segment = segmentsOf(state.walls)[wall.id];
    return segment ? { wall, pieces: placeDoor(segment, point, state.grid.size, 'door') } : null;
  }

  private placeCorner(event: FederatedPointerEvent): void {
    const { at } = this.corner(event);
    const chain = this.wallTool.getCurrentChain();
    const same = (other: Point | undefined): boolean => !!other && other.x === at.x && other.y === at.y;
    if (same(chain[chain.length - 1])) return;
    // Con Mayús la cadena sigue, salvo que este clic la cierre sobre su primera esquina.
    this.wallTool.addVertex(at.x, at.y, event.shiftKey && !same(chain[0]));
  }

  private readonly onDown = (event: FederatedPointerEvent): void => {
    if (event.button !== 0 || this.current === 'move' || this.current === 'measure') return;
    const state = this.deps.store.getState();
    const point = this.world(event);
    if (this.current === 'room') {
      this.rooms.pointerDown(point, event);
      return;
    }
    if (this.current === 'fog') {
      this.fog.pointerDown(point, event.global, event);
      return;
    }
    if (this.current === 'memory') {
      this.memory.pointerDown(point);
      return;
    }
    const add = event.ctrlKey || event.metaKey;
    const drawsWalls = this.current === 'wall';
    // Una cadena en curso se queda con cada clic, también sobre una pared o su extremo: ahí es donde se une a ellas.
    if (drawsWalls && this.wallTool.isCurrentlyDrawing() && !add) {
      this.placeCorner(event);
      this.drawPreview(event);
      return;
    }
    if (drawsWalls && event.shiftKey && !add) {
      // Mayús sobre un extremo sigue desde él; sobre una pared, la parte ahí.
      const vertex = this.vertexAt(point);
      if (vertex) {
        this.wallTool.continueFromEndpoint(vertex.at.x, vertex.at.y);
        return;
      }
      const wall = this.wallAt(point, undefined, WALL_HIT_PX);
      const halves = wall && splitWall(segmentsOf(state.walls)[wall.id]!, point);
      if (wall && halves) {
        state.editWalls([wall.id], halves.map((half) => ({ ...toWall(half), ...(wall.type === 'door' && { open: wall.open }) })));
        return;
      }
    }
    // La marca de una luz toma el puntero antes que las paredes, salvo sobre el extremo de una.
    const light = this.vertexAt(point) ? null : this.lightAt(point);
    if (light) {
      if (add || !this.selectedLights.has(light.id)) this.select(this.selectedLights, light.id, add);
      if (!add) this.holdLight(light.id);
      return;
    }
    if ((!event.shiftKey || add) && this.pressWalls(point, add)) {
      this.deps.preview.clear();
      return;
    }
    if (this.current === 'light') {
      const placed = { id: crypto.randomUUID(), ...LIGHT_KINDS[this.lightKind]!, x: point.x, y: point.y };
      // Ponerla y acomodarla arrastrando es un solo paso.
      this.holdLight(placed.id);
      state.putLight(placed);
      return;
    }
    this.placeCorner(event);
    this.drawPreview(event);
  };

  private readonly onMove = (event: FederatedPointerEvent): void => {
    if (this.current === 'measure') return;
    if (this.current === 'fog') {
      this.fog.pointerMove(this.world(event), event.global, event);
      return;
    }
    if (this.current === 'memory') {
      this.memory.pointerMove(this.world(event));
      return;
    }
    if (this.current === 'room') {
      this.rooms.pointerMove(this.world(event), event);
      // Sin puerta en curso, se muestra la que un clic pondría sobre la pared bajo el puntero.
      if (this.roomChoice.action === 'door' && !this.rooms.busy) this.drawPreview(event);
      else this.deps.preview.clear();
      return;
    }
    if (this.drag) {
      this.dragJoint(event);
      return;
    }
    if (this.current === 'wall' && !this.movingLight) {
      this.drawPreview(event);
      return;
    }
    if (this.movingLight) {
      const state = this.deps.store.getState();
      const light = state.lights[this.movingLight];
      const point = this.world(event);
      if (light) state.putLight({ ...light, x: point.x, y: point.y });
    }
  };

  private drawPreview(event: FederatedPointerEvent): void {
    const { preview } = this.deps;
    preview.clear();
    const line = 2 / this.zoom;
    if (this.current === 'room') {
      const door = this.doorAt(this.world(event))?.pieces.find((piece) => piece.type === 'door');
      if (door) preview.moveTo(door.p1.x, door.p1.y).lineTo(door.p2.x, door.p2.y).stroke({ width: line * 3, color: DOOR_PREVIEW_COLOR, alpha: 0.9, cap: 'round' });
      return;
    }
    const { at, onEnd } = this.corner(event);
    if (this.anchor) preview.moveTo(this.anchor.x, this.anchor.y).lineTo(at.x, at.y).stroke({ width: line, color: PREVIEW_COLOR, alpha: 0.9 });
    // El anillo avisa que la esquina va a caer sobre el extremo de una pared.
    if (onEnd) preview.circle(at.x, at.y, wallEndReach(this.zoom) * 0.6).stroke({ width: line, color: PREVIEW_COLOR, alpha: 0.9 });
  }

  private readonly onUp = (event: FederatedPointerEvent): void => {
    if (this.current === 'measure') return;
    if (this.current === 'fog') {
      this.fog.pointerUp();
      return;
    }
    if (this.current === 'memory') {
      this.memory.pointerUp();
      return;
    }
    this.releaseLight();
    const drag = this.drag;
    this.drag = null;
    if (drag?.moved) endHistoryTransaction(this.deps.store);
    // Un clic sobre una unión, sin arrastrarla, empieza una pared desde ella.
    if (drag && !drag.moved && drag.plain && this.current === 'wall' && !this.wallTool.isCurrentlyDrawing()) {
      this.clearSelection();
      this.wallTool.continueFromEndpoint(drag.joint.x, drag.joint.y);
    }
    if (this.current !== 'room' || this.rooms.pointerUp() !== 'door-click') return;
    const door = this.doorAt(this.world(event));
    if (!door) return;
    this.deps.store.getState().editWalls([door.wall.id], door.pieces.map(toWall));
    this.deps.preview.clear();
  };

  /** Un doble clic termina la cadena que se está trazando. */
  private readonly onDoubleClick = (): void => {
    if (this.current === 'wall') this.wallTool.finishChain();
    else if (this.current === 'room') this.rooms.closeShape();
    else if (this.current === 'fog') this.fog.closeShape();
  };

  private readonly onLeave = (): void => {
    this.fog.pointerLeft();
    this.memory.pointerLeft();
  };

  /** Con la herramienta de mover, un clic del narrador sobre una puerta la abre o la cierra. */
  private readonly onTap = (event: FederatedPointerEvent): void => {
    if (this.current !== 'move' || event.button !== 0 || !this.deps.canEdit()) return;
    const door = this.wallAt(this.world(event), 'door');
    if (door) this.deps.store.getState().putWall({ ...door, open: !door.open });
  };
}
