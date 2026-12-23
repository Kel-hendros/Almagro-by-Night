import { takenByDrawing, type Drawing } from './Drawing';
import { Graphics, type Application, type Container, type FederatedPointerEvent } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import { DEFAULT_FOG_EDGE } from '../atlas/fog/fogEdge';
import type { FogShape } from '../atlas/fog/fogToolChoices';
import type { ExploredBrushOptions, ExploredEdit } from '../atlas/lighting/exploredEdits';
import { FogOfWarRenderer } from '../atlas/pixi/fog/FogOfWarRenderer';
import { heightMenu } from './heightMenu';
import { wallBlockingMenu } from './wallBlockingMenu';
import { showDoorMenu, showLightMenu, showWallMenu, wallMenuAt, type LightingMenuContext } from '../atlas/pixi/lighting/lightingMenus';
import { watchClick } from '../atlas/pixi/utils/clickRelease';
import { isCtrlClick, isSecondaryPress } from '../atlas/pixi/utils/pointerButtons';
import { DoorIcons } from '../atlas/pixi/lighting/DoorIcons';
import { doorTargets } from './doorRequests';
import { drawWindowIcons } from './windowIcons';
import { ExploredBrush } from '../atlas/pixi/lighting/ExploredBrush';
import { followLightingTool } from '../atlas/pixi/lighting/followLightingTool';
import { LightInteraction } from '../atlas/pixi/lighting/LightInteraction';
import { LightMarkers } from '../atlas/pixi/lighting/LightMarkers';
import { LightRangeRings } from '../atlas/pixi/lighting/LightRangeRings';
import { LightZoneEditor } from '../atlas/pixi/lighting/LightZoneEditor';
import { MAX_LIGHT_ZONES } from '../atlas/lighting/lightZones';
import { t } from '../atlas/i18n';
import { showNotice } from '../atlas/ui/notice';
import type { BucketMap } from '../atlas/pixi/lighting/roomBucket';
import { RoomEditor } from '../atlas/pixi/lighting/RoomEditor';
import { WallEditor } from '../atlas/pixi/lighting/WallEditor';
import type { RoomToolOptions } from '../atlas/stores/roomsSlice';
import { EventEmitter } from '../atlas/utils/typedEmitter';
import type { AtlasStore, MapMenuEntry } from './atlasStore';
import { openContextMenuGlobal } from '../atlas/react/root/ContextMenuContext';
import type { MapToken, SceneStore, TokenChanges } from './sceneStore';
import { speedTokenOf } from './Movement';
import { lightEditTargets } from '../atlas/lighting/lightSelection';
import { markHandled } from '../atlas/pixi/utils/handledEvents';
import { decorMenu } from './decorMenu';
import type { DecorToken } from './decor';
import { tokenMenuEntries, type TokenAura } from './TokenMenu';
import { aurasOf } from '../atlas/measure/auraUpkeep';
import { roomSizesOf } from '../atlas/stores/roomsSlice';
import { isAura, readMeasure } from '../atlas/measure/keptMeasures';
import { MAX_MEASURES, type KeptAura } from '../atlas/measure/measureTypes';
import { showMeasuresFullNotice } from '../atlas/pixi/measure/measureNotices';

/** Qué hace un trazo sobre lo explorado (revelar u olvidar), con qué forma y con qué pincel. */
export type MemoryChoice = ExploredBrushOptions;

export interface RoomBrush {
  size: number;
  bucketRadius: number;
  bucketSensitivity: number;
  stabilize: boolean;
}

/** Qué hace un trazo del modo salas y con qué forma. */
export interface RoomChoice {
  action: RoomToolOptions['action'];
  shape: RoomToolOptions['shape'];
  /** Las esquinas caen en el cruce de grilla más cercano. Mayús hace lo contrario mientras se aprieta. */
  snap: boolean;
}

/** Lo que hace el puntero sobre el mapa. */
/** Lo elegido en la herramienta de niebla (`FogToolChoices` de Atlas, más si es el borrador). */
export interface FogChoice {
  /** El borrador destapa; la niebla tapa. Alt hace lo contrario mientras se aprieta. */
  erase: boolean;
  shape: FogShape;
  /** El radio del pincel, en píxeles del mapa. */
  brushSize: number;
}

export type SceneTool = 'move' | 'laser' | 'wall' | 'room' | 'light' | 'zone' | 'fog' | 'memory' | 'measure' | 'draw' | 'pin';

/** Las capas de marcas que el narrador puede esconder. Hoy una sola; las próximas (POI, objetos altos) se suman acá. */
export type MapLayerId = 'lights';

export interface SceneToolsDeps {
  app: Application;
  viewport: Viewport;
  store: SceneStore;
  /** Nuestra escena como el estado de Atlas: lo leen y lo escriben las piezas de Atlas traídas enteras. */
  atlas: AtlasStore;
  /** Si quien mira puede editar la escena. */
  canEdit(): boolean;
  tokenActions?(id: string): MapMenuEntry[];
  canMove(token: MapToken): boolean;
  canAskDoor(token: MapToken): boolean;
  askDoor(doorId: string, tokenId: string): void;
  /** Los tokens se pueden tomar con el puntero (solo con la herramienta de mover). */
  setTokensInteractive(on: boolean): void;
  /** El tamaño del mapa. */
  bounds(): { width: number; height: number } | null;
  mapImage(): BucketMap | null;
  /** Quien mira lo hace como jugador. */
  playerView(): boolean;
  /** Si el narrador tiene a la vista esa capa de marcas (`MapLayerId`). Oculta, no se ve ni toma el puntero. */
  layerShown(layer: MapLayerId): boolean;
  /** Escape con la regla: deja la medición en curso. Devuelve si había una. */
  cancelMeasuring(): boolean;
  /** El token que hay en un punto del mapa, o ninguno. */
  tokenAt(x: number, y: number): string | null;
  decorAt(x: number, y: number): string | null;
  duplicateDecor(token: DecorToken): void;
  /** Cambia lo mismo en esos tokens: lo guarda quien guarda la escena. */
  changeTokens(ids: string[], changes: TokenChanges): void;
  /** Abre el diálogo "Editar token". */
  editToken(id: string): void;
  /** La dirección de la que se lee una imagen de la niebla, dado lo que la escena guarda de ella (el nombre de una textura). */
  fogPictureUrl(path: string): string;
  /** Duplica esos tokens, o los copia, con todo lo elegido con ellos. */
  duplicateLights(ids: string[]): void;
  duplicateTokens(ids: string[]): void;
  copyTokens(ids: string[]): void;
  /** Los dibujos y textos del mapa: toman el puntero ellos mismos, y acá se les pregunta por su cursor y su menú. */
  drawing: Pick<Drawing, 'cursorAt' | 'leave' | 'menuAt' | 'openMenu' | 'handleEscape' | 'busy'>;
  /** Aplica un trazo a lo explorado. Devuelve si cambió algo. */
  editExplored(edit: ExploredEdit): boolean;
  requestRender(): void;
}

interface Point { x: number; y: number }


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
 * - Salas (`RoomEditor`): excavar, rellenar y arrastrar puertas; los muros siguen a mano mientras no hay una forma en curso.
 * - Zonas de luz (`LightZoneEditor`): se dibujan esquina por esquina, por encima de muros y luces;
 *   un clic en su manija abre su panel, y se arrastran sus esquinas.
 * - Zonas exploradas (`ExploredBrush`).
 * - Niebla: el director de Atlas (`FogOfWarRenderer`), con su dibujo, su gesto y sus teclas.
 *
 * Qué capa se ve sigue a Atlas (`LightingController.gmLayers`): los muros solo con la herramienta
 * de iluminación; los íconos de puerta con ella o con la iluminación prendida; un jugador, nada.
 *
 * Mientras se edita, el botón izquierdo es de la herramienta y el mapa se desplaza con el derecho o el del medio.
 */
export class SceneTools {
  private current: SceneTool = 'move';
  private readonly events = new EventEmitter();
  private readonly cleanups: Array<() => void> = [];
  /** Los muros: el editor de Atlas, con su dibujo. */
  readonly editor: WallEditor;
  private readonly lightMarkers: LightMarkers;
  private readonly rangeRings: LightRangeRings;
  private readonly lights: LightInteraction;
  private readonly doors: DoorIcons;
  private nearby = new Map<string, string>();
  private doorIds = new Set<string>();
  private stopDoorClick: (() => void) | undefined;
  /** El modo salas: el editor de Atlas. Su roca oscurecida va dentro del mapa, debajo de las paredes. */
  readonly rooms: RoomEditor;
  /** La niebla del mapa y su herramienta: el director de Atlas, tal cual. Escucha el puntero y sus teclas él mismo. */
  readonly fog: FogOfWarRenderer;
  /** La herramienta de niebla destapa (en Atlas, la herramienta `eraser`) en vez de tapar. */
  private fogErases = false;
  /** A quién avisarle que cambió quién mira (`CanvasAudience.onChange` de Atlas). */
  private readonly audienceListeners = new Set<() => void>();
  /** El modo de zonas exploradas: el pincel de Atlas, tal cual. */
  readonly memory: ExploredBrush;
  /** El modo de zonas de luz: el editor de Atlas, tal cual. */
  readonly zones: LightZoneEditor;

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
    this.doors = new DoorIcons(store, deps.app.canvas, () => this.doorIds);
    // Las ventanas comparten la capa del narrador y su visibilidad. El clic queda en el muro.
    const windows = this.doors.view.addChild(new Graphics({ label: 'window-icons', eventMode: 'none' }));
    drawWindowIcons(windows, store.getState());
    viewport.addChild(this.doors.view, this.doors.playerView);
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
    this.fog = new FogOfWarRenderer(
      viewport,
      deps.app,
      this.events,
      store,
      () => {
        const bounds = deps.bounds();
        return bounds && { x: 0, y: 0, ...bounds };
      },
      {
        showsPlayers: deps.playerView,
        onChange: (listener) => {
          this.audienceListeners.add(listener);
          return () => this.audienceListeners.delete(listener);
        },
      },
      // La imagen de la niebla se lee de la web (en Atlas, de un archivo de la bóveda): la pantalla dice de dónde.
      {
        exists: () => true,
        load: async (path) => {
          const answer = await fetch(deps.fogPictureUrl(path));
          return answer.ok ? createImageBitmap(await answer.blob()) : null;
        },
      },
    );
    // El borde de la niebla con que arranca Atlas (agrietado, 15 píxeles del mapa a cada lado); sin dárselo, el borde es duro.
    this.fog.setEdge(DEFAULT_FOG_EDGE);
    this.rooms = new RoomEditor({
      viewport,
      store,
      eventBus: this.events,
      bounds: deps.bounds,
      onActiveChange: () => this.syncLayers(),
      canvas: deps.app.canvas,
      mapImage: deps.mapImage,
    });
    this.zones = new LightZoneEditor({
      viewport,
      canvas: deps.app.canvas,
      store,
      eventBus: this.events,
      onActiveChange: () => this.syncLayers(),
      // Como `showZonesFullNotice` de Atlas.
      onFull: () => showNotice(t('light.zonesFull', { count: MAX_LIGHT_ZONES })),
    });
    stage.eventMode = 'static';
    stage.hitArea = deps.app.screen;
    stage.on('pointerdowncapture', this.onDoorPress);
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
        if (state.objects.walls !== previous.objects.walls || state.grid?.size !== previous.grid?.size) drawWindowIcons(windows, state);
        if (state.activeTool !== previous.activeTool || state.lighting.enabled !== previous.lighting.enabled) this.syncLayers();
        // Los directores de Atlas no piden que se dibuje: cualquier cambio de lo que muestran lo pide acá.
        deps.requestRender();
      }),
    );
    viewport.on('zoomed', deps.requestRender);
    viewport.on('pointerdown', this.onMoveLightDown);
    viewport.on('pointerdown', this.onMenuPress);
    this.syncLayers();
  }

  get tool(): SceneTool {
    return this.current;
  }

  setTool(tool: SceneTool): void {
    if (tool !== 'move' && tool !== 'measure' && !this.deps.canEdit()) tool = 'move';
    const { atlas } = this.deps;
    this.current = tool;
    // Muros, luces, salas y zonas exploradas son, como en Atlas, modos de la herramienta de iluminación (`wall`).
    if (tool === 'wall') atlas.setLightingTool({ mode: 'draw' });
    else if (tool === 'light') atlas.setLightingTool({ mode: 'place-light' });
    else if (tool === 'room') atlas.setLightingTool({ mode: 'rooms' });
    else if (tool === 'zone') atlas.setLightingTool({ mode: 'light-zone' });
    else if (tool === 'memory') atlas.setLightingTool({ mode: 'explored-memory' });
    atlas.setActiveTool(tool === 'fog' ? (this.fogErases ? 'eraser' : 'fog') : tool === 'measure' ? 'measure' : tool === 'draw' ? 'draw' : tool === 'pin' ? 'note-pin' : tool === 'move' ? 'move' : tool === 'laser' ? 'laser-pointer' : 'wall');
    const editing = tool !== 'move';
    this.deps.setTokensInteractive(!editing);
    // El láser esconde el cursor él mismo (`LaserPointerRenderer`): dibuja su punto en su lugar.
    if (tool !== 'laser') this.deps.app.canvas.style.cursor = editing ? 'crosshair' : '';
    this.syncLayers();
  }

  /** Cambió quién mira o qué puede hacer. */
  refresh(): void {
    this.syncLayers();
    for (const listener of this.audienceListeners) listener();
  }

  /** El mapa cambió de imagen o de tamaño: la niebla se acomoda a él. */
  mapChanged(): void {
    this.events.emit('map-image-updated');
  }

  /** Elige la luz que pone un clic (`candle`, `torch`, `lantern`, `magical`). */
  setLightKind(kind: string): void {
    if (this.deps.atlas.lightPresets().some((preset) => preset.id === kind)) this.deps.atlas.setLightingTool({ lightPreset: kind });
  }

  /** El imán fuera del modo salas: las esquinas de los muros caen en el extremo de un muro cercano (Alt hace lo contrario). */
  setLightingSnap(on: boolean): void {
    this.deps.atlas.setToolSwitch('lightingSnap', on);
  }

  /** Qué hace el modo salas y con qué forma. */
  setRoomChoice(choice: RoomChoice): void {
    this.deps.atlas.setRoomTool({ action: choice.action, shape: choice.shape });
    this.deps.atlas.setToolSwitch('roomSnap', choice.snap);
  }

  /** Cómo se dibuja un muro: de esquina en esquina, o a mano alzada (`drawMode` de Atlas). */
  setWallDraw(mode: 'point-to-point' | 'freeform'): void {
    this.deps.atlas.setLightingTool({ drawMode: mode });
  }

  /** El pincel del modo salas: su tamaño (de la escena) y si estabiliza el trazo. */
  get roomBrush(): RoomBrush {
    const state = this.deps.atlas.store.getState();
    const { brushSize, bucketRadius } = roomSizesOf(state);
    const { stabilize, bucketSensitivity } = state.roomTool;
    return { size: brushSize, bucketRadius, bucketSensitivity, stabilize };
  }

  setRoomBrush(changes: Partial<RoomBrush>): void {
    const { size, ...options } = changes;
    this.deps.atlas.setRoomTool({ ...options, ...(size !== undefined && { brushSize: size }) });
  }

  /** Qué hace la herramienta de niebla y con qué forma. */
  setFogChoice(choice: FogChoice): void {
    this.fogErases = choice.erase;
    this.deps.atlas.setFogTool({ shape: choice.shape, brushSize: choice.brushSize });
    if (this.current === 'fog') this.deps.atlas.setActiveTool(choice.erase ? 'eraser' : 'fog');
  }

  /** Qué hace el modo de zonas exploradas y con qué forma. */
  setMemoryChoice(choice: MemoryChoice): void {
    this.deps.atlas.setExploredBrush(choice);
  }

  /** Enter: cierra la forma que se está trazando punto a punto. Devuelve si había una. */
  confirm(): boolean {
    // La forma de la niebla toma su Enter ella misma (`FogStrokeKeys` de Atlas).
    if (this.current === 'fog') return false;
    return this.rooms.handleEnter() || this.zones.handleEnter();
  }

  /** Escape: deja lo que se tenía a medio hacer, o suelta lo seleccionado. Devuelve si había algo. */
  cancel(): boolean {
    if (this.lights.dragging) {
      this.lights.cancel();
      return true;
    }
    if (this.rooms.handleEscape() || this.memory.handleEscape() || this.zones.handleEscape() || this.deps.cancelMeasuring() || this.deps.drawing.handleEscape()) return true;
    if (this.editor.handleEscape()) return true;
    const { store } = this.deps.atlas;
    if (store.getState().lightPopover === null) return false;
    store.getState().closeLightPopover();
    return true;
  }

  /** Suprimir: borra la zona de luz elegida, o las paredes y las luces seleccionadas. Devuelve si había algo. */
  deleteSelection(): boolean {
    if (this.zones.handleDelete()) return true;
    if (!this.editor.shown || !this.editor.walls.hasSelection()) return false;
    return this.editor.handleDelete();
  }

  destroy(): void {
    const { stage } = this.deps.app;
    this.stopDoorClick?.();
    stage.off('pointerdowncapture', this.onDoorPress);
    stage.off('pointerdown', this.onDown);
    stage.off('pointermove', this.onMove);
    stage.off('pointerup', this.onUp);
    stage.off('pointerupoutside', this.onUp);
    this.deps.app.canvas.removeEventListener('dblclick', this.onDoubleClick);
    this.deps.app.canvas.removeEventListener('pointerleave', this.onLeave);
    this.deps.app.canvas.removeEventListener('pointercancel', this.onCancel);
    this.deps.viewport.off('zoomed', this.deps.requestRender);
    this.deps.viewport.off('pointerdown', this.onMoveLightDown);
    this.deps.viewport.off('pointerdown', this.onMenuPress);
    this.stopMenu?.();
    for (const cleanup of this.cleanups) cleanup();
    this.lights.destroy();
    this.editor.destroy();
    this.lightMarkers.destroy();
    this.rangeRings.destroy();
    this.doors.destroy();
    this.rooms.destroy();
    this.fog.destroy();
    this.memory.destroy();
    this.zones.destroy();
    this.events.removeAllListeners();
  }

  /** La herramienta en uso es la de muros o la de luces: el editor de Atlas toma el puntero. */
  private get editsWalls(): boolean {
    return this.current === 'wall' || this.current === 'light';
  }

  /** El modo salas sin una forma en curso: los muros siguen a mano, como en el modo de muros. */
  private get roomsAtRest(): boolean {
    return this.rooms.active && !this.rooms.busy;
  }

  /** Qué capas se ven, como en Atlas (`LightingController.gmLayers` y `afterLayerSync`). */
  private syncLayers(): void {
    const { activeTool, lighting } = this.deps.atlas.store.getState();
    const narrator = !this.deps.playerView();
    const tool = activeTool === 'wall';
    this.editor.layer.visible = narrator && tool;
    this.memory.view.visible = narrator && tool && this.memory.active;
    this.rooms.view.visible = narrator && tool && this.rooms.active;
    this.zones.view.visible = narrator && tool && this.zones.active;
    this.doors.view.visible = narrator && (tool || lighting.enabled);
    this.doors.playerView.visible = !narrator && !this.deps.canEdit();
    // NUESTRO, no de Atlas: el narrador puede esconder las marcas de luz para que no tapen a los tokens.
    // Las luces siguen iluminando, y con la herramienta de iluminación se ven siempre.
    const lights = narrator && (tool || this.deps.layerShown('lights'));
    this.lightMarkers.setSuppressed(!lights);
    this.rangeRings.setSuppressed(!lights);
    if (!lights) this.lights.cancel();
    this.editor.afterVisibilityChange();
    this.memory.afterVisibilityChange();
    this.rooms.afterVisibilityChange();
    this.zones.afterVisibilityChange();
    this.deps.requestRender();
  }

  private world(event: FederatedPointerEvent): Point {
    const point = this.deps.viewport.toWorld(event.global);
    return { x: point.x, y: point.y };
  }

  get doorsInReach(): ReadonlySet<string> { return this.doorIds; }

  /** Solo las puertas comunes que un PJ propio ve ahora y tiene a mano. */
  showPlayerDoors(seen: ReadonlySet<string> | null): void {
    if (this.deps.canEdit()) return;
    const fog = this.fog.getCommittedCoverage();
    this.nearby = doorTargets(this.deps.store.getState(), this.deps.canAskDoor, seen, (p) => !!fog?.covers(p));
    if (this.doorIds.size === this.nearby.size && [...this.nearby.keys()].every((id) => this.doorIds.has(id))) return;
    this.doorIds = new Set(this.nearby.keys());
    this.doors.refreshPlayers();
  }

  // La marca se dibuja por encima del PJ, incluso cuando quedó pegado a la puerta.
  private readonly onDoorPress = (event: FederatedPointerEvent): void => {
    if (event.button !== 0 || this.current !== 'move' || !this.doors.playerView.visible) return;
    const point = this.world(event);
    const id = this.doors.hitTest(point.x, point.y);
    if (!id || !this.nearby.has(id)) return;
    event.stopPropagation();
    this.stopDoorClick?.();
    this.stopDoorClick = watchClick(this.deps.viewport, event, () => {
      this.useDoor(id);
    });
  };

  /** La hoja 3D y el ícono de Atlas respetan el mismo alcance y la misma cerradura. */
  useDoor(id: string): void {
    if (this.current !== 'move' || this.deps.store.getState().walls[id]?.type !== 'door') return;
    if (this.doors.playerView.visible) {
      const token = this.nearby.get(id);
      if (token) this.deps.askDoor(id, token);
    } else if (this.deps.canEdit() && !this.deps.playerView()) this.doors.toggle(id);
  }

  /** Un clic sobre el ícono de una puerta la abre o la cierra. */
  private doorClick(point: Point): boolean {
    const doorId = this.doors.hitTest(point.x, point.y);
    if (doorId) this.doors.toggle(doorId);
    return !!doorId;
  }

  /** Deja de esperar que se suelte el clic derecho que abriría un menú. */
  private stopMenu: (() => void) | null = null;

  /**
   * El clic derecho, como en Atlas (`MAP_POINTER_ROWS` y `viewportPointer`), solo en la vista del narrador:
   *
   * - Con la herramienta de iluminación es siempre el del menú de muros: sobre un muro o su
   *   extremo, sobre una luz, o en cualquier lado con muros seleccionados (ahí se pone una puerta
   *   en un muro ya hecho). No con una forma de sala en curso ni con las zonas exploradas.
   * - Con Mover también se abre el menú de las luces visibles, después de puertas y tokens.
   * - Con las otras: sobre el ícono de una puerta, su menú; sobre la niebla o lo destapado que se
   *   recuerda, el de la niebla, con la herramienta de mover y con la de niebla.
   *
   * Arrastrar con ese botón mueve el mapa, así que el menú espera a que se suelte en el lugar; un
   * Ctrl+clic de Mac no arrastra, y lo abre ya.
   */
  private readonly onMenuPress = (event: FederatedPointerEvent): void => {
    if (!isSecondaryPress(event)) return;
    this.stopMenu?.();
    this.stopMenu = null;
    const at = this.world(event);
    const restricted = this.deps.playerView() || !this.deps.canEdit();
    const open = restricted ? this.current === 'move' && this.tokenMenuAt(at) : this.menuAt(at);
    if (!open) return;
    if (isCtrlClick(event)) open(event);
    else this.stopMenu = watchClick(this.deps.viewport, event, open);
  };

  private lightingMenu(): LightingMenuContext {
    return {
      store: this.deps.atlas.store,
      walls: this.editor.walls,
      doors: this.editor.doors,
      wallRenderer: this.editor.renderer,
      lightAt: (x, y) => this.lightMarkers.hitTest(x, y),
      heightMenu: (ids) => heightMenu(this.deps.atlas.store, ids, this.editor.renderer),
      blockingMenu: (ids) => wallBlockingMenu(this.deps.atlas.store, ids, this.editor.renderer),
      duplicateLight: (id) => {
        if (this.deps.playerView() || !this.deps.canEdit()) return;
        const targets = lightEditTargets(this.deps.atlas.store.getState(), id);
        this.deps.duplicateLights(targets);
      },
    };
  }

  /** El menú que abre un clic derecho en el punto, o ninguno. */
  private menuAt(at: Point): ((up: FederatedPointerEvent) => void) | null {
    const { store } = this.deps.atlas;
    if (store.getState().activeTool === 'wall') {
      // En el modo de zonas de luz no hay menú de muros (`menuShown` de Atlas).
      const shown = this.editor.shown && (this.editsWalls || this.roomsAtRest);
      const context = this.lightingMenu();
      if (!shown || !wallMenuAt(context, at.x, at.y)) return null;
      return (up) => showWallMenu(context, at.x, at.y, up.clientX, up.clientY);
    }
    const doorId = this.doors.gmHitTest(at.x, at.y);
    if (doorId) return (up) => showDoorMenu(store, doorId, up.clientX, up.clientY);
    const token = this.current === 'move' ? this.tokenMenuAt(at) : null;
    if (token) return token;
    if (this.current === 'move') {
      const id = this.deps.decorAt(at.x, at.y);
      if (id) return (up) => {
        const entries = decorMenu(this.deps.store, id,
          (changes) => this.deps.changeTokens([id], changes),
          this.deps.duplicateDecor, () => store.getState().removeObjects([id]));
        if (entries.length) openContextMenuGlobal(entries, { x: up.clientX, y: up.clientY });
      };
      const lightId = this.lightMarkers.hitTest(at.x, at.y);
      if (lightId) return (up) => showLightMenu(this.lightingMenu(), lightId, up.clientX, up.clientY);
    }
    // Lo dibujado, con Mover y con el lápiz (`MAP_POINTER_ROWS` de Atlas: después de los tokens).
    const { drawing } = this.deps;
    if ((this.current === 'move' || this.current === 'draw') && drawing.menuAt(at)) return (up) => void drawing.openMenu(at, up);
    const fog = this.fog.menuPointer();
    if ((this.current !== 'move' && this.current !== 'fog') || !fog.menuAt(at.x, at.y)) return null;
    return (up) => fog.openMenu(at.x, at.y, up.clientX, up.clientY);
  }

  /**
   * El menú de un token, con la herramienta de mover: vale para todos los elegidos si el token es
   * uno de ellos, y si no para él solo, que pasa a ser el elegido (`targetsOf` de Atlas).
   */
  private tokenMenuAt(at: Point): ((up: FederatedPointerEvent) => void) | null {
    const id = this.deps.tokenAt(at.x, at.y);
    return id ? this.tokenMenu(id) : null;
  }

  tokenMenu(id: string): (up: { clientX: number; clientY: number }) => void {
    const { deps } = this;
    return (up) => {
      const token = deps.store.getState().tokens[id];
      if (!token) return;
      // La hoja solo aporta acciones de juego. Jamás ofrecer el editor de Atlas a un jugador.
      if (deps.playerView() || !deps.canEdit()) {
        if (!deps.canMove(token) || token.hidden) return;
        const entries = deps.tokenActions?.(id);
        if (entries?.length) openContextMenuGlobal(entries, { x: up.clientX, y: up.clientY });
        return;
      }
      const atlas = deps.atlas.store.getState();
      if (!atlas.selectedIds.includes(id)) atlas.setSelection([id]);
      const targets = deps.atlas.store.getState().selectedIds.filter((target) => deps.store.getState().tokens[target]);
      const tokensNow = (): MapToken[] => targets.flatMap((target) => deps.store.getState().tokens[target] ?? []);
      const actions = targets.length === 1 ? deps.tokenActions?.(id) : undefined;
      const editor = tokenMenuEntries(token, {
        change: (changes) => deps.changeTokens(targets, changes),
        changeEach: (changes) => {
          for (const each of tokensNow()) deps.changeTokens([each.id], changes(each));
        },
        targets: tokensNow,
        follow: (onChange) => deps.store.subscribe((state, previous) => {
          if (state.tokens !== previous.tokens || state.measures !== previous.measures) onChange();
        }),
        auraOf: (tokenId) => this.auraOf(tokenId),
        setAuras: (auras) => this.setTokenAuras(auras),
        cellSize: () => deps.store.getState().grid.size,
        measurement: () => deps.atlas.measurement(),
        speedChoices: (each) => deps.atlas.movement.choicesOf(speedTokenOf(each)),
        lightPresets: () => deps.atlas.lightPresets(),
        duplicate: () => deps.duplicateTokens(targets),
        copy: () => deps.copyTokens(targets),
        edit: () => deps.editToken(id),
        remove: actions?.some(entry => entry.replacesRemove) ? null
          : () => deps.atlas.store.getState().removeObjects(targets),
      });
      const entries: MapMenuEntry[] = actions?.length
        ? [...actions, { type: 'custom', separator: true }, ...editor] : editor;
      openContextMenuGlobal(entries, { x: up.clientX, y: up.clientY });
    };
  }

  /** El aura de un token: la primera medición guardada que lo sigue (`auraOf` de Atlas). */
  private auraOf(tokenId: string): KeptAura | null {
    const { measures } = this.deps.store.getState();
    const id = aurasOf(measures, new Set([tokenId]))[0];
    const measure = id === undefined ? null : readMeasure(id, measures[id]);
    return measure && isAura(measure) ? measure : null;
  }

  /**
   * Les da a los tokens sus auras (`setTokenAuras` de Atlas): la primera de cada uno pasa a llegar
   * hasta donde se dice, se va si es 0, y se hace si el token no tenía. Avisa si la escena ya no
   * guarda más mediciones.
   */
  private setTokenAuras(auras: readonly TokenAura[]): void {
    const store = this.deps.store;
    let all = true;
    for (const { tokenId, aura, points } of auras) {
      const state = store.getState();
      if (!state.tokens[tokenId]) continue;
      const known = this.auraOf(tokenId);
      if (!(aura > 0)) {
        if (known) state.removeMeasure(known.id);
      } else if (known) state.putMeasure({ ...known, aura, points });
      else if (Object.keys(state.measures).length >= MAX_MEASURES) all = false;
      else state.putMeasure({ id: crypto.randomUUID(), kind: 'measure', shape: 'circle', points, follows: tokenId, aura });
    }
    if (!all) showMeasuresFullNotice();
  }

  // Con Mover hay que tomar la marca antes de que el recuadro de selección interprete el clic como fondo.
  private readonly onMoveLightDown = (event: FederatedPointerEvent): void => {
    if (this.current !== 'move' || event.button !== 0 || onToken(event) || takenByDrawing(event)) return;
    if (!this.deps.canEdit() || this.deps.playerView()) return;
    if (this.lights.pointerDown(this.world(event), event)) markHandled(event);
  };

  private readonly onDown = (event: FederatedPointerEvent): void => {
    // La regla, la niebla y el lápiz escuchan el puntero ellos mismos, como en Atlas; y un clic que tomó algo dibujado ya no es de nadie más.
    if (event.button !== 0 || this.current === 'measure' || this.current === 'fog' || this.current === 'draw' || this.current === 'laser' || !this.deps.canEdit() || takenByDrawing(event)) return;
    const point = this.world(event);
    if (this.current === 'memory') {
      this.memory.pointerDown(point);
      return;
    }
    const { editor, lights } = this;
    const ctrl = event.ctrlKey || event.metaKey;
    if (this.current === 'zone') {
      // Las zonas se dibujan por encima de luces, muros y puertas; un clic que cerró el panel de una luz solo lo cierra.
      if (lights.takeDismissal()) {
        if (!ctrl) editor.walls.clearSelection();
        return;
      }
      this.zones.pointerDown(point, event);
      return;
    }
    if (this.current === 'move') {
      // Un token se toma antes que lo que tenga debajo.
      if (onToken(event)) return;
      this.doorClick(point);
      return;
    }
    if (this.current === 'room') {
      // En el modo salas el ícono de una puerta la sigue abriendo y cerrando: ahí es donde se ponen.
      if (this.doorClick(point)) return;
      // Un muro o su extremo se toma como en el modo de muros, salvo con una forma en curso o con Mayús (que ajusta a la grilla).
      if (this.roomsAtRest && editor.takesPress(point) && !event.shiftKey) {
        editor.pointerDown(point, false, ctrl, event.altKey);
        return;
      }
      if (this.roomsAtRest && !ctrl) editor.walls.clearSelection();
      this.rooms.pointerDown(point, event);
      return;
    }
    // Con la herramienta de iluminación, la manija de un muro se toma antes que la marca que tiene debajo, y Mayús permite continuar un muro por encima de una luz.
    if (lights.pointerDown(point, event, editor.handleAt(point) || (editor.shown && editor.drawingChain && event.shiftKey && !ctrl))) return;
    // Un clic que cerró el panel de una luz solo lo cierra y suelta la selección: no pone una luz ni dibuja un muro.
    if (lights.takeDismissal()) {
      if (!ctrl) editor.walls.clearSelection();
      return;
    }
    editor.pointerDown(point, event.shiftKey, ctrl, event.altKey);
  };

  private readonly onMove = (event: FederatedPointerEvent): void => {
    if (this.current === 'move' && this.doors.playerView.visible) {
      const p = this.world(event);
      const style = this.deps.app.canvas.style;
      if (this.doors.hitTest(p.x, p.y)) style.cursor = 'pointer';
      else if (style.cursor === 'pointer') style.cursor = '';
      return;
    }
    if (this.current === 'measure' || this.current === 'fog' || this.current === 'laser' || !this.deps.canEdit()) return;
    const point = this.world(event);
    if (this.current === 'memory') {
      this.memory.pointerMove(point);
      return;
    }
    const { canvas } = this.deps.app;
    if (this.current === 'draw') {
      // Sobre una manija o algo dibujado, su cursor; si no, el del lápiz.
      canvas.style.cursor = this.deps.drawing.cursorAt(point, event.altKey) ?? 'crosshair';
      return;
    }
    if (this.current === 'zone') {
      this.zones.pointerMove(point, event);
      canvas.style.cursor = this.zones.cursorAt(point);
      this.deps.requestRender();
      return;
    }
    if (this.current === 'room') {
      if (this.editor.busy) this.editor.pointerMove(point, event.altKey);
      else this.rooms.pointerMove(point, event);
      canvas.style.cursor = this.editor.busy || (this.roomsAtRest && this.editor.takesPress(point)) ? this.editor.cursorAt(point) : 'crosshair';
      this.deps.requestRender();
      return;
    }
    if (this.current === 'move') {
      const mark = this.lights.cursorAt(point) ?? (this.doors.hitTest(point.x, point.y) ? 'pointer' : null);
      if (mark) this.deps.drawing.leave();
      // Mientras se mueve o se cambia algo dibujado, el cursor es el de ese gesto.
      const over = mark ?? this.deps.drawing.cursorAt(point, event.altKey);
      if (over !== null || !this.deps.drawing.busy) canvas.style.cursor = over ?? '';
      return;
    }
    this.editor.pointerMove(point, event.altKey);
    canvas.style.cursor = this.lights.cursorAt(point, this.editor.handleAt(point)) ?? this.editor.cursorAt(point);
    this.deps.requestRender();
  };

  private readonly onUp = (): void => {
    if (this.current === 'measure' || this.current === 'fog' || this.current === 'draw') return;
    if (this.current === 'memory') {
      this.memory.pointerUp();
      return;
    }
    if (this.current === 'room') this.rooms.pointerUp();
    if (this.current === 'zone') {
      this.zones.pointerUp();
      this.deps.requestRender();
      return;
    }
    if (this.editsWalls || this.current === 'room') {
      this.editor.pointerUp();
      this.deps.requestRender();
    }
  };

  /** Un doble clic termina la cadena que se está trazando. */
  private readonly onDoubleClick = (): void => {
    if (this.editsWalls) this.editor.doubleClick();
    else if (this.current === 'room') this.rooms.doubleClick();
    else if (this.current === 'zone') this.zones.doubleClick();
  };

  private readonly onLeave = (): void => {
    this.memory.pointerLeft();
    this.rooms.pointerLeft();
    this.deps.drawing.leave();
    this.lights.clearHover();
  };

  /** El puntero se perdió (otro dedo, el sistema): lo que se arrastraba vuelve a su lugar. */
  private readonly onCancel = (): void => {
    if (this.editsWalls || this.current === 'room') this.editor.pointerCancel();
  };
}
