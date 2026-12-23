// Primero el idioma: las piezas de Atlas arman textos al cargarse.
import './locale';
import { Application } from 'pixi.js';
import { Viewport } from 'pixi-viewport';
import { GridSystem } from '../atlas/grid/GridSystem';
import { addBeforeRender, RenderScheduler } from '../atlas/pixi/RenderScheduler';
import { MouseDrag } from '../atlas/pixi/input/MouseDrag';
import { SmoothDecelerate } from '../atlas/pixi/SmoothDecelerate';
import { SmoothWheelZoom } from '../atlas/pixi/SmoothWheelZoom';
import { fitMapRect, mapFit, refitZoomRange } from '../atlas/pixi/fitMapRect';
import { DragRuler } from '../atlas/pixi/token-renderer/DragRuler';
import { DragRulerView } from '../atlas/pixi/token-renderer/DragRulerView';
import { MAX_ZOOM, MIN_ZOOM } from '../atlas/pixi/zoomRange';
import { installBrowserHost } from './host';
import { MapImage } from './MapImage';
import { createSceneStore, squareGrid, type MapToken, type SceneStore, type TokenChanges, type TokenCopy } from './sceneStore';
import { blockingWalls, isDecor, movementBarriers } from './decor';
import { TokenClipboard } from './TokenClipboard';
import { TokenDialogHost, type TokenDialog } from './TokenDialog';
import { BADGE_SHARE } from '../atlas/pixi/lighting/DoorIcons';
import { TokenLayer } from './TokenLayer';
import { Lighting, type ShroudLight } from './Lighting';
import { getHistoryStore } from '../atlas/stores/history';
import { LightPanelHost, type LightPanel } from './LightPanel';
import { LightZonePanelHost } from './LightZonePanel';
import { MeasurePanelHost } from './MeasurePanel';
import { LightingSettingsHost, type LightingSettings } from './LightingSettings';
import { dropPosition, explorationLeg, movementLimits, travelLeg } from './tokenMovement';
import { reaches, type Point } from '../atlas/online/movement/wallCollision';
import { tokenDiameterInCells } from '../atlas/pixi/token-renderer/tokenSizing';
import { heightChipText } from '../atlas/measure/tokenHeight';
import { followTokensWithMeasures } from '../atlas/measure/measureFollowers';
import { atlasGrid, createAtlasStore, type AtlasStore, type MapMenuEntry } from './atlasStore';
import { resolveMeasurementSettings } from '../atlas/grid/measurementFormat';
import { cssColorToHexNumber } from '../atlas/pixi/utils/colorUtils';
import { placesFreely } from '../atlas/types/toolSwitches';
import type { FogLook } from '../atlas/fog/fogLook';
import { DEFAULT_GM_FOG_OPACITY, readGmFogOpacity } from '../atlas/fog/gmFogOpacity';
import { hasRoomWalls } from '../atlas/fog/fogRooms';
import { wallList } from '../atlas/vision/wallList';
import { Laser, type LaserPointerSettings, type LaserState, type RemoteLaser } from './Laser';
import { Drawing } from './Drawing';
import type { DrawToolChoices } from '../atlas/annotations/annotationTypes';
import { drawCell } from '../atlas/annotations/drawSizes';
import { shownStyle, type DrawStyle, type ShownStyle, type StyleField } from '../atlas/packages/components/toolbar/drawStyle';
import { pickDrawStyle, selectedAnnotations } from '../atlas/packages/components/toolbar/drawStyleStore';
import { PIN_ICON_GROUPS, PIN_ICON_PATHS } from '../atlas/types/pinIcons';
import { SceneTools, type FogChoice, type MapLayerId, type MemoryChoice, type RoomBrush, type RoomChoice, type SceneTool } from './SceneTools';
import { GridAlignment, type GridAlignmentState } from './GridAlignment';
import { Measuring, type MeasureMode } from './Measuring';
import { Pins, type PinNote } from './Pins';
import type { MeasureToolOptions } from '../atlas/measure/measureTypes';
import { Weather } from './Weather';
import { SelectionManager } from '../atlas/pixi/SelectionManager';
import { picksMore } from '../atlas/annotations/selectMore';
import { EventEmitter } from '../atlas/utils/typedEmitter';

/** Celdas por lado del mundo vacío de una escena sin imagen. */
const EMPTY_WORLD_CELLS = { columns: 30, rows: 20 };
/** Un jugador abre un POI solo con un personaje al lado: a esta distancia del borde de su ficha. */
const INTERACT_METERS = 1.5;

export interface MapViewOptions {
  /** El elemento que la vista llena; su tamaño es el de la vista. */
  container: HTMLElement;
  /** Lado de una celda, en píxeles de la imagen del mapa. */
  gridSize?: number;
  /** Con mouse la rueda hace zoom; con trackpad dos dedos desplazan y el pellizco hace zoom. */
  navigation?: 'mouse' | 'trackpad';
  /** Si quien mira puede mover este token. Sin esto, todos. */
  canMove?(token: MapToken): boolean;
  /** El campo visual, los pedidos de puerta y el menú no cambian con el turno. */
  controlsToken?(token: MapToken): boolean;
  onDoorRequest?(doorId: string, tokenId: string): void;
  limitDrag?(id: string, point: Point): { at: Point; drop: Point } | undefined;
  canAskDoor?(token: MapToken): boolean;
  onTokenDrag?(id: string, x: number, y: number): void;
  onPlayerPick?(id: string | undefined): void;
  onTokenDragCancel?(id: string): void;
  turnRuler?(id: string): { label: string; color: string } | null;
  onTokenDrop?(id: string, x: number, y: number): void;
  /** El puntero láser de quien mira, para contárselo a los demás (`showRemoteLaser` en sus pantallas). */
  onLaser?(state: LaserState): void;
  /** De dónde se lee la imagen de la niebla que guarda la escena (el nombre de una textura); sin esto, lo guardado es la dirección. */
  fogPictureUrl?(path: string): string;
  /** Quien mira lo hace como jugador: ve solo lo que ven sus tokens, y no ve las paredes dibujadas. Sin esto, como narrador. */
  playerView?(): boolean;
  /** Si el narrador tiene a la vista esa capa de marcas. Sin esto, todas. Al cambiar, avisar con `refreshLayers`. */
  layerShown?(layer: MapLayerId): boolean;
  /** Si quien mira puede editar paredes y luces. Sin esto, sí. */
  canEdit?(): boolean;
  /** Un aviso para quien usa el mapa, de los que dan las herramientas de Atlas. */
  onNotice?(message: string): void;
  /** Acciones de partida para un participante individual, sin permisos de edición de escena. */
  tokenActions?(id: string): MapMenuEntry[];
  pinActions?(id: string): MapMenuEntry[];
  onSight?(visible: (point: { x: number; y: number }) => boolean): void;
  /**
   * Un menú de las herramientas de Atlas (el de la niebla, con clic derecho) para mostrar en un punto
   * de la pantalla. Hay que llamar a `closed` cuando se cierra, se haya elegido algo o no. Devuelve si se abrió.
   */
  onMenu?(entries: MapMenuEntry[], position: { x: number; y: number }, closed: () => void): boolean;
  /** El panel de la luz que se configura, para dibujarlo; null cuando ya no hay. Con el mismo de antes, la luz se movió en la pantalla. */
  onLightPanel?(panel: LightPanel | null): void;
  /** La pantalla "Ajustes de iluminación" a mostrar, o que ya no hay. */
  onLightingSettings?(settings: LightingSettings | null): void;
  onForgetExplored?(): void;
  /** La pantalla de una chincheta (su nota para leer, o la chincheta para editarla), o que ya no hay. */
  onPinNote?(note: PinNote | null): void;
  /** Hay que sacar estos tokens de la escena (se borraron los elegidos): lo hace quien la guarda. */
  onTokensRemove?(ids: string[]): void;
  /**
   * El narrador cambió algo de estos tokens (su tamaño, su anillo, su visión…): lo aplica y lo
   * guarda quien guarda la escena. Sin esto, cambia solo acá.
   */
  onTokensChange?(ids: string[], changes: TokenChanges): void;
  /**
   * Hay que sumar estos tokens a la escena (las copias de un pegado o un duplicado): lo hace quien
   * la guarda, y devuelve sus ids en el mismo orden. Sin esto, se suman solo acá.
   */
  onTokensAdd?(tokens: TokenCopy[]): Promise<string[]>;
  /** El diálogo "Editar token" para dibujarlo; null cuando ya no hay. Con cada cambio en él llega uno nuevo. */
  onTokenDialog?(dialog: TokenDialog | null): void;
}

// En perspectiva la silueta de una ficha deja de ser un círculo. Las distancias
// de reglas siguen usando su centro en el plano, incluso fuera de la cámara.
type FloorRange =
  | { kind: 'silence'; tokenId: string; radius: number }
  | { kind: 'travel'; tokenId: string; x: number; y: number; radius: number; free: number };

interface TokenMarker {
  x: number; y: number; radius: number; halfHeight: number; topX: number; bottomX: number;
  caption: boolean; groundX: number; groundY: number;
}

/** La vista de un mapa de encuentro: fondo, grilla y tokens sobre un lienzo WebGL. */
export class MapView {
  readonly store: SceneStore;
  private readonly resizeObserver: ResizeObserver;
  private alignment: GridAlignment | null = null;

  /** El panel de la luz que se configura, para quien usa el motor. */
  private lightPanel: LightPanelHost | null = null;
  private zonePanel: LightZonePanelHost | null = null;
  private measurePanel: MeasurePanelHost | null = null;
  private dragDistance = { on: true };
  private unfollow: (() => void) | null = null;
  private lightingSettings: LightingSettingsHost | null = null;
  private tokenDialog: TokenDialogHost | null = null;
  private clipboard: TokenClipboard | null = null;
  private weather: Weather | null = null;
  private selection: SelectionManager | null = null;
  private canEdit: () => boolean = () => true;

  /** La regla que mide el arrastre de un token. */
  private dragRuler: DragRuler | null = null;
  private drawing: Drawing | null = null;
  private pins: Pins | null = null;
  private laser: Laser | null = null;
  private floorBounds: { x: number; y: number; width: number; height: number } | undefined;
  private readonly floorRanges = new Set<() => FloorRange | null>();
  private readonly tokenCues = { turn: '', hover: '', picked: '' };
  private markerPositions: ReadonlyMap<string, TokenMarker> | null = null;
  private readonly markerUpdates = new Set<() => void>();
  private stopProjection: (() => void) | undefined;
  private isPlayerView = () => false;
  private ownsToken: (token: MapToken) => boolean = () => false;
  private fogOpacity = DEFAULT_GM_FOG_OPACITY;

  private constructor(
    private readonly app: Application,
    private readonly scheduler: RenderScheduler,
    private readonly viewport: Viewport,
    private readonly map: MapImage,
    private readonly grid: GridSystem,
    private readonly tokens: TokenLayer,
    private readonly lighting: Lighting,
    private readonly tools: SceneTools,
    private readonly measuring: Measuring,
    private readonly atlas: AtlasStore,
    store: SceneStore,
    private readonly container: HTMLElement,
  ) {
    this.store = store;
    this.resizeObserver = new ResizeObserver(() => this.resize(container.clientWidth, container.clientHeight));
    this.resizeObserver.observe(container);
  }

  static async create(options: MapViewOptions): Promise<MapView> {
    installBrowserHost();
    const { container } = options;
    const gridSize = options.gridSize ?? 70;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const app = new Application();
    await app.init({
      preference: 'webgl',
      width,
      height,
      backgroundColor: 0x0e0d10,
      backgroundAlpha: 0, // WebGL debe admitir transparencia al componer sobre un mapa GLB.
      antialias: true,
      // La iluminación lee lo dibujado debajo de ella, y en WebGL eso pide dibujar a través de un buffer intermedio.
      useBackBuffer: true,
      autoDensity: true,
      resolution: window.devicePixelRatio || 1,
      powerPreference: 'high-performance',
      accessibilityOptions: { activateOnTab: false },
    });
    app.renderer.background.alpha = 1;
    container.appendChild(app.canvas);
    app.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    // Desde acá el lienzo se redibuja solo cuando algo cambió, no en cada cuadro.
    const scheduler = new RenderScheduler(app);

    const viewport = new Viewport({
      // El gesto que consume el mapa no debe desplazar la ficha que lo contiene.
      passiveWheel: false,
      screenWidth: width,
      screenHeight: height,
      events: app.renderer.events,
      ticker: app.ticker,
    });
    viewport.enableRenderGroup();
    app.stage.addChild(viewport);
    // Para ambos roles y todas las herramientas el izquierdo queda libre para interactuar.
    viewport.plugins.add('drag', new MouseDrag(viewport, { mouseButtons: 'right', pressDrag: true }));
    viewport.pinch();
    viewport.clampZoom({ minScale: MIN_ZOOM, maxScale: MAX_ZOOM });
    viewport.plugins.add('decelerate', new SmoothDecelerate(viewport));
    viewport.plugins.add('wheel', new SmoothWheelZoom(
      viewport,
      options.navigation === 'trackpad' ? { wheelZoom: false, trackpadPinch: true } : { wheelZoom: true, trackpadPinch: false },
    ));

    const map = new MapImage();
    viewport.addChild(map.layer);
    map.showEmpty(EMPTY_WORLD_CELLS.columns * gridSize, EMPTY_WORLD_CELLS.rows * gridSize);
    const initialGrid = squareGrid(gridSize);
    const grid = new GridSystem(app, viewport, map, initialGrid);

    const store = createSceneStore(initialGrid);
    // Antes que nadie: los tokens leen de la grilla el tamaño de celda con que se dibujan.
    store.subscribe((state, previous) => {
      if (state.grid !== previous.grid) grid.updateOptions(state.grid);
    });
    const changeTokens = (ids: string[], changes: TokenChanges): void => {
      if (options.onTokensChange) options.onTokensChange(ids, changes);
      else for (const id of ids) store.getState().patchToken(id, changes);
    };
    /** El marco de lo elegido se dibuja de nuevo: lo arma la vista, que todavía no existe. */
    const shown = { changed: (): void => undefined };
    /** La regla del arrastre se dibuja debajo de los tokens, cuya capa todavía no existe. */
    let draggingId: string | null = null;
    const ruler: { current: DragRuler | null } = { current: null };
    // Los POI se crean después que las fichas.
    const pinAt = { find: (_x: number, _y: number): boolean => false };
    const tokens = new TokenLayer({
      viewport,
      ticker: app.ticker,
      store,
      grid,
      requestRender: () => scheduler.requestRender(),
      pinAt: (x, y) => pinAt.find(x, y),
      canEdit: options.canEdit ?? (() => true),
      bounds: () => map.worldRect,
      snapOnDrop: () => atlas.store.getState().toolSwitches.selectSnap,
      canMove: (token) => isDecor(token)
        ? (options.canEdit?.() ?? true) && !options.playerView?.() && !token.resource.locked
        : (options.canMove?.(token) ?? true),
      limitDrag: (id, point) => options.limitDrag?.(id, point),
      onDrag: (id, x, y) => {
        lighting.hold(id, { x, y });
        measuring.current?.hold(id, { x, y });
        options.onTokenDrag?.(id, x, y);
      },
      onCancelDrag: (id) => {
        options.onTokenDragCancel?.(id);
        lighting.hold(id, null);
        measuring.current?.hold(id, null);
      },
      onDrop: (id, x, y) => {
        lighting.hold(id, null);
        measuring.current?.hold(id, null);
        options.onTokenDrop?.(id, x, y);
      },
      // La selección de Atlas: solo la tiene quien edita la escena.
      selection: {
        ids: () => ((options.canEdit?.() ?? true) ? atlas.store.getState().selectedIds : []),
        set: (ids) => {
          if (options.canEdit?.() ?? true) atlas.store.getState().setSelection(ids);
          else options.onPlayerPick?.(ids[0]);
        },
        more: (event) => picksMore(atlas.store.getState(), event),
      },
      onShownChange: () => shown.changed(),
      ruler: {
        begin: (tokenId, origin) => { draggingId = tokenId; ruler.current?.begin(tokenId, origin); },
        update: (position) => ruler.current?.update(position),
        end: () => { draggingId = null; ruler.current?.end(); },
      },
      measurement: () => resolveMeasurementSettings(undefined, atlasGrid(store.getState().grid)),
      // Girar es editar la escena: lo guarda quien la edita.
      turning: {
        allowed: () => options.canEdit?.() ?? true,
        free: (alt) => placesFreely(atlas.store.getState(), 'selectSnap', alt),
        accent: () => cssColorToHexNumber(getComputedStyle(document.body).getPropertyValue('--theme-accent').trim() || '#00ffff'),
        done: (ids, rotation) => changeTokens(ids, { rotation }),
      },
    });
    viewport.addChild(tokens.container);
    const playerView = options.playerView ?? (() => false);
    /** Las auras de los tokens que quien mira no ve tampoco se muestran: lo arma la regla, que todavía no existe. */
    const hidden = { changed: (_ids: ReadonlySet<string>): void => undefined };
    const controlsToken = options.controlsToken ?? options.canMove ?? (() => true);
    const lighting = new Lighting({
      app,
      viewport,
      store,
      bounds: () => map.worldRect && { width: map.worldRect.width, height: map.worldRect.height },
      albedo: () => map.texture,
      grid: () => grid,
      seesFor: (token) => !playerView() || controlsToken(token),
      playerView,
      onExploredTexture: (texture) => tools.memory.setTexture(texture),
      onSight: (visible, seesPin) => {
        const fog = tools.fog.getCommittedCoverage();
        pins.updateSight(seesPin);
        options.onSight?.(point => !fog?.covers(point) && visible(point));
      },
      onDoors: (ids) => tools.showPlayerDoors(ids),
      onSensed: (ids) => tokens.setSensed(ids),
      onHidden: (ids) => {
        tokens.setHidden(ids);
        hidden.changed(ids);
      },
    });
    // La niebla tapa el mapa, sus tokens y sus luces.
    const fogIndex = viewport.children.length;
    // Las paredes son una ayuda del narrador: van por encima de la iluminación para que se lean a oscuras.
    map.onChange(() => lighting.refresh());
    const atlas = createAtlasStore(store, {
      notice: (message) => options.onNotice?.(message),
      menu: (entries, position, closed) => options.onMenu?.(entries, position, closed) ?? false,
      removeTokens: (ids) => options.onTokensRemove?.(ids),
    });

    const tokenDialog = new TokenDialogHost({
      atlas,
      store,
      show: (dialog) => options.onTokenDialog?.(dialog),
      change: (id, changes) => changeTokens([id], changes),
    });

    const addCopies = async (copies: TokenCopy[]) => {
      if (options.onTokensAdd) return options.onTokensAdd(copies);
      const added = copies.map((copy) => ({ ...copy, id: crypto.randomUUID() }));
      for (const token of added) store.getState().putToken(token);
      return added.map((token) => token.id);
    };
    const copyFailed = (error: unknown) => {
      console.warn('map-engine: no se pudieron sumar las copias', error);
      options.onNotice?.('No se pudieron copiar los elementos seleccionados.');
    };
    const clipboard = new TokenClipboard({
      atlas,
      store,
      viewport,
      canvas: app.canvas,
      canEdit: () => !playerView() && (options.canEdit?.() ?? true),
      bounds: () => map.worldRect,
      add: addCopies,
      failed: copyFailed,
    });

    // Las mediciones van sobre la iluminación; los cuerpos de las áreas, debajo de los tokens.
    const measuring = { current: null as Measuring | null };
    hidden.changed = (ids) => measuring.current?.setHiddenTokens(ids);

    // El lápiz, antes que las herramientas: su clic se reparte primero.
    const drawing = new Drawing({
      viewport,
      atlas,
      grid,
      bounds: () => map.worldRect && { width: map.worldRect.width, height: map.worldRect.height },
      canEdit: options.canEdit ?? (() => true),
      playerView,
      tokenAt: (x, y) => tokens.hitTest(x, y),
      requestRender: () => scheduler.requestRender(),
    });
    // La regla, después del lápiz (que es quien olvida lo que tomó el clic anterior) y antes que las herramientas.
    measuring.current = new Measuring({
      viewport,
      canvas: app.canvas,
      atlas,
      grid,
      bounds: () => map.worldRect && { width: map.worldRect.width, height: map.worldRect.height },
      playerView,
      canEdit: options.canEdit ?? (() => true),
      tokenAt: (x, y) => tokens.hitTest(x, y),
      requestRender: () => scheduler.requestRender(),
    });

    const tools = new SceneTools({
      tokenActions: (id) => options.tokenActions?.(id) ?? [],
      canMove: controlsToken,
      canAskDoor: options.canAskDoor ?? controlsToken,
      askDoor: (doorId, tokenId) => options.onDoorRequest?.(doorId, tokenId),
      mapImage: () => map.imageSize ? map : null,
      app,
      viewport,
      store,
      canEdit: options.canEdit ?? (() => true),
      setTokensInteractive: (on) => tokens.setInteractive(on),
      bounds: () => map.worldRect && { width: map.worldRect.width, height: map.worldRect.height },
      playerView,
      layerShown: (layer) => options.layerShown?.(layer) ?? true,
      atlas,
      drawing,
      tokenAt: (x, y) => tokens.hitTest(x, y),
      decorAt: (x, y) => tokens.decorAt(x, y),
      duplicateDecor: ({ id: _id, resource, ...copy }) => {
        const step = grid.gridSize;
        const shifted = (pos: number, limit = Infinity) => pos + step < limit ? pos + step : Math.max(0, pos - step);
        const x = shifted(copy.x, map.worldRect?.width);
        const y = shifted(copy.y, map.worldRect?.height);
        void addCopies([{ ...copy, x, y, resource: { ...resource, locked: false } }]).catch(copyFailed);
      },
      changeTokens,
      editToken: (id) => tokenDialog.edit(id),
      fogPictureUrl: (path) => options.fogPictureUrl?.(path) ?? path,
      duplicateLights: (ids) => void clipboard.duplicate(ids),
      duplicateTokens: (ids) => void clipboard.duplicate(ids),
      copyTokens: (ids) => void clipboard.copy(ids),
      editExplored: (edit) => lighting.editExplored(edit),
      requestRender: () => scheduler.requestRender(),
      cancelMeasuring: () => measuring.current?.cancel() ?? false,
    });
    // El Narrador ve todos los POI. En vista de jugador los filtra la visión confirmada.
    const pins = new Pins({
      viewport,
      canvas: app.canvas,
      atlas,
      scene: store,
      bounds: () => map.worldRect && { width: map.worldRect.width, height: map.worldRect.height },
      playerView,
      canEdit: options.canEdit ?? (() => true),
      pinActions: id => options.pinActions?.(id) ?? [],
      fogCoverage: () => tools.fog.getCommittedCoverage(),
      reachingToken: (pin) => {
        const state = store.getState();
        const reach = INTERACT_METERS * state.grid.size / state.grid.metersPerCell;
        const walls = blockingWalls(state);
        return Object.values(state.tokens).find((token) => {
          if (token.hidden || isDecor(token) || !controlsToken(token)) return false;
          const radius = Math.max(0.5, tokenDiameterInCells(token.size)) * state.grid.size / 2;
          if (Math.hypot(token.x - pin.x, token.y - pin.y) - radius > reach) return false;
          // El POI puede estar pegado a una pared: se mira la línea, sin el margen del cuerpo.
          const barriers = movementBarriers(walls, map.worldRect, token);
          return reaches({ ...barriers, gap: 0.01 }, token, pin);
        })?.id ?? null;
      },
      show: (note) => options.onPinNote?.(note),
      requestRender: () => scheduler.requestRender(),
    });
    viewport.addChildAt(tools.fog.layer, fogIndex);
    // La roca oscurecida del modo salas va debajo de las paredes.
    viewport.addChildAt(tools.rooms.view, viewport.getChildIndex(tools.editor.layer));
    map.onChange(() => {
      tools.refresh();
      tools.mapChanged();
      pins.mapChanged();
    });

    // Antes que el clima, que se pone justo debajo de la iluminación: queda encima de lo dibujado.
    drawing.place({ map: map.layer, lighting: lighting.layer, fog: tools.fog.layer });
    const weather = new Weather({ app, viewport, store, map, lightingLayer: lighting.layer });
    // Como en Atlas (`TokenRenderer`): mide con las reglas de movimiento del mapa y la velocidad del token.
    const dragDistance = { on: true };
    class TurnRulerView extends DragRulerView {
      override draw(...args: Parameters<DragRulerView['draw']>): void {
        const move = draggingId && options.turnRuler?.(draggingId);
        if (move) { args[1] = move.label; args[4] = move.color; }
        super.draw(...args);
      }
    }
    ruler.current = new DragRuler(new TurnRulerView(viewport, tokens.container), grid, atlas.store, atlas.measurement, () => true, () => dragDistance.on, atlas.movement);
    const view = new MapView(app, scheduler, viewport, map, grid, tokens, lighting, tools, measuring.current, atlas, store, container);
    view.isPlayerView = playerView;
    view.ownsToken = controlsToken;
    view.dragRuler = ruler.current;
    view.drawing = drawing;
    view.pins = pins;
    pinAt.find = (x, y) => pins.pinAt(x, y) !== null;
    view.laser = new Laser({ app, viewport, atlas, send: (state) => options.onLaser?.(state), requestRender: () => scheduler.requestRender() });
    view.weather = weather;
    view.tokenDialog = tokenDialog;
    view.clipboard = clipboard;
    // Un token que se arrastra o se acomoda lleva consigo su marco de elegido (`requestSelectionOverlay` de Atlas).
    shown.changed = () => view.selection?.updateSelectionOverlay();
    view.canEdit = options.canEdit ?? (() => true);
    view.syncSelection();
    // El panel de una luz, el de una zona de luz y el de una medición van en el mismo lugar: se muestra el último que se abrió.
    const panels: { light: LightPanel | null; zone: LightPanel | null; measure: LightPanel | null } = { light: null, zone: null, measure: null };
    const showPanel = (which: keyof typeof panels, panel: LightPanel | null): void => {
      panels[which] = panel;
      options.onLightPanel?.(panels.measure ?? panels.zone ?? panels.light);
    };
    view.lightPanel = new LightPanelHost({ viewport, canvas: app.canvas, atlas, show: (panel) => showPanel('light', panel) });
    view.zonePanel = new LightZonePanelHost({ viewport, canvas: app.canvas, atlas, show: (panel) => showPanel('zone', panel) });
    const measures = measuring.current;
    view.lightingSettings = new LightingSettingsHost({ store, forgetExplored: () => options.onForgetExplored?.(), show: (settings) => options.onLightingSettings?.(settings) });
    view.dragDistance = dragDistance;
    // Una medición que sigue a un token se acomoda cuando el token se mueve o gira (`followTokensWithMeasures`
    // de Atlas). La escribe quien puede editar la escena, también cuando el token lo movió un jugador.
    const canEdit = options.canEdit ?? (() => true);
    view.unfollow = followTokensWithMeasures({
      ...atlas.store,
      subscribe: (listener) => atlas.store.subscribe((state, previous) => {
        if (canEdit()) listener(state, previous);
      }),
    });
    view.measurePanel = new MeasurePanelHost({ viewport, canvas: app.canvas, atlas, tokensIn: (id) => measures.tokensIn(id), show: (panel) => showPanel('measure', panel) });
    view.fit();
    return view;
  }

  /** Muestra la imagen de `url` como fondo, o el mundo vacío si no hay, y encuadra el mapa entero. */
  async setBackground(url: string | null): Promise<void> {
    if (url) await this.map.showImage(url);
    else {
      const { size } = this.store.getState().grid;
      this.map.showEmpty(EMPTY_WORLD_CELLS.columns * size, EMPTY_WORLD_CELLS.rows * size);
    }
    this.fit();
  }

  /**
   * El recuadro y el lazo de la herramienta Mover de Atlas (`SelectionManager`), y lo elegido marcado
   * en el mapa: los tiene quien edita la escena. Un jugador no elige ni borra tokens.
   */
  private syncSelection(): void {
    const wanted = this.canEdit();
    if (wanted === !!this.selection) return;
    if (!wanted) {
      this.atlas.store.getState().clearSelection();
      this.selection?.destroy();
      this.selection = null;
      return;
    }
    const selection = new SelectionManager(this.viewport, () => this.tokens.containers(), this.atlas.store, new EventEmitter());
    selection.setTokenFinder({
      hitTestTokens: (x, y) => this.tokens.hitTest(x, y),
      tokensNear: () => Object.keys(this.tokens.containers()),
    });
    if (this.drawing) selection.setAnnotationHost(this.drawing.selectionHost);
    this.selection = selection;
  }

  /** Vuelve a leer qué capas de marcas tiene a la vista el narrador (`layerShown`). */
  refreshLayers(): void {
    this.tools.refresh();
  }

  /** Vuelve a leer quién puede mover cada token (cambió el rol de quien mira). */
  refreshPermissions(): void {
    this.syncSelection();
    this.tokens.refreshPermissions();
    this.tools.refresh();
    this.drawing?.refresh();
    this.lighting.refresh();
    this.measuring.refresh();
    this.pins?.refresh();
  }

  /** La herramienta que usa el puntero sobre el mapa. */
  get tool(): SceneTool {
    return this.tools.tool;
  }

  setTool(tool: SceneTool): void {
    this.tools.setTool(tool);
  }

  /** El tipo de luz (`candle`, `torch`, `lantern`, `magical`) que pone la herramienta de luz. */
  setLightKind(kind: string): void {
    this.tools.setLightKind(kind);
  }

  /** El imán de la herramienta de iluminación fuera del modo salas: las esquinas de los muros caen en el extremo de un muro cercano (Alt hace lo contrario). */
  setLightingSnap(on: boolean): void {
    this.tools.setLightingSnap(on);
  }

  /** Cómo se dibuja un muro: de esquina en esquina, o a mano alzada. */
  setWallDraw(mode: 'point-to-point' | 'freeform'): void {
    this.tools.setWallDraw(mode);
  }

  /** El pincel del modo salas (el menú "Más" de su barra: `RoomMoreMenu` de Atlas). */
  get roomBrush(): RoomBrush {
    return this.tools.roomBrush;
  }

  setRoomBrush(changes: Partial<RoomBrush>): void {
    this.tools.setRoomBrush(changes);
  }

  /** Qué hace el modo salas y con qué forma; `snap` es su imán: las esquinas caen en la grilla (Mayús hace lo contrario). */
  setRoomChoice(choice: RoomChoice): void {
    this.tools.setRoomChoice(choice);
  }

  /** Qué hace la herramienta de niebla (tapar o destapar), con qué forma y con qué tamaño de pincel. */
  setFogChoice(choice: FogChoice): void {
    this.tools.setFogChoice(choice);
  }

  /** Con qué forma mide la regla: `ruler`, `circle`, `cone`, `square` o `line`. */
  setMeasureMode(mode: MeasureMode): void {
    this.measuring.setTool({ mode });
  }

  /** Lo que eligió la regla (`measureTool` de Atlas): si lo medido se conserva, si lo ven los jugadores, su color y su efecto. */
  get measureTool(): MeasureToolOptions {
    return this.measuring.tool;
  }

  setMeasureTool(changes: Partial<MeasureToolOptions>): void {
    this.measuring.setTool(changes);
  }

  /** Si hay algo conservado en el mapa (mediciones y auras): lo que "Borrar" saca. */
  get hasKeptMeasures(): boolean {
    return this.measuring.kept.length > 0;
  }

  /** Saca todo lo que se conserva en el mapa, en un paso de deshacer (`clearMeasures` de Atlas). */
  clearMeasures(): void {
    this.measuring.clear();
  }

  /** Si un token que se arrastra muestra cuánto se movió (`dragDistance` de los ajustes de Atlas, sin su "en combate"). */
  get showsDragDistance(): boolean {
    return this.dragDistance.on;
  }

  setShowsDragDistance(on: boolean): void {
    this.dragDistance.on = on;
  }

  /** Los interruptores de la regla: sus puntos caen en la grilla (`measureSnap`). */
  get measureSnap(): boolean {
    return this.atlas.store.getState().toolSwitches.measureSnap;
  }

  setMeasureSnap(on: boolean): void {
    this.atlas.setToolSwitch('measureSnap', on);
  }

  /** Qué hace el modo de zonas exploradas (revelar u olvidar), con qué forma y con qué tamaño de pincel. */
  setMemoryChoice(choice: MemoryChoice): void {
    this.tools.setMemoryChoice(choice);
  }

  /** Marca todo el mapa como explorado. Devuelve si cambió algo (hace falta la iluminación prendida). */
  revealAllExplored(): boolean {
    return this.lighting.editExplored({ mode: 'reveal', area: 'everything' });
  }

  /** Abre la pantalla "Ajustes de iluminación" (la página Iluminación de la paleta de Atlas). */
  openLightingSettings(): void {
    this.lightingSettings?.open();
  }

  /** Hace olvidar todo lo explorado. */
  resetExplored(): void {
    this.lighting.resetExplored();
  }

  setPreviewMemory(mask: string | null): void {
    this.lighting.setPreviewMemory(mask);
  }

  setSceneMemory(narrator: boolean, manual: string | null): void {
    this.lighting.setSceneMemory(narrator, manual);
  }

  /** Toma lo explorado que se guardó desde otra pantalla: lo reemplaza (`replace`) o lo suma a lo visto acá. */
  takeExplored(mask: string | null, replace: boolean): void {
    this.lighting.takeExplored(mask, replace);
  }

  /** Antes de cerrar la escena: lo explorado que todavía no pasó al estado pasa ahora, para que se guarde. */
  flushExplored(): void {
    this.lighting.flushExplored();
  }

  /** Tapa todo el mapa con niebla. Devuelve si había mapa que tapar. */
  coverAllFog(): boolean {
    const rect = this.map.worldRect;
    if (!rect || !(rect.width > 0) || !(rect.height > 0)) return false;
    this.store.getState().coverAllFog({ x: 0, y: 0, width: rect.width, height: rect.height });
    return true;
  }

  /** Quita toda la niebla del mapa. */
  clearFog(): void {
    this.store.getState().clearFog();
  }

  /** Tapa cada sala que cierran los muros y todavía no tiene niebla, en un paso (`hideRooms` de Atlas). Dice cuántas salas hay y cuántas tapó; null si no hay mapa. */
  hideRooms(): { rooms: number; hidden: number } | null {
    const rect = this.map.worldRect;
    if (!rect) return null;
    return this.atlas.store.getState().hideRooms({ x: 0, y: 0, width: rect.width, height: rect.height }, this.tools.fog.getCommittedCoverage()?.shape);
  }

  /** Si los muros del mapa cierran alguna sala: sin eso, ni la forma Sala ni "Ocultar todas las salas" tienen qué hacer. */
  get hasRoomWalls(): boolean {
    return hasRoomWalls(wallList(this.atlas.store.getState().objects.walls));
  }

  /** Cómo se ve la niebla de la escena: lisa, o una imagen estirada sobre el mapa o en mosaico (`fogLook` de Atlas). */
  get fogLook(): FogLook {
    return this.atlas.store.getState().fogLook;
  }

  setFogLook(look: FogLook): void {
    this.atlas.store.getState().setFogLook(look);
    this.scheduler.requestRender();
  }

  /** Cuán opaca es la niebla para el narrador, de 0.1 a 1 (`gmFogOpacity` de Atlas); la de los jugadores siempre tapa. */
  get gmFogOpacity(): number {
    return this.fogOpacity;
  }

  setGmFogOpacity(opacity: unknown): void {
    this.fogOpacity = readGmFogOpacity(opacity);
    this.tools.fog.setGmOpacity(this.fogOpacity);
    this.scheduler.requestRender();
  }

  /** Los interruptores de la niebla: sus esquinas caen en la grilla y los muros (`fogSnap`), y un rectángulo es un cuadrado (`fogConstrain`). */
  get fogSnap(): boolean {
    return this.atlas.store.getState().toolSwitches.fogSnap;
  }

  setFogSnap(on: boolean): void {
    this.atlas.setToolSwitch('fogSnap', on);
  }

  get fogConstrain(): boolean {
    return this.atlas.store.getState().toolSwitches.fogConstrain;
  }

  setFogConstrain(on: boolean): void {
    this.atlas.setToolSwitch('fogConstrain', on);
  }

  /** Si el mapa tiene niebla. */
  get hasFog(): boolean {
    return Object.keys(this.store.getState().fog).length > 0;
  }

  /** Deshace el último cambio de muros, luces o niebla hecho acá. */
  undo(): void {
    getHistoryStore(this.store)?.getState().undo();
  }

  redo(): void {
    getHistoryStore(this.store)?.getState().redo();
  }

  /** Cuántos pasos hay para deshacer y para rehacer. */
  get history(): { undo: number; redo: number } {
    const state = getHistoryStore(this.store)?.getState();
    return { undo: state?.pastStates.length ?? 0, redo: state?.futureStates.length ?? 0 };
  }

  /** Avisa cuando cambia lo que se puede deshacer o rehacer. Devuelve cómo dejar de escuchar. */
  onHistoryChange(listener: () => void): () => void {
    return getHistoryStore(this.store)?.subscribe(listener) ?? (() => undefined);
  }

  /**
   * Suprimir: borra las paredes y las luces seleccionadas, o, con la herramienta Mover, los tokens
   * elegidos (`deleteSelected` de Atlas). Devuelve si había algo.
   */
  deleteSelection(): boolean {
    if (this.tools.deleteSelection()) return true;
    // Sobre el punto de una línea dibujada, Suprimir saca ese punto.
    if (this.drawing?.handleDelete()) return true;
    // Sobre la manija de una medición conservada, o con su panel abierto, la saca.
    if (this.measuring.handleDelete()) return true;
    if (this.tools.tool !== 'move' && this.tools.tool !== 'draw') return false;
    const { selectedIds, removeObjects } = this.atlas.store.getState();
    if (selectedIds.length === 0) return false;
    removeObjects([...selectedIds]);
    return true;
  }

  /**
   * Copiar, cortar, pegar y duplicar tokens y luces con Mover e Iluminación, como las teclas
   * de Atlas (`useMapClipboardHotkeys`). Copiar y cortar devuelven si había algo elegido.
   */
  copySelection(): boolean {
    if (!this.clipboard?.hasSelection) return false;
    void this.clipboard?.copy();
    return true;
  }

  cutSelection(): boolean {
    if (!this.clipboard?.hasSelection) return false;
    void this.clipboard?.cut();
    return true;
  }

  /** Pega lo copiado donde está el puntero, o en el medio de lo que se ve. */
  pasteClipboard(): void {
    void this.clipboard?.paste();
  }

  duplicateSelection(): boolean {
    if (!this.clipboard?.hasSelection) return false;
    void this.clipboard?.duplicate();
    return true;
  }

  /** Enter: cierra lo que la herramienta tenía a medio trazar. Devuelve si había algo. */
  confirmTool(): boolean {
    return this.tools.confirm();
  }

  /** Escape: deja lo que la herramienta tenía a medio hacer. Devuelve si había algo. */
  cancelTool(): boolean {
    return this.tools.cancel();
  }

  /** Adelanta el efecto del deslizador localmente hasta que se suelte y se guarde. */
  previewGridOpacity(percent: number): void {
    if (!this.alignment) this.grid.setGridOpacity(percent / 100);
  }

  /** Si la escena tiene una imagen de fondo a la vista. */
  get hasBackground(): boolean {
    return this.map.imageSize !== null;
  }

  /**
   * Abre la alineación de la grilla sobre la imagen de fondo. Mientras dura, el puntero mide y los
   * tokens no se agarran. `onChange` oye en qué anda; lo que encuentra se lee de `result`.
   */
  startGridAlignment(onChange: (state: GridAlignmentState) => void): GridAlignment {
    this.endGridAlignment();
    this.tools.setTool('move');
    this.tokens.setInteractive(false);
    this.alignment = new GridAlignment({
      app: this.app,
      viewport: this.viewport,
      grid: this.grid,
      map: this.map,
      sceneGrid: () => this.store.getState().grid,
      addOverlay: (overlay) => {
        this.viewport.addChildAt(overlay, this.viewport.getChildIndex(this.tokens.container));
        return () => { overlay.parent?.removeChild(overlay); };
      },
      bareMap: () => {
        const { tokens, walls, lights, lighting } = this.store.getState();
        return !lighting.enabled && [tokens, walls, lights].every((items) => Object.keys(items).length === 0);
      },
      onChange,
    });
    return this.alignment;
  }

  /** Cierra la alineación: la grilla vuelve a ser la guardada en la escena. */
  endGridAlignment(): void {
    if (!this.alignment) return;
    this.alignment.destroy();
    this.alignment = null;
    this.tokens.setInteractive(true);
    this.scheduler.requestRender();
  }

  /** Los tokens elegidos con la herramienta Mover (`selectedIds` de Atlas). */
  get selectedTokens(): readonly string[] {
    const { tokens } = this.store.getState();
    return this.atlas.store.getState().selectedIds.filter((id) => tokens[id]);
  }

  /**
   * Lo que muestra la barra del lápiz (`shownStyle` de Atlas): el estilo de los dibujos y textos
   * elegidos, y si no hay, el del lápiz. Donde los elegidos difieren, el campo vale `'mixed'`.
   */
  get drawStyle(): ShownStyle {
    const state = this.atlas.store.getState();
    return shownStyle(state.drawTool, selectedAnnotations(state), drawCell(state.grid));
  }

  /**
   * Se eligió algo en la barra del lápiz (`pickDrawStyle` de Atlas): lo toman los dibujos y textos
   * elegidos, en un paso de deshacer, y con el lápiz en la mano pasa a ser con lo que se dibuja.
   */
  pickDrawStyle<Field extends StyleField>(field: Field, value: DrawStyle[Field]): void {
    pickDrawStyle(this.atlas.store, field, value);
  }

  /** Los símbolos que pone el modo Sello, en sus grupos (`PIN_ICON_GROUPS` de Atlas), cada uno con su silueta sobre un lienzo de 512×512. */
  get stampIcons(): { name: string; icons: { id: string; name: string; path: string }[] }[] {
    return PIN_ICON_GROUPS.map((group) => ({ name: group.name, icons: group.places.map((place) => ({ id: place.id, name: place.name, path: PIN_ICON_PATHS[place.id] })) }));
  }

  /** Con qué dibuja el lápiz: su modo, su color, su tamaño y lo demás que elige su barra (`DrawToolChoices` de Atlas). */
  get drawTool(): DrawToolChoices {
    return this.atlas.store.getState().drawTool;
  }

  setDrawTool(changes: Partial<DrawToolChoices>): void {
    this.atlas.setDrawTool(changes);
  }

  /** Avisa cuando cambia lo que muestra la barra del lápiz (lo que eligió, o lo dibujado que está elegido); devuelve cómo dejar de avisar. */
  onDrawToolChange(listener: () => void): () => void {
    return this.atlas.store.subscribe((state, before) => {
      if (state.drawTool !== before.drawTool || state.selectedIds !== before.selectedIds || state.objects.drawings !== before.objects.drawings || state.objects.texts !== before.objects.texts) listener();
    });
  }

  /** Saca dibujos y textos de la escena, los trabados también (`clearAnnotations` de Atlas): los de arriba de los tokens, o todos. */
  clearDrawings(scope: 'above' | 'level'): void {
    this.atlas.store.getState().clearAnnotations(scope);
  }

  /** Avisa cuando cambia lo elegido, el modo de elegir o "Seleccionar más"; devuelve cómo dejar de avisar. */
  onSelectionChange(listener: () => void): () => void {
    return this.atlas.store.subscribe((state, before) => {
      if (state.selectedIds !== before.selectedIds || state.selectionMode !== before.selectionMode || state.selectMore !== before.selectMore) listener();
    });
  }

  /** Elige todos los tokens que se ven, como "Seleccionar todo" de Atlas (`selectAllTokens`). */
  selectAllTokens(): void {
    const ids = Object.entries(this.tokens.containers()).filter(([, root]) => root.visible).map(([id]) => id);
    if (ids.length > 0) this.atlas.store.getState().setSelection(ids);
  }

  /** Escape: suelta lo elegido. Devuelve si había algo. */
  clearSelection(): boolean {
    const state = this.atlas.store.getState();
    if (state.selectedIds.length === 0) return false;
    state.clearSelection();
    return true;
  }

  /** Con qué elige el recuadro de la herramienta Mover: un rectángulo (`box`) o un lazo. */
  get selectionMode(): 'box' | 'lasso' {
    return this.atlas.store.getState().selectionMode;
  }

  setSelectionMode(mode: 'box' | 'lasso'): void {
    this.atlas.store.getState().setSelectionMode(mode);
  }

  /** "Seleccionar más": cada clic o recuadro suma a lo elegido en vez de reemplazarlo. */
  get selectMore(): boolean {
    return this.atlas.store.getState().selectMore;
  }

  setSelectMore(on: boolean): void {
    this.atlas.store.getState().setSelectMore(on);
  }

  /** Efecto de vista del encuentro. No cambia la altura ni las coordenadas de juego. */
  setFlyingTokens(ids: ReadonlySet<string>): void {
    this.tokens.setFlyingTokens(ids);
  }

  /** Visibilidad actual para el disparador de un POI revelado. */
  pinVisible(id: string): boolean {
    return this.pins?.isVisible(id) ?? false;
  }

  centerPin(id: string): void {
    const pin = this.store.getState().pins[id];
    if (!pin) return;
    this.viewport.moveCenter(pin.x, pin.y);
    this.scheduler.requestRender();
  }

  /** La iniciativa sólo mueve la cámara local. No selecciona ni mueve al personaje. */
  centerToken(id: string): boolean {
    const token = this.tokens.visibleToken(id);
    if (!token) return false;
    this.viewport.moveCenter(token.x, token.y);
    this.scheduler.requestRender();
    return true;
  }

  /** La pantalla determina qué radios corresponden al rol y al turno actuales. */
  trackFloorRange(read: () => FloorRange | null): () => void {
    this.floorRanges.add(read);
    return () => { this.floorRanges.delete(read); };
  }

  /** Señales locales de la interfaz. No modifican la ficha ni las luces de la escena. */
  setTokenCue(kind: 'turn' | 'hover' | 'picked', id?: string | null): void {
    this.tokenCues[kind] = id ?? '';
  }

  projectTokenMarkers(positions: ReadonlyMap<string, TokenMarker> | null): void {
    if (!positions && !this.markerPositions) return;
    this.markerPositions = positions;
    for (const update of this.markerUpdates) update();
  }

  /** Un aura puede seguir en pantalla aunque su centro ya esté fuera. El margen en
   * píxeles de mundo no revela tokens ocultos ni fuera del campo de visión. */
  followToken(id: string, place: (x: number, y: number, radius: number, scale: number, lift: number, marker?: TokenMarker) => void,
    areaRadius = 0): () => void {
    let lastX = NaN, lastY = NaN, lastRadius = NaN, lastLift = NaN;
    let previous: TokenMarker | null | undefined = null;
    const update = () => {
      if (this.markerPositions) {
        const marker = this.markerPositions.get(id);
        if (marker === previous && Number.isNaN(lastRadius)) return;
        previous = marker;
        lastRadius = NaN;
        if (marker) place(marker.x, marker.y, marker.radius, 1, 0, marker);
        else place(0, 0, 0, 1, 0);
        return;
      }
      previous = null;
      // Las marcas de la mesa (número, estados) no acompañan a una ficha que solo se percibe.
      const token = this.tokens.isSensed(id) ? null : this.tokens.visibleToken(id);
      if (!token) {
        if (lastRadius !== 0) place(0, 0, 0, this.viewport.scale.x, 0);
        lastRadius = 0;
        return;
      }
      const { x, y } = this.viewport.toScreen(token.x, token.y);
      const radius = token.radius * this.viewport.scale.x;
      const { width, height } = this.app.screen;
      const lift = token.lift * this.viewport.scale.x;
      const extent = Math.max(radius, areaRadius * this.viewport.scale.x);
      const centerY = areaRadius ? y + lift : y;
      const shown = x + extent > 0 && centerY + extent > 0 && x - extent < width && centerY - extent < height;
      const r = shown ? radius : 0;
      if (x === lastX && y === lastY && r === lastRadius && lift === lastLift) return;
      lastLift = lift;
      lastX = x;
      lastY = y;
      lastRadius = r;
      place(x, y, r, this.viewport.scale.x, lift);
    };
    const flat = () => { if (!this.markerPositions) update(); };
    update();
    this.markerUpdates.add(update);
    this.app.ticker.add(flat);
    return () => { this.markerUpdates.delete(update); this.app.ticker.remove(flat); };
  }

  /** Los sentidos encendidos por un poder, por ficha (`Lighting.setSenses`). */
  setSenses(lit: ReadonlyArray<readonly [string, readonly string[]]>): void {
    this.lighting.setSenses(lit);
  }

  setShrouds(lights: readonly ShroudLight[]): void {
    this.lighting.setShrouds(lights);
  }

  private worldPoint(clientX: number, clientY: number): Point {
    const rect = this.app.canvas.getBoundingClientRect();
    return this.viewport.toWorld((clientX - rect.left) * this.app.screen.width / rect.width,
      (clientY - rect.top) * this.app.screen.height / rect.height);
  }

  /** Ignorar el margen exterior en vez de señalar el borde de la imagen. */
  pingPosition(clientX: number, clientY: number): Point | null {
    const { x, y } = this.worldPoint(clientX, clientY);
    const bounds = this.map.worldRect;
    return bounds && x >= 0 && x <= bounds.width && y >= 0 && y <= bounds.height ? { x, y } : null;
  }

  /** Centro de una fuente libre en coordenadas del mapa, limitado a la imagen. */
  lightPosition(clientX: number, clientY: number): { x: number; y: number } {
    const point = this.worldPoint(clientX, clientY);
    const bounds = this.map.worldRect;
    return { x: Math.max(0, Math.min(point.x, bounds?.width ?? Infinity)),
      y: Math.max(0, Math.min(point.y, bounds?.height ?? Infinity)) };
  }

  /** Durante el arrastre medir hasta la misma casilla que se confirmaría al soltar. */
  travelLeg(path: Point[], point: Point, previewSize?: number, remaining?: number, tokenId?: string) {
    const state = this.store.getState();
    const { size, metersPerCell } = state.grid;
    const limits = movementLimits(this.canEdit(), blockingWalls(state), this.map.worldRect, tokenId ? state.tokens[tokenId] : undefined);
    const end = previewSize === undefined || !this.selectSnap ? point : dropPosition(limits, point, previewSize, this.grid);
    if (remaining !== undefined) return explorationLeg(limits, path, point, end, metersPerCell / size, remaining);
    return travelLeg(limits, path, point, end, metersPerCell / size);
  }

  followLight(light: ShroudLight, place: (x: number, y: number, diameter: number) => void): () => void {
    return this.followArea(light, place);
  }

  followArea(light: { x: number; y: number; diameter: number }, place: (x: number, y: number, diameter: number) => void): () => void {
    let lastX = NaN, lastY = NaN, lastSize = NaN;
    const update = () => {
      const { x, y } = this.viewport.toScreen(light.x, light.y);
      const grid = this.store.getState().grid;
      const size = light.diameter * grid.size / grid.metersPerCell * this.viewport.scale.x;
      if (lastX === x && lastY === y && lastSize === size) return;
      lastX = x;
      lastY = y;
      lastSize = size;
      place(x, y, size);
    };
    update();
    this.app.ticker.add(update);
    return () => { this.app.ticker.remove(update); };
  }

  /** El aviso sigue a la puerta con el zoom y el desplazamiento del mapa. */
  followDoor(id: string, place: (x: number, y: number, radius: number) => void): () => void {
    let lastX = NaN, lastY = NaN, lastRadius = NaN;
    const update = () => {
      const wall = this.store.getState().walls[id];
      if (!wall) return;
      const { x, y } = this.viewport.toScreen((wall.x1 + wall.x2) / 2, (wall.y1 + wall.y2) / 2);
      const radius = BADGE_SHARE * this.grid.gridSize * this.viewport.scale.x;
      if (x === lastX && y === lastY && radius === lastRadius) return;
      lastX = x;
      lastY = y;
      lastRadius = radius;
      place(x, y, radius);
    };
    // Centrar y encuadrar también mueven la cámara, sin emitir un gesto de desplazamiento.
    update();
    this.app.ticker.add(update);
    return () => { this.app.ticker.remove(update); };
  }

  centerDoor(id: string): void {
    const wall = this.store.getState().walls[id];
    if (!wall) return;
    this.viewport.moveCenter((wall.x1 + wall.x2) / 2, (wall.y1 + wall.y2) / 2);
    this.scheduler.requestRender();
  }

  /** Mantener el punto de mira al volver del tablero en perspectiva. */
  centerFloor(x: number, y: number): void {
    this.viewport.moveCenter(x, y);
    this.scheduler.requestRender();
  }

  /** Encuadra el mapa entero. */
  fit(): void {
    const rect = this.map.worldRect;
    if (this.floorBounds) {
      const fit = mapFit(this.viewport, this.floorBounds);
      this.viewport.setZoom(fit.scale);
      this.viewport.moveCenter(fit.x, fit.y);
    } else if (rect) fitMapRect(this.viewport, rect);
    this.measuring.zoomed();
  }

  /** Casillas cercanas al centro de la cámara, en anillos. No pisar tokens ni salir del mapa. */
  freeTokenSpots(count: number): { x: number; y: number }[] {
    const spots: { x: number; y: number }[] = [];
    const bounds = this.map.worldRect;
    const size = this.grid.gridSize;
    if (!(size > 0) || count <= 0) return spots;
    const occupied = Object.values(this.store.getState().tokens);
    const center = this.viewport.center;
    const cx = bounds ? Math.min(bounds.width, Math.max(0, center.x)) : center.x;
    const cy = bounds ? Math.min(bounds.height, Math.max(0, center.y)) : center.y;
    const start = this.grid.snapTokenCenter(cx, cy, 1);
    const limit = bounds ? 1 + Math.ceil(Math.max(bounds.width, bounds.height) / size)
      : occupied.length + count;
    const trySpot = (dx: number, dy: number) => {
      if (spots.length >= count) return;
      const p = this.grid.snapTokenCenter(start.x + dx * size, start.y + dy * size, 1);
      if (bounds && (p.x < 0 || p.y < 0 || p.x >= bounds.width || p.y >= bounds.height)) return;
      if (occupied.some((t) => Math.hypot(t.x - p.x, t.y - p.y) < size * t.size - 0.01)) return;
      if (!spots.some((t) => Math.hypot(t.x - p.x, t.y - p.y) < size - 0.01)) spots.push(p);
    };
    trySpot(0, 0);
    for (let r = 1; spots.length < count && r <= limit; r++) {
      for (let i = -r; i < r && spots.length < count; i++) {
        trySpot(r, i);
        trySpot(-i, r);
        trySpot(-r, -i);
        trySpot(i, -r);
      }
    }
    return spots;
  }

  /** Dónde queda, ajustado a la grilla, un token de `tokenSize` puesto en el centro de lo que se ve. */
  snappedCenter(tokenSize = 1): { x: number; y: number } {
    const { x, y } = this.viewport.center;
    return this.grid.snapTokenCenter(x, y, tokenSize);
  }

  /** Otro está arrastrando el token `id` y va por `x`, `y`. */
  /** El puntero láser de otro, como llegó en su aviso. */
  showRemoteLaser(laser: RemoteLaser): void {
    this.laser?.showRemote(laser);
  }

  /** El color y el tamaño del láser de quien mira (`laserPointer` en los ajustes de Atlas). */
  get laserLook(): LaserPointerSettings {
    return this.laser?.look ?? { color: '#ff0059', size: 16 };
  }

  setLaserLook(changes: Partial<LaserPointerSettings>): void {
    this.laser?.setLook(changes);
  }

  /** Si los tokens que se sueltan o se giran se ajustan a la grilla (el interruptor "Ajustar" de Mover: `selectSnap` de Atlas). */
  get selectSnap(): boolean {
    return this.atlas.store.getState().toolSwitches.selectSnap;
  }

  setSelectSnap(on: boolean): void {
    this.atlas.setToolSwitch('selectSnap', on);
  }

  /** Mostrar el arrastre sin desplazar la visión hasta la confirmación de la mesa. */
  setConfirmedSight(enabled: boolean): void {
    this.lighting.setConfirmedSight(enabled);
  }

  showRemoteDrag(id: string, x: number, y: number): void {
    this.tokens.showRemoteDrag(id, x, y);
    this.lighting.hold(id, { x, y });
    this.measuring.hold(id, { x, y });
  }

  /** El arrastre ajeno de `id` terminó. */
  endRemoteDrag(id: string): void {
    this.tokens.endRemoteDrag(id);
    this.lighting.hold(id, null);
    this.measuring.hold(id, null);
  }

  destroy(): void {
    this.stopProjection?.();
    this.resizeObserver.disconnect();
    this.endGridAlignment();
    this.lightPanel?.destroy();
    this.zonePanel?.destroy();
    this.measurePanel?.destroy();
    this.unfollow?.();
    this.lightingSettings?.destroy();
    this.tokenDialog?.destroy();
    this.clipboard?.destroy();
    this.weather?.destroy();
    this.drawing?.destroy();
    this.laser?.destroy();
    this.selection?.destroy();
    this.tools.destroy();
    this.measuring.destroy();
    this.pins?.destroy();
    this.dragRuler?.destroy();
    this.atlas.destroy();
    this.lighting.destroy();
    this.tokens.destroy();
    this.grid.destroy();
    this.map.destroy();
    this.scheduler.destroy();
    // El visor se va antes que la aplicación: al destruirse suelta su paso del reloj, que la aplicación destruye primero.
    this.viewport.destroy({ children: true });
    this.app.destroy({ removeView: true }, { children: true });
  }

  /** El visor aporta el blanco y las coordenadas. Atlas resuelve permisos, movimiento y acciones. */
  grabToken(id: string, event: PointerEvent) {
    if (this.tool !== 'move') return;
    return this.tokens.grabProjected(id, event);
  }

  useDoor(id: string): void {
    this.tools.useDoor(id);
  }

  showTokenMenu(id: string, event: PointerEvent): void {
    if (this.tool === 'move' && this.tokens.visibleToken(id)) this.tools.tokenMenu(id)(event);
  }

  projectMeasure(event: PointerEvent, point: { x: number; y: number }): void {
    if (this.tool === 'measure') this.measuring.projectPointer(event, point);
  }

  cancelProjectedMeasure(): void {
    this.measuring.cancelProjected();
  }

  spatialRulers() {
    return this.measuring.spatialRulers();
  }

  /** La ortográfica usa exactamente el plano interactivo de Atlas. */
  projectFloor(draw?: (frame: ReturnType<MapView['projectionFrame']>) => void,
    bounds?: { x: number; y: number; width: number; height: number }): void {
    this.stopProjection?.();
    this.projectTokenMarkers(null);
    this.tokens.useMedallions(!!draw);
    this.floorBounds = bounds;
    if (bounds) this.fit();
    this.app.renderer.background.color = draw ? 0 : 0x0e0d10;
    this.app.renderer.background.alpha = draw ? 0 : 1;
    this.map.layer.visible = !draw;
    this.grid.setEnabled(!draw);
    this.lighting.useSpatialMap(!!draw);
    this.weather?.useSpatialMap(!!draw);
    if (draw) {
      const stop = addBeforeRender(this.app, () => {
        this.showFlatHighlights(false);
        draw(this.projectionFrame());
      }, 2);
      this.stopProjection = () => { stop(); this.showFlatHighlights(true); };
    } else this.stopProjection = undefined;
    this.scheduler.requestRender();
  }

  // Los retratos 3D ya indican la selección en su material, incluso en cenital.
  // Conservar el recuadro de grupo, el lazo y las marcas de dibujos y objetos.
  private showFlatHighlights(flat: boolean): void {
    if (!this.selection) return;
    const ids = this.atlas.store.getState().selectedIds;
    if (!ids.length) return;
    const layer = this.viewport.getChildByLabel('selectionHighlights');
    if (!layer) return;
    const { tokens } = this.store.getState();
    const show = flat || ids.some(id => !tokens[id] || isDecor(tokens[id]));
    for (const child of layer.children) {
      if (child.label === 'selectionHighlight') child.renderable = show;
    }
  }

  private projectionFrame() {
    const state = this.store.getState();
    const player = this.isPlayerView();
    const snapshot = this.lighting.projection;
    const fog = player ? this.tools.fog.getCommittedCoverage() : null;
    const visible = (x: number, y: number) => !player ||
      (!!snapshot?.player && snapshot.visible({ x, y }) && !fog?.covers({ x, y }));
    return {
      gridOpacity: this.grid.getOptions().alpha ?? state.grid.alpha,
      ranges: this.floorRanges, tokenCues: this.tokenCues,
      doorsInReach: this.tools.doorsInReach, badgeShare: BADGE_SHARE,
      state, player, snapshot, fog, visible, owns: this.ownsToken, bounds: this.map.worldRect,
      center: this.viewport.center, zoom: this.viewport.scale.x,
      width: this.app.screen.width, height: this.app.screen.height,
      heightLabel: (token: MapToken) => heightChipText(token, this.atlas.measurement()),
      tokenAt: (id: string) => this.tokens.visibleToken(id),
    };
  }

  private resize(width: number, height: number): void {
    if (width < 1 || height < 1) return;
    // Mantener el punto de mira si cambia la ventana o la altura de la persiana.
    const center = this.viewport.center;
    this.app.renderer.resize(width, height);
    this.viewport.resize(width, height);
    refitZoomRange(this.viewport);
    this.viewport.moveCenter(center);
    this.scheduler.requestRender();
  }
}
