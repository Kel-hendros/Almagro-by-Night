import { Graphics, type Application, type Container, type FederatedPointerEvent } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import type { ExploredBrushOptions, ExploredEdit } from '../atlas/lighting/exploredEdits';
import { DoorIcons } from '../atlas/pixi/lighting/DoorIcons';
import { ExploredBrush } from '../atlas/pixi/lighting/ExploredBrush';
import { followLightingTool } from '../atlas/pixi/lighting/followLightingTool';
import { LightInteraction } from '../atlas/pixi/lighting/LightInteraction';
import { LightMarkers } from '../atlas/pixi/lighting/LightMarkers';
import { LightRangeRings } from '../atlas/pixi/lighting/LightRangeRings';
import { WallEditor } from '../atlas/pixi/lighting/WallEditor';
import { placeDoor } from '../atlas/pixi/lighting/wallEdits';
import type { WallInput, WallSegment } from '../atlas/types/wallTypes';
import { EventEmitter } from '../atlas/utils/typedEmitter';
import type { AtlasStore } from './atlasStore';
import type { FogLayer } from './FogLayer';
import { FogTool, type FogChoice } from './FogTool';
import { DEFAULT_ROOM_CHOICE, RoomTool, type RoomChoice } from './RoomTool';
import type { SceneStore } from './sceneStore';

/** Qué hace un trazo sobre lo explorado (revelar u olvidar), con qué forma y con qué pincel. */
export type MemoryChoice = ExploredBrushOptions;

/** Lo que hace el puntero sobre el mapa. */
export type SceneTool = 'move' | 'wall' | 'room' | 'light' | 'fog' | 'memory' | 'measure';

/** Distancia en píxeles de pantalla dentro de la cual el modo salas toma una pared para ponerle una puerta. */
const GRAB_PX = 12;
const DOOR_PREVIEW_COLOR = 0xd9a441;

export interface SceneToolsDeps {
  app: Application;
  viewport: Viewport;
  store: SceneStore;
  /** Nuestra escena como el estado de Atlas: lo leen y lo escriben las piezas de Atlas traídas enteras. */
  atlas: AtlasStore;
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
  /** Aplica un trazo a lo explorado. Devuelve si cambió algo. */
  editExplored(edit: ExploredEdit): boolean;
  requestRender(): void;
}

interface Point { x: number; y: number }

function distanceToSegment(point: Point, wall: WallSegment): number {
  const dx = wall.p2.x - wall.p1.x;
  const dy = wall.p2.y - wall.p1.y;
  const lengthSquared = dx * dx + dy * dy;
  const along = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - wall.p1.x) * dx + (point.y - wall.p1.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (wall.p1.x + dx * along), point.y - (wall.p1.y + dy * along));
}

/** El puntero cayó sobre un token. */
function onToken(event: FederatedPointerEvent): boolean {
  for (let node: Container | null | undefined = event.target as Container | null; node; node = node.parent) {
    if (node.label === 'tokenContainer') return true;
  }
  return false;
}

/**
 * Las herramientas del narrador sobre el mapa. Los muros y las luces son los directores de Atlas,
 * traídos enteros; acá solo se les reparte el puntero, como hace `pixi/lighting/lightingPointer.ts`
 * de Atlas (que no se puede traer: arrastra toda su aplicación):
 *
 * - Muros (`WallEditor`, con su dibujo `WallRenderer`): dibujar en cadena, seleccionar, arrastrar
 *   uniones, partir con Mayús, borrar. Con el modo de luces, un clic pone una.
 * - Luces (`LightInteraction`, `LightMarkers`, `LightRangeRings`): su marca se toma con cualquier
 *   herramienta; un clic muestra sus anillos, que se arrastran para cambiarle el alcance.
 * - Puertas (`DoorIcons`): un clic en su ícono la abre o la cierra, con cualquier herramienta.
 * - Zonas exploradas (`ExploredBrush`).
 * - Salas (`RoomTool`) y niebla (`FogTool`), todavía con pegamento nuestro.
 *
 * Qué capa se ve sigue a Atlas (`LightingController.gmLayers`): los muros solo con la herramienta
 * de iluminación; los íconos de puerta con ella o con la iluminación prendida; un jugador, nada.
 *
 * Mientras se edita, el botón izquierdo es de la herramienta y el mapa se desplaza con el derecho o el del medio.
 */
export class SceneTools {
  private current: SceneTool = 'move';
  private readonly events = new EventEmitter();
  private roomChoice: RoomChoice = DEFAULT_ROOM_CHOICE;
  /** La puerta que un clic del modo salas pondría. */
  private readonly doorPreview = new Graphics();
  private readonly cleanups: Array<() => void> = [];
  /** Los muros: el editor de Atlas, con su dibujo. */
  readonly editor: WallEditor;
  private readonly lightMarkers: LightMarkers;
  private readonly rangeRings: LightRangeRings;
  private readonly lights: LightInteraction;
  private readonly doors: DoorIcons;
  /** El modo salas; va dentro del mapa, debajo de las paredes. */
  readonly rooms: RoomTool;
  /** La herramienta de niebla; sus marcas van dentro del mapa, encima de todo. */
  readonly fog: FogTool;
  /** El modo de zonas exploradas: el pincel de Atlas, tal cual. */
  readonly memory: ExploredBrush;

  constructor(private readonly deps: SceneToolsDeps) {
    const { stage } = deps.app;
    const { viewport, atlas } = deps;
    const { store } = atlas;
    this.memory = new ExploredBrush({
      viewport,
      canvas: deps.app.canvas,
      store,
      eventBus: this.events,
      bounds: deps.bounds,
      edit: deps.editExplored,
      onActiveChange: () => this.syncLayers(),
      // Deshacer con la capa cerrada: Atlas le avisa al narrador; todavía no tenemos dónde.
      announce: () => undefined,
    });
    // En el orden en que los arma Atlas (`LightingController`): las marcas, los anillos, el editor, las puertas.
    this.lightMarkers = new LightMarkers(viewport, store);
    this.rangeRings = new LightRangeRings(viewport, store, atlas.measurement);
    this.editor = new WallEditor(viewport, store, this.events, (lightIds) => this.lightMarkers.setSelected(lightIds), atlas.lightPresets);
    this.doors = new DoorIcons(store, deps.app.canvas);
    viewport.addChild(this.doors.view, this.doors.playerView, this.doorPreview);
    this.doorPreview.eventMode = 'none';
    this.lights = new LightInteraction({
      viewport,
      canvas: deps.app.canvas,
      store,
      markers: this.lightMarkers,
      rings: this.rangeRings,
      canMove: () => this.editor.shown,
      movesThings: () => ['select', 'move'].includes(store.getState().activeTool) && deps.canEdit(),
      select: (lightId, add) => this.editor.walls.selectLight(lightId, add),
    });
    this.fog = new FogTool({
      viewport,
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
      viewport,
      store: deps.store,
      bounds: deps.bounds,
      editWalls: (remove, add) => store.getState().editWalls(remove, add),
    });
    stage.eventMode = 'static';
    stage.hitArea = deps.app.screen;
    stage.on('pointerdown', this.onDown);
    stage.on('pointermove', this.onMove);
    stage.on('pointerup', this.onUp);
    stage.on('pointerupoutside', this.onUp);
    deps.app.canvas.addEventListener('dblclick', this.onDoubleClick);
    deps.app.canvas.addEventListener('pointerleave', this.onLeave);
    deps.app.canvas.addEventListener('pointercancel', this.onCancel);

    this.cleanups.push(
      // Lo que la barra elige (modo, forma de dibujar, tipo de luz) llega a los editores como en Atlas.
      followLightingTool(store, this.events),
      store.subscribe((state, previous) => {
        if (state.activeTool !== previous.activeTool || state.lighting.enabled !== previous.lighting.enabled) this.syncLayers();
        // Los directores de Atlas no piden que se dibuje: cualquier cambio de lo que muestran lo pide acá.
        deps.requestRender();
      }),
    );
    viewport.on('zoomed', deps.requestRender);
    this.syncLayers();
  }

  get tool(): SceneTool {
    return this.current;
  }

  setTool(tool: SceneTool): void {
    if (tool !== 'move' && !this.deps.canEdit()) tool = 'move';
    const { atlas } = this.deps;
    this.doorPreview.clear();
    this.current = tool;
    this.rooms.setActive(tool === 'room');
    this.fog.setActive(tool === 'fog');
    // Muros, luces, salas y zonas exploradas son, como en Atlas, modos de la herramienta de iluminación (`wall`).
    if (tool === 'wall') atlas.setLightingTool({ mode: 'draw' });
    else if (tool === 'light') atlas.setLightingTool({ mode: 'place-light' });
    else if (tool === 'room') atlas.setLightingTool({ mode: 'rooms' });
    else if (tool === 'memory') atlas.setLightingTool({ mode: 'explored-memory' });
    atlas.setActiveTool(tool === 'fog' ? 'fog' : tool === 'measure' ? 'measure' : tool === 'move' ? 'move' : 'wall');
    this.deps.setMeasuring(tool === 'measure');
    const editing = tool !== 'move';
    this.deps.viewport.drag({ mouseButtons: editing ? 'middle-right' : 'all' });
    this.deps.setTokensInteractive(!editing);
    this.deps.app.canvas.style.cursor = editing ? 'crosshair' : '';
    this.syncLayers();
  }

  /** Cambió quién mira o qué puede hacer. */
  refresh(): void {
    this.syncLayers();
  }

  /** Elige la luz que pone un clic (`candle`, `torch`, `lantern`, `magical`). */
  setLightKind(kind: string): void {
    if (this.deps.atlas.lightPresets().some((preset) => preset.id === kind)) this.deps.atlas.setLightingTool({ lightPreset: kind });
  }

  /** Qué hace el modo salas y con qué forma. */
  setRoomChoice(choice: RoomChoice): void {
    this.roomChoice = choice;
    this.rooms.setChoice(choice);
    this.doorPreview.clear();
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

  /** Escape: deja lo que se tenía a medio hacer, o suelta lo seleccionado. Devuelve si había algo. */
  cancel(): boolean {
    if (this.lights.dragging) {
      this.lights.cancel();
      return true;
    }
    if (this.rooms.cancel() || this.fog.cancel() || this.memory.handleEscape() || this.deps.cancelMeasuring()) return true;
    if (this.editsWalls && this.editor.handleEscape()) return true;
    const { store } = this.deps.atlas;
    if (store.getState().lightPopover === null) return false;
    store.getState().closeLightPopover();
    return true;
  }

  /** Suprimir: borra las paredes y las luces seleccionadas. Devuelve si había algo. */
  deleteSelection(): boolean {
    if (!this.editsWalls || !this.editor.walls.hasSelection()) return false;
    return this.editor.handleDelete();
  }

  destroy(): void {
    const { stage } = this.deps.app;
    stage.off('pointerdown', this.onDown);
    stage.off('pointermove', this.onMove);
    stage.off('pointerup', this.onUp);
    stage.off('pointerupoutside', this.onUp);
    this.deps.app.canvas.removeEventListener('dblclick', this.onDoubleClick);
    this.deps.app.canvas.removeEventListener('pointerleave', this.onLeave);
    this.deps.app.canvas.removeEventListener('pointercancel', this.onCancel);
    this.deps.viewport.off('zoomed', this.deps.requestRender);
    for (const cleanup of this.cleanups) cleanup();
    this.lights.destroy();
    this.editor.destroy();
    this.lightMarkers.destroy();
    this.rangeRings.destroy();
    this.doors.destroy();
    this.rooms.destroy();
    this.fog.destroy();
    this.memory.destroy();
    this.events.removeAllListeners();
  }

  /** La herramienta en uso es la de muros o la de luces: el editor de Atlas toma el puntero. */
  private get editsWalls(): boolean {
    return this.current === 'wall' || this.current === 'light';
  }

  /** Qué capas se ven, como en Atlas (`LightingController.gmLayers` y `afterLayerSync`). */
  private syncLayers(): void {
    const { activeTool, lighting } = this.deps.atlas.store.getState();
    const narrator = !this.deps.playerView();
    const tool = activeTool === 'wall';
    this.editor.layer.visible = narrator && tool;
    this.memory.view.visible = narrator && tool && this.memory.active;
    this.doors.view.visible = narrator && (tool || lighting.enabled);
    this.doors.playerView.visible = false;
    this.lightMarkers.setSuppressed(!narrator);
    this.rangeRings.setSuppressed(!narrator);
    if (!narrator) this.lights.cancel();
    this.editor.afterVisibilityChange();
    this.memory.afterVisibilityChange();
    this.deps.requestRender();
  }

  private get zoom(): number {
    return this.deps.viewport.scale.x;
  }

  private world(event: FederatedPointerEvent): Point {
    const point = this.deps.viewport.toWorld(event.global);
    return { x: point.x, y: point.y };
  }

  /** Un clic sobre el ícono de una puerta la abre o la cierra. */
  private doorClick(point: Point): boolean {
    const doorId = this.doors.hitTest(point.x, point.y);
    if (doorId) this.doors.toggle(doorId);
    return !!doorId;
  }

  /** La pared sólida sobre la que está el puntero partida con una puerta de una celda de ancho en ese punto (`placeDoor` de Atlas). */
  private doorAt(point: Point): { wallId: string; pieces: WallInput[] } | null {
    const { objects, grid } = this.deps.atlas.store.getState();
    let nearest: WallSegment | null = null;
    let nearestDistance = GRAB_PX / this.zoom;
    for (const wall of Object.values(objects.walls)) {
      if (wall.type !== 'solid') continue;
      const distance = distanceToSegment(point, wall);
      if (distance <= nearestDistance) {
        nearest = wall;
        nearestDistance = distance;
      }
    }
    return nearest && grid ? { wallId: nearest.id, pieces: placeDoor(nearest, point, grid.size, 'door') } : null;
  }

  private drawDoorPreview(event: FederatedPointerEvent): void {
    this.doorPreview.clear();
    const door = this.doorAt(this.world(event))?.pieces.find((piece) => piece.type === 'door');
    if (door) this.doorPreview.moveTo(door.p1.x, door.p1.y).lineTo(door.p2.x, door.p2.y).stroke({ width: 6 / this.zoom, color: DOOR_PREVIEW_COLOR, alpha: 0.9, cap: 'round' });
  }

  private readonly onDown = (event: FederatedPointerEvent): void => {
    if (event.button !== 0 || this.current === 'measure' || !this.deps.canEdit()) return;
    const point = this.world(event);
    if (this.current === 'fog') {
      this.fog.pointerDown(point, event.global, event);
      return;
    }
    if (this.current === 'memory') {
      this.memory.pointerDown(point);
      return;
    }
    const { editor, lights } = this;
    const ctrl = event.ctrlKey || event.metaKey;
    if (this.current === 'move') {
      // Un token se toma antes que lo que tenga debajo.
      if (onToken(event)) return;
      // Con cualquier herramienta: la marca de una luz, y después el ícono de una puerta.
      if (!lights.pointerDown(point, event)) this.doorClick(point);
      return;
    }
    if (this.current === 'room') {
      // En el modo salas el ícono de una puerta la sigue abriendo y cerrando: ahí es donde se ponen.
      if (!this.rooms.busy && (lights.pointerDown(point, event) || this.doorClick(point))) return;
      this.rooms.pointerDown(point, event);
      return;
    }
    // Con la herramienta de iluminación, la manija de un muro se toma antes que la marca que tiene debajo, y Mayús dibuja por encima de las luces.
    if (lights.pointerDown(point, event, editor.handleAt(point) || (editor.shown && event.shiftKey && !ctrl))) return;
    // Un clic que cerró el panel de una luz solo lo cierra y suelta la selección: no pone una luz ni dibuja un muro.
    if (lights.takeDismissal()) {
      if (!ctrl) editor.walls.clearSelection();
      return;
    }
    editor.pointerDown(point, event.shiftKey, ctrl, event.altKey);
  };

  private readonly onMove = (event: FederatedPointerEvent): void => {
    if (this.current === 'measure' || !this.deps.canEdit()) return;
    const point = this.world(event);
    if (this.current === 'fog') {
      this.fog.pointerMove(point, event.global, event);
      return;
    }
    if (this.current === 'memory') {
      this.memory.pointerMove(point);
      return;
    }
    const { canvas } = this.deps.app;
    if (this.current === 'room') {
      this.rooms.pointerMove(point, event);
      // Sin puerta en curso, se muestra la que un clic pondría sobre la pared bajo el puntero.
      if (this.roomChoice.action === 'door' && !this.rooms.busy) this.drawDoorPreview(event);
      else this.doorPreview.clear();
      return;
    }
    if (this.current === 'move') {
      const over = this.lights.cursorAt(point) ?? (this.doors.hitTest(point.x, point.y) ? 'pointer' : null);
      canvas.style.cursor = over ?? '';
      return;
    }
    this.editor.pointerMove(point, event.altKey);
    canvas.style.cursor = this.lights.cursorAt(point, this.editor.handleAt(point)) ?? this.editor.cursorAt(point);
    this.deps.requestRender();
  };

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
    if (this.editsWalls) {
      this.editor.pointerUp();
      this.deps.requestRender();
      return;
    }
    if (this.current !== 'room' || this.rooms.pointerUp() !== 'door-click') return;
    const door = this.doorAt(this.world(event));
    if (!door) return;
    this.deps.atlas.store.getState().editWalls([door.wallId], door.pieces);
    this.doorPreview.clear();
  };

  /** Un doble clic termina la cadena que se está trazando. */
  private readonly onDoubleClick = (): void => {
    if (this.editsWalls) this.editor.doubleClick();
    else if (this.current === 'room') this.rooms.closeShape();
    else if (this.current === 'fog') this.fog.closeShape();
  };

  private readonly onLeave = (): void => {
    this.fog.pointerLeft();
    this.memory.pointerLeft();
    this.lights.clearHover();
  };

  /** El puntero se perdió (otro dedo, el sistema): lo que se arrastraba vuelve a su lugar. */
  private readonly onCancel = (): void => {
    if (this.editsWalls) this.editor.pointerCancel();
  };
}
