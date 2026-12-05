import { Graphics, type Application, type FederatedPointerEvent } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import { GENERIC_LIGHT_PRESETS } from '../atlas/gameSystems/lightPresets/generic';
import { placeDoor } from '../atlas/pixi/lighting/wallEdits';
import { wallEndNear, wallEndReach } from '../atlas/pixi/lighting/wallEnds';
import { WallTool } from '../atlas/tools/WallTool';
import type { WallInput, WallType } from '../atlas/types/wallTypes';
import { EventEmitter } from '../atlas/utils/typedEmitter';
import { DEFAULT_ROOM_CHOICE, RoomTool, type RoomChoice } from './RoomTool';
import type { MapLight, MapWall, SceneStore } from './sceneStore';
import { segmentsOf } from './wallSegments';

/** Lo que hace el puntero sobre el mapa. */
export type SceneTool = 'move' | 'wall' | 'room' | 'light' | 'erase';

/** Distancia en píxeles de pantalla dentro de la cual el puntero toma una luz, una pared o una puerta. */
const GRAB_PX = 12;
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
}

interface Point { x: number; y: number }
interface SegmentEvent { p1: Point; p2: Point; type: WallType }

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
 * - Luz: un clic la pone; arrastrada, se mueve.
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
  /** El modo salas; va dentro del mapa, debajo de las paredes. */
  readonly rooms: RoomTool;

  constructor(private readonly deps: SceneToolsDeps) {
    const { stage } = deps.app;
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
    this.movingLight = null;
    this.deps.preview.clear();
    this.current = tool;
    this.rooms.setActive(tool === 'room');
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

  /** Enter: cierra la sala que se está trazando punto a punto. Devuelve si había una. */
  confirm(): boolean {
    return this.current === 'room' && this.rooms.closeShape();
  }

  /** Escape: deja la cadena o la sala que se está trazando. Devuelve si había algo que dejar. */
  cancel(): boolean {
    this.movingLight = null;
    if (this.rooms.cancel()) return true;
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
    this.events.removeAllListeners();
    this.rooms.destroy();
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

  private wallAt(point: Point, only?: MapWall['type']): MapWall | null {
    let nearest: MapWall | null = null;
    let nearestDistance = GRAB_PX / this.zoom;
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
    if (event.button !== 0 || this.current === 'move') return;
    const state = this.deps.store.getState();
    const point = this.world(event);
    if (this.current === 'wall') {
      this.placeCorner(event);
      this.drawPreview(event);
      return;
    }
    if (this.current === 'room') {
      this.rooms.pointerDown(point, event);
      return;
    }
    if (this.current === 'light') {
      const light = this.lightAt(point) ?? { id: crypto.randomUUID(), ...LIGHT_KINDS[this.lightKind]!, x: point.x, y: point.y };
      state.putLight(light);
      this.movingLight = light.id;
      return;
    }
    const light = this.lightAt(point);
    if (light) {
      state.removeLight(light.id);
      return;
    }
    const wall = this.wallAt(point);
    if (wall) state.removeWall(wall.id);
  };

  private readonly onMove = (event: FederatedPointerEvent): void => {
    if (this.current === 'room') {
      this.rooms.pointerMove(this.world(event), event);
      // Sin puerta en curso, se muestra la que un clic pondría sobre la pared bajo el puntero.
      if (this.roomChoice.action === 'door' && !this.rooms.busy) this.drawPreview(event);
      else this.deps.preview.clear();
      return;
    }
    if (this.current === 'wall') {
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
    this.movingLight = null;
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
  };

  /** Con la herramienta de mover, un clic del narrador sobre una puerta la abre o la cierra. */
  private readonly onTap = (event: FederatedPointerEvent): void => {
    if (this.current !== 'move' || event.button !== 0 || !this.deps.canEdit()) return;
    const door = this.wallAt(this.world(event), 'door');
    if (door) this.deps.store.getState().putWall({ ...door, open: !door.open });
  };
}
