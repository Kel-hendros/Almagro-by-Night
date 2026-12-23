import { produce } from 'immer';
import { isDecor } from './decor';
import { subscribeWithSelector } from 'zustand/middleware';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { fogAreaList, isFogArea, lassoOutline, MAX_FOG_AREAS } from '../atlas/fog/fogAreas';
import { fogCoverage } from '../atlas/fog/fogCoverage';
import { PLAIN_FOG_LOOK, sameFogLook } from '../atlas/fog/fogLook';
import { roomsToHide } from '../atlas/fog/fogRoomCover';
import { roomsOfWalls } from '../atlas/fog/fogRooms';
import { wallList } from '../atlas/vision/wallList';
import { DEFAULT_FOG_TOOL, settledFogTool, type FogToolChoices } from '../atlas/fog/fogToolChoices';
import { GENERIC_LIGHT_PRESETS } from '../atlas/gameSystems/lightPresets/generic';
import { resolveMeasurementSettings, type MeasurementSettings } from '../atlas/grid/measurementFormat';
import { DEFAULT_MEASURE_TOOL, MAX_MEASURES } from '../atlas/measure/measureTypes';
import { DEFAULT_TOKEN_SETTINGS } from '../atlas/types/viewState';
import { DEFAULT_EXPLORED_BRUSH, type ExploredBrushOptions } from '../atlas/lighting/exploredEdits';
import { lightPresetsOnMap } from '../atlas/lighting/lightPresetChoice';
import { maxLightRange } from '../atlas/lighting/lightRanges';
import { DEFAULT_LIGHTING_TOOL, type LightingToolOptions } from '../atlas/lighting/lightingTool';
import { unitScaleOf } from '../atlas/lighting/lightingUnits';
import type { ViewAtlasState, ViewAtlasStore } from '../atlas/storeFactory';
import { runHistoryTransaction, type HistoryState } from '../atlas/stores/history';
import { DEFAULT_ROOM_TOOL, roomSizesOf, type RoomSizes, type RoomToolOptions } from '../atlas/stores/roomsSlice';
import type { GridState } from '../atlas/types/gridTypes';
import type { LightPresetDefinition } from '../atlas/types/lightPresetTypes';
import type { LightInput, LightSource, LightZoneInput } from '../atlas/types/lightingTypes';
import { DEFAULT_TOOL_SWITCHES, type ToolSwitchId } from '../atlas/types/toolSwitches';
import type { FogOperation, FogOperationInput } from '../atlas/types/fogTypes';
import type { WallInput, WallSegment } from '../atlas/types/wallTypes';
import { t, type MessageKey } from '../atlas/i18n';
import { setContextMenuHost, type ContextMenuEntry } from '../atlas/react/root/ContextMenuContext';
import { setNoticeHost } from '../atlas/ui/notice';
import type { TokenEntity } from '../atlas/types';
import { timeAfterAll, visionOf, type MapLight, type SceneGrid, type SceneState, type SceneStore } from './sceneStore';
import { fromSegment, segmentsOf } from './wallSegments';
import { sceneMovement, speedTokenOf } from './Movement';
import type { TokenMovement } from '../atlas/pixi/token-renderer/tokenMovement';
import { placedAnnotationCopies } from '../atlas/annotations/annotationCopies';
import { annotationRoom } from '../atlas/annotations/annotationList';
import { isLocked } from '../atlas/annotations/annotationLock';
import { orderOnTop } from '../atlas/annotations/annotationStack';
import { DEFAULT_DRAW_TOOL, type DrawToolChoices } from '../atlas/annotations/annotationTypes';
import { collectMapObjects, type MapObjectContent } from '../atlas/clipboard/mapObjectContent';
import { duplicateStep, placeMapObjects } from '../atlas/clipboard/mapObjectPlacement';
import { createAnnotationsActions } from '../atlas/stores/annotationsSlice';
import type { AnnotationsDraft } from '../atlas/stores/annotationWrites';
import { newId } from '../atlas/utils/ids';

type AtlasObjects = ViewAtlasState['objects'];
type AtlasTool = ViewAtlasState['activeTool'];

const grids = new WeakMap<SceneGrid, GridState>();

/** La grilla de la escena como la lee Atlas: mide en metros, y lo que se pone cae en ella salvo que se pida otra cosa. */
export function atlasGrid(grid: SceneGrid): GridState {
  let known = grids.get(grid);
  if (!known) {
    known = {
      enabled: true,
      snapToGrid: true,
      type: grid.type,
      size: grid.size,
      offsetX: grid.offsetX,
      offsetY: grid.offsetY,
      opacity: grid.alpha,
      measurementType: 'units',
      unitType: 'meters',
      unitDistance: grid.metersPerCell,
    };
    grids.set(grid, known);
  }
  return known;
}

// Al cambiar la escala, también cambia la conversión de los radios guardados en casillas.
type Scaled<T> = { metersPerCell: number; value: T };
const lightSources = new WeakMap<MapLight, Scaled<LightSource>>();

/** Una luz de la escena como la lee Atlas: sus radios en metros (la escena los guarda en celdas). */
function toLightSource(light: MapLight, metersPerCell: number): LightSource {
  let cached = lightSources.get(light);
  if (cached?.metersPerCell !== metersPerCell) {
    const source: LightSource = {
      id: light.id,
      kind: 'light',
      x: light.x,
      y: light.y,
      emission: {
        bright: light.bright * metersPerCell,
        dim: light.dim * metersPerCell,
        color: light.color,
        intensity: light.intensity,
        animation: light.animation,
        ...(light.sourceRadius !== undefined && { sourceRadius: light.sourceRadius * metersPerCell }),
        ...(light.kind !== undefined && { kind: light.kind }),
        ...(light.darkness && { darkness: true }),
        ...(light.priority !== undefined && { priority: light.priority }),
        ...(light.angle !== undefined && { angle: light.angle }),
        ...(light.innerAngle !== undefined && { innerAngle: light.innerAngle }),
        ...(light.preset !== undefined && { preset: light.preset }),
      },
      ...(light.hidden && { hidden: true }),
      ...(light.rotation !== undefined && { rotation: light.rotation }),
      ...(light.elevation !== undefined && { elevation: light.elevation }),
      ...(light.activeBelowAmbient !== undefined && { activeBelowAmbient: light.activeBelowAmbient }),
    };
    cached = { metersPerCell, value: source };
    lightSources.set(light, cached);
  }
  return cached.value;
}

const ANIMATIONS: readonly string[] = ['none', 'torch', 'candle', 'pulse', 'magic', 'smoulder'] satisfies MapLight['animation'][];

/** Una luz de Atlas como la guarda la escena. De lo de Atlas, solo queda afuera la luz de superficie (`area`). */
function fromLightSource(id: string, light: LightInput, metersPerCell: number): MapLight {
  const { emission } = light;
  const bright = Math.max(0, emission.bright) / metersPerCell;
  return {
    id,
    x: light.x,
    y: light.y,
    bright,
    dim: Math.max(bright, emission.dim / metersPerCell),
    color: /^#[0-9a-fA-F]{6}$/.test(emission.color) ? emission.color : '#ffffff',
    intensity: Math.max(0, emission.intensity),
    animation: ANIMATIONS.includes(emission.animation) ? (emission.animation as MapLight['animation']) : 'none',
    ...(light.hidden && { hidden: true }),
    ...(light.rotation !== undefined && { rotation: light.rotation }),
    ...(emission.angle !== undefined && { angle: emission.angle }),
    ...(emission.innerAngle !== undefined && { innerAngle: emission.innerAngle }),
    ...(emission.kind !== undefined && { kind: emission.kind }),
    ...(emission.preset !== undefined && { preset: emission.preset }),
    ...(emission.sourceRadius !== undefined && { sourceRadius: Math.max(0, emission.sourceRadius) / metersPerCell }),
    ...(emission.darkness && { darkness: true }),
    ...(emission.priority !== undefined && { priority: emission.priority }),
    ...(light.elevation !== undefined && { elevation: light.elevation }),
    ...(light.activeBelowAmbient !== undefined && { activeBelowAmbient: light.activeBelowAmbient }),
  };
}

const lightRecords = new WeakMap<SceneState['lights'], Scaled<Record<string, LightSource>>>();

/** Reutilizar las luces mientras no cambien ni ellas ni la escala del mapa. */
export function lightSourcesOf(lights: SceneState['lights'], metersPerCell: number): Record<string, LightSource> {
  const cached = lightRecords.get(lights);
  if (cached?.metersPerCell === metersPerCell) return cached.value;
  const value = Object.fromEntries(Object.values(lights).map((light) => [light.id, toLightSource(light, metersPerCell)]));
  lightRecords.set(lights, { metersPerCell, value });
  return value;
}

/** Lo que Atlas tiene en una escena y nosotros no le damos (todavía): vacío, siempre el mismo. */
const NONE = { audios: {} } as const;

const tokenRecords = new WeakMap<SceneState['tokens'], Record<string, TokenEntity>>();

/**
 * Los tokens de la escena como los lee Atlas (`Token`): dónde están, su tamaño, su retrato, cómo
 * ven, la luz que llevan, si están ocultos, a qué altura están y hacia dónde miran.
 * El mismo objeto mientras no cambien. Los dibuja nuestra capa de tokens, no Atlas: acá
 * están para lo que Atlas hace con ellos sin dibujarlos (elegirlos con un recuadro o un lazo).
 */
export function tokensOf(tokens: SceneState['tokens']): Record<string, TokenEntity> {
  let record = tokenRecords.get(tokens);
  if (!record) {
    record = Object.fromEntries(Object.values(tokens).filter((token) => !isDecor(token)).map((token) => [token.id, {
      kind: 'token', id: token.id, x: token.x, y: token.y, size: token.size, imagePath: token.imageUrl ?? '',
      vision: visionOf(token),
      ...(token.light && { light: token.light }),
      ...(token.hidden && { isHidden: true }),
      ...(token.showNameplate && { showNameplate: true }),
      ...(token.elevation !== undefined && { elevation: token.elevation }),
      ...(token.rotation !== undefined && { rotation: token.rotation }),
      ...speedTokenOf(token),
    } satisfies TokenEntity]));
    tokenRecords.set(tokens, record);
  }
  return record;
}

function objectsOf(state: SceneState, before?: AtlasObjects): AtlasObjects {
  const walls = segmentsOf(state.walls);
  const lights = lightSourcesOf(state.lights, state.grid.metersPerCell);
  const tokens = tokensOf(state.tokens);
  // La niebla de la escena ya son las operaciones de Atlas, tal cual.
  // Las zonas de luz también son las de Atlas, tal cual. Y los dibujos y textos.
  // Las chinchetas son las de Atlas con su nota adentro (`MapPin`).
  const { fog, lightZones, drawings, texts, measures, pins } = state;
  return before && before.walls === walls && before.lights === lights && before.fog === fog && before.tokens === tokens && before.lightZones === lightZones
    && before.drawings === drawings && before.texts === texts && before.measures === measures && before.pins === pins
    ? before
    : { ...NONE, tokens, walls, lights, lightZones, fog, drawings, texts, measures, pins };
}

/** `changes` sobre `object`, como escribe Atlas (`patchObjectIn`): un campo dado como `undefined` se quita. */
function patched<T extends object>(object: T, changes: object): T {
  const next = { ...object } as Record<string, unknown>;
  for (const [field, value] of Object.entries(changes)) {
    if (value === undefined) delete next[field];
    else next[field] = value;
  }
  return next as T;
}

/**
 * Nuestra escena, vista como el estado de Atlas: lo que leen y escriben las piezas de Atlas que se
 * traen enteras (sus "directores", que piden `ViewAtlasStore`). Qué partes tiene lo dice
 * `atlas-shims/storeFactory.ts`; acá se arma cada una desde lo nuestro y se mantiene al día.
 *
 * - Lo que es de la escena (muros, luces, niebla, dibujos y textos, grilla, iluminación) sale de nuestro estado,
 *   que es el que se guarda y se comparte. Las acciones de Atlas sobre eso (`addObject`,
 *   `patchObject`, `removeObjects`, `editWalls`, `toggleDoor`, las de la niebla) escriben en
 *   nuestro estado, y la vista lo sigue.
 * - Deshacer y rehacer son los de nuestra escena (`temporal`), que ya es el historial de Atlas.
 * - Lo que en Atlas es de la pantalla (la herramienta en uso y lo que eligió) vive acá.
 */
export interface AtlasStore {
  readonly store: ViewAtlasStore;
  /** La herramienta en uso, con los nombres de Atlas (`wall` es la de iluminación). */
  setActiveTool(tool: AtlasTool): void;
  /** El modo de la herramienta de iluminación y lo que eligió: en Atlas, `setLightingTool`. */
  setLightingTool(changes: Partial<LightingToolOptions>): void;
  /** Con qué forma tapa y destapa la herramienta de niebla, y el tamaño de su pincel: en Atlas, `setFogTool`. */
  setFogTool(changes: Partial<FogToolChoices>): void;
  /** Qué hace el modo salas y con qué forma: en Atlas, `setRoomTool`. */
  setRoomTool(changes: Partial<RoomToolOptions & RoomSizes>): void;
  /** Un interruptor de las herramientas (el ajuste que en el teclado es una tecla): en Atlas, `setToolSwitch`. */
  setToolSwitch(id: ToolSwitchId, on: boolean): void;
  /** Con qué modo, color y tamaño dibuja el lápiz: en Atlas, `setDrawTool`. */
  setDrawTool(changes: Partial<DrawToolChoices>): void;
  /** Qué hace el modo de zonas exploradas: en Atlas, `setExploredBrush`. */
  setExploredBrush(changes: Partial<ExploredBrushOptions>): void;
  /** Cómo se miden las distancias de la escena: en metros. */
  measurement(): MeasurementSettings;
  /** Las luces que se pueden poner, con sus radios en metros (`lightPresetsOnMap` de Atlas). */
  lightPresets(): readonly LightPresetDefinition[];
  /** Cómo se mueven los tokens: las reglas del mapa y la velocidad de cada uno (`TokenMovement` de Atlas). */
  movement: TokenMovement;
  destroy(): void;
}

/**
 * Una entrada de un menú de Atlas. Una de tipo `item` tiene su texto, su ícono (de Lucide), si borra
 * algo, si está tildada y qué hace; una de tipo `submenu` tiene su texto, su ícono y sus entradas.
 */
export type MapMenuEntry = ContextMenuEntry & { replacesRemove?: boolean };

/** Las entradas de los menús de Atlas que acá todavía no hacen nada: se sacan del menú. Hoy, ninguna. */
const NOT_KEPT: readonly MessageKey[] = [];

/** Quien usa el motor muestra lo que las piezas de Atlas no dibujan ellas mismas. */
export interface AtlasHost {
  /** Un aviso ("ahí los muros no cierran una sala"). */
  notice(message: string): void;
  /** Un menú en un punto de la pantalla; `closed` se llama cuando se cierra, como sea. Devuelve si lo abrió. */
  menu(entries: MapMenuEntry[], position: { x: number; y: number }, closed: () => void): boolean;
  /** Saca tokens de la escena: lo hace quien la guarda, que los borra para todos. */
  removeTokens(ids: string[]): void;
}

export function createAtlasStore(scene: SceneStore, host: AtlasHost): AtlasStore {
  /** Suma operaciones a la niebla de la escena, en un paso de deshacer, y devuelve sus ids. */
  const addFog = (data: readonly FogOperationInput[]): string[] => {
    const before = scene.getState().fog;
    scene.getState().addFog(data);
    return Object.keys(scene.getState().fog).filter((id) => !before[id]);
  };
  const unhost = setNoticeHost((message) => host.notice(message));
  const unhostMenus = setContextMenuHost((entries, position, options) => {
    const notKept = new Set(NOT_KEPT.map((key) => t(key)));
    const kept = entries.filter((entry) => entry.type === 'custom' || !notKept.has(entry.label));
    return kept.length > 0 && host.menu(kept, position, () => options?.onClose?.());
  });
  const wallOf = (id: string): WallSegment | undefined => store.getState().objects.walls[id];
  const lightOf = (id: string): LightSource | undefined => store.getState().objects.lights[id];

  /**
   * Un cambio de Atlas a los dibujos y textos (sus acciones escriben sobre un borrador, con immer):
   * lo que queda va a la escena de una vez, así es un solo paso de deshacer y lo que no cambió sigue
   * siendo el mismo objeto (solo eso se guarda y se vuelve a dibujar).
   */
  const annotate = (write: (draft: AnnotationsDraft) => void): void => {
    const state = store.getState();
    const before = { objects: { drawings: state.objects.drawings, texts: state.objects.texts }, selectedIds: state.selectedIds };
    const after = produce(before, write);
    if (after === before) return;
    scene.getState().setAnnotations(after.objects.drawings, after.objects.texts);
    if (after.selectedIds !== before.selectedIds) store.setState({ selectedIds: after.selectedIds });
  };
  /** Suma copias de dibujos y textos como `insertMapObjects` de Atlas: hasta donde la escena tiene lugar, arriba de todo, y quedan elegidas. */
  const insertCopies = (copied: MapObjectContent): string[] => {
    const state = store.getState();
    const room = annotationRoom(state.objects);
    const copies = placedAnnotationCopies(copied.drawings.slice(0, Math.max(0, room.drawings)), copied.texts.slice(0, Math.max(0, room.texts)), orderOnTop(state));
    const ids: string[] = [];
    annotate((draft) => {
      for (const drawing of copies.drawings) {
        const id = newId('drawing');
        draft.objects.drawings[id] = { ...drawing, id, timestamp: Date.now() };
        ids.push(id);
      }
      for (const text of copies.texts) {
        const id = newId('text');
        draft.objects.texts[id] = { ...text, id };
        ids.push(id);
      }
      if (ids.length > 0) draft.selectedIds = ids;
    });
    return ids;
  };

  const store: ViewAtlasStore = createStore<ViewAtlasState>()(subscribeWithSelector((set, get) => ({
    objects: objectsOf(scene.getState()),
    grid: atlasGrid(scene.getState().grid),
    lighting: scene.getState().lighting,
    mapPath: scene.getState().mapPath,
    // La niebla es lisa: todavía no se le puede poner una imagen.
    fogLook: PLAIN_FOG_LOOK,
    // La escena ya está cargada cuando se arma la vista, y quién mira lo dice el motor (`CanvasAudience`).
    isMapLoading: false,
    // Acá no hay peleas con turnos: nada se cuenta por turno.
    initiative: undefined,
    isGMView: true,
    isPlayerView: false,
    activeTool: 'move',
    drawTool: DEFAULT_DRAW_TOOL,
    // Lo que en Atlas se abre encima del mapa: acá nunca hay.
    isDMScreenOpen: false,
    isCommandPaletteOpen: false,
    isAssetManagerOpen: false,
    levelLinkPopover: null,
    fogTool: DEFAULT_FOG_TOOL,
    lightingTool: DEFAULT_LIGHTING_TOOL,
    roomTool: DEFAULT_ROOM_TOOL,
    exploredBrush: DEFAULT_EXPLORED_BRUSH,
    toolSwitches: DEFAULT_TOOL_SWITCHES,
    lightPopover: null,
    lightZonePopover: null,
    // La regla: lo que eligió y el panel de una medición conservada. Acá no se mide con una tecla apretada.
    measureTool: DEFAULT_MEASURE_TOOL,
    measurePopover: null,
    heldRulerFrom: undefined,
    tokenSettings: DEFAULT_TOKEN_SETTINGS,
    selectedIds: [],
    selectionMode: 'box',
    isDragging: false,
    selectMore: false,
    heldTokens: {},

    addObject: (kind, data) => {
      const id = crypto.randomUUID();
      if (kind === 'walls') scene.getState().putWall(fromSegment(id, data as WallInput));
      else if (kind === 'lights') scene.getState().putLight(fromLightSource(id, data as LightInput, scene.getState().grid.metersPerCell));
      else if (kind === 'lightZones') scene.getState().putLightZone({ ...(data as LightZoneInput), id, kind: 'light-zone' });
      else throw new Error(`La escena todavía no guarda objetos de Atlas del tipo "${kind}".`);
      return id;
    },
    patchObject: (kind, id, changes) => {
      if (kind === 'walls') {
        const wall = wallOf(id);
        if (wall) scene.getState().putWall(fromSegment(id, patched(wall, changes)));
      } else if (kind === 'lights') {
        const light = lightOf(id);
        if (light) scene.getState().putLight(fromLightSource(id, patched(light, changes), scene.getState().grid.metersPerCell));
      } else if (kind === 'lightZones') {
        const zone = scene.getState().lightZones[id];
        if (zone) scene.getState().putLightZone(patched(zone, changes));
      } else if (kind === 'measures') {
        const measure = scene.getState().measures[id];
        if (measure) scene.getState().putMeasure(patched(measure, changes));
      } else if (kind === 'pins') {
        const pin = scene.getState().pins[id];
        if (pin) scene.getState().putPin(patched(pin, changes));
      }
    },
    // En Atlas, arrastrar una chincheta no escribe el archivo hasta soltarla. Acá guardar ya espera a que se junten los cambios.
    setPersistenceEnabled: () => undefined,
    removeObjects: (ids) => {
      const state = scene.getState();
      const walls = ids.filter((id) => state.walls[id]);
      if (walls.length > 0) state.editWalls(walls, []);
      const lights = ids.filter((id) => state.lights[id]);
      if (lights.length) runHistoryTransaction(scene, () => {
        for (const id of lights) scene.getState().removeLight(id);
      });
      for (const id of ids) if (state.lightZones[id]) scene.getState().removeLightZone(id);
      const measures = ids.filter((id) => state.measures[id]);
      if (measures.length > 0) scene.getState().removeMeasures(measures);
      for (const id of ids) if (state.pins[id]) scene.getState().removePin(id);
      const tokens = ids.filter((id) => state.tokens[id]);
      if (tokens.length > 0) host.removeTokens(tokens);
      // Un dibujo o un texto trabado se queda, como en Atlas (`removeObjectsIn`).
      const drawn = ids.filter((id) => {
        const annotation = state.drawings[id] ?? state.texts[id];
        return annotation !== undefined && !isLocked(annotation);
      });
      if (drawn.length > 0) {
        annotate((draft) => {
          for (const id of drawn) {
            delete draft.objects.drawings[id];
            delete draft.objects.texts[id];
          }
        });
      }
      // Lo que se sacó deja de estar elegido, como en Atlas.
      const gone = new Set(ids.filter((id) => !state.drawings[id] && !state.texts[id] ? true : drawn.includes(id)));
      if (get().selectedIds.some((id) => gone.has(id))) set({ selectedIds: get().selectedIds.filter((id) => !gone.has(id)) });
    },
    // Como `addMeasure` de Atlas: conserva una medición, en un paso de deshacer, hasta donde la escena tiene lugar.
    addMeasure: (data) => {
      if (Object.keys(scene.getState().measures).length >= MAX_MEASURES) return null;
      // El id es el de su fila en la escena.
      const id = crypto.randomUUID();
      scene.getState().putMeasure({ id, kind: 'measure', ...data });
      return id;
    },
    // Como `clearMeasures` de Atlas: saca todo lo que se conserva en el mapa, en un paso de deshacer.
    clearMeasures: () => scene.getState().removeMeasures(Object.keys(scene.getState().measures)),
    openMeasurePopover: (measureId) => {
      if (get().measurePopover !== measureId) set({ measurePopover: measureId });
    },
    closeMeasurePopover: () => {
      if (get().measurePopover !== null) set({ measurePopover: null });
    },
    setMeasureTool: (changes) => set((state) => ({ measureTool: { ...state.measureTool, ...changes } })),
    editWalls: (remove, add) => {
      const state = scene.getState();
      const walls = add.map((piece) => fromSegment(crypto.randomUUID(), piece));
      state.editWalls(remove.filter((id) => state.walls[id]), walls);
      return walls.map((wall) => wall.id);
    },
    toggleDoor: (id) => {
      const wall = scene.getState().walls[id];
      if (wall?.type === 'door') scene.getState().putWall({ ...wall, open: !wall.open });
    },
    addFogOperation: (data) => addFog([data])[0]!,
    addFogOperations: (data) => addFog(data),
    // Como `revealFogGround` de Atlas: lo destapado se recuerda como zona mientras haya lugar para otra.
    revealFogGround: (outlines) => {
      let room = MAX_FOG_AREAS - fogAreaList(scene.getState().fog).length;
      addFog(outlines.flatMap((outline): FogOperationInput[] => {
        const points = lassoOutline(outline);
        if (!points) return [];
        return [room-- > 0 ? { type: 'lasso', points, isErasing: true, area: {} } : { type: 'lasso', points, isErasing: true }];
      }));
    },
    // Como `hideRooms` de Atlas: niebla sobre cada sala que cierran los muros y todavía no está tapada, en un solo paso.
    hideRooms: (mapRect, coverage) => {
      const view = get();
      if (!mapRect || !(mapRect.width > 0) || !(mapRect.height > 0)) return { rooms: 0, hidden: 0 };
      const rooms = roomsOfWalls(wallList(view.objects.walls), mapRect, view.grid?.size ?? 0);
      let covered = coverage ?? null;
      if (!covered) {
        try {
          covered = fogCoverage(view.objects.fog).shape;
        } catch {
          covered = null;
        }
      }
      // La niebla que no se puede calcular se dibuja como un mapa tapado: no hay nada que sumarle.
      const open = covered ? roomsToHide(rooms, covered) : [];
      const painted = open.flatMap((room): FogOperationInput[] => {
        const points = lassoOutline(room);
        return points ? [{ type: 'lasso', points, isErasing: false }] : [];
      });
      if (painted.length > 0) addFog(painted);
      return { rooms: rooms.length, hidden: painted.length };
    },
    setFogLook: (look) => {
      if (!sameFogLook(get().fogLook, look)) set({ fogLook: look });
    },
    // Como `hideFogArea` de Atlas: la zona vuelve a ser niebla, después de toda la que hay.
    hideFogArea: (id) => {
      const state = scene.getState();
      const area = state.fog[id];
      if (!isFogArea(area)) return false;
      const { area: _mark, ...plain } = area;
      state.putFog({ ...plain, isErasing: false, timestamp: timeAfterAll(state.fog) } as FogOperation);
      return true;
    },
    // Como `forgetFogArea` de Atlas: queda destapada, y ya nada la vuelve a tapar.
    forgetFogArea: (id) => {
      const state = scene.getState();
      const area = state.fog[id];
      if (!isFogArea(area)) return false;
      const { area: _mark, ...plain } = area;
      state.putFog(plain);
      return true;
    },
    // Como `setDoorLocked` de Atlas: una puerta trabada queda cerrada.
    setDoorLocked: (id, locked) => {
      const wall = scene.getState().walls[id];
      if (wall?.type !== 'door' || !!wall.locked === locked) return;
      const { locked: _was, open: _open, ...rest } = wall;
      scene.getState().putWall(locked ? { ...rest, locked: true } : { ...rest, ...(wall.open && { open: true }) });
    },
    openLightPopover: (lightId) => {
      if (get().lightPopover !== lightId) set({ lightPopover: lightId });
    },
    closeLightPopover: () => {
      if (get().lightPopover !== null) set({ lightPopover: null });
    },
    openLightZonePopover: (zoneId) => {
      if (get().lightZonePopover !== zoneId) set({ lightZonePopover: zoneId });
    },
    closeLightZonePopover: () => {
      if (get().lightZonePopover !== null) set({ lightZonePopover: null });
    },
    setSelectionMode: (selectionMode) => set({ selectionMode }),
    setSelection: (selectedIds) => set({ selectedIds }),
    clearSelection: () => {
      if (get().selectedIds.length > 0) set({ selectedIds: [] });
    },
    setSelectMore: (selectMore) => set({ selectMore }),
    setHeldTokens: (heldTokens) => set({ heldTokens }),
    // Las usa el giro de un grupo de Atlas, que acá no se ofrece: los tokens todavía no giran.
    setTokenPositions: (positions) => {
      for (const { id, x, y } of positions) scene.getState().moveToken(id, x, y);
    },
    dropTokens: (positions) => {
      for (const { id, x, y } of positions) scene.getState().moveToken(id, x, y);
      if (Object.keys(get().heldTokens).length > 0) set({ heldTokens: {} });
    },
    countTurnMove: () => undefined,
    setDrawTool: (changes) => set((state) => ({ drawTool: { ...state.drawTool, ...changes } })),
    // Las acciones de Atlas sobre dibujos y textos, tal cual.
    ...createAnnotationsActions(annotate, () => get()),
    insertMapObjects: insertCopies,
    duplicateMapObjects: (ids) => {
      const state = get();
      const content = collectMapObjects(state.objects, ids, state);
      // Los tokens se copian por otro lado (`TokenClipboard`): acá, solo los dibujos y textos.
      return insertCopies(placeMapObjects({ ...content, tokens: [] }, duplicateStep(state.grid), state.grid, state.objects));
    },
  })));
  // Los gestos de Atlas abren y cierran sus pasos de deshacer en el historial de la escena.
  store.temporal = (scene as SceneStore & { temporal?: StoreApi<HistoryState> }).temporal!;

  const unsubscribe = scene.subscribe((state) => {
    const shown = store.getState();
    const objects = objectsOf(state, shown.objects);
    const grid = atlasGrid(state.grid);
    // El panel de una luz que ya no está se cierra, como en Atlas.
    const lightPopover = shown.lightPopover !== null && !objects.lights[shown.lightPopover] ? null : shown.lightPopover;
    const lightZonePopover = shown.lightZonePopover !== null && !objects.lightZones?.[shown.lightZonePopover] ? null : shown.lightZonePopover;
    const measurePopover = shown.measurePopover !== null && !objects.measures?.[shown.measurePopover] ? null : shown.measurePopover;
    // Lo elegido que ya no está en la escena (otro lo borró) deja de estar elegido.
    const there = (id: string): boolean => !!(objects.tokens[id] ?? objects.lights[id] ?? objects.drawings[id] ?? objects.texts[id]);
    const selectedIds = shown.selectedIds.every(there) ? shown.selectedIds : shown.selectedIds.filter(there);
    if (objects === shown.objects && grid === shown.grid && state.lighting === shown.lighting && lightPopover === shown.lightPopover && lightZonePopover === shown.lightZonePopover && measurePopover === shown.measurePopover && selectedIds === shown.selectedIds) return;
    store.setState({ objects, grid, lighting: state.lighting, lightPopover, lightZonePopover, measurePopover, selectedIds });
  });

  const measurement = (): MeasurementSettings => resolveMeasurementSettings(undefined, store.getState().grid);
  let presets: { grid: GridState | null; list: LightPresetDefinition[] } | null = null;
  const moving = sceneMovement(scene, measurement);

  return {
    store,
    setActiveTool: (activeTool) => {
      if (store.getState().activeTool !== activeTool) store.setState({ activeTool });
    },
    setLightingTool: (changes) => store.setState((state) => ({ lightingTool: { ...state.lightingTool, ...changes } })),
    setFogTool: (changes) => store.setState((state) => ({ fogTool: settledFogTool({ ...state.fogTool, ...changes }) })),
    // Como `setRoomTool` de Atlas (`roomsSlice`): los tamaños son de la escena, lo demás de la herramienta.
    setRoomTool: ({ brushSize, bucketRadius, ...tool }) => store.setState((state) => {
      const roomTool = Object.keys(tool).length > 0 ? { ...state.roomTool, ...tool } : state.roomTool;
      if (brushSize === undefined && bucketRadius === undefined) return { roomTool };
      const now = roomSizesOf(state);
      const size = Math.min(brushSize ?? now.brushSize, bucketRadius ?? Infinity);
      return { roomTool, roomSizes: { brushSize: size, bucketRadius: Math.max(bucketRadius ?? now.bucketRadius, size) } };
    }),
    setToolSwitch: (id, on) => {
      if (store.getState().toolSwitches[id] !== on) store.setState((state) => ({ toolSwitches: { ...state.toolSwitches, [id]: on } }));
    },
    setExploredBrush: (changes) => store.setState((state) => ({ exploredBrush: { ...state.exploredBrush, ...changes } })),
    setDrawTool: (changes) => store.getState().setDrawTool(changes),
    measurement,
    movement: moving.movement,
    lightPresets: () => {
      const { grid } = store.getState();
      if (presets?.grid === grid) return presets.list;
      const settings = measurement();
      const list = lightPresetsOnMap(GENERIC_LIGHT_PRESETS, settings, maxLightRange(unitScaleOf(settings, grid)));
      presets = { grid, list };
      return list;
    },
    destroy: () => {
      unsubscribe();
      moving.destroy();
      unhost();
      unhostMenus();
    },
  };
}

