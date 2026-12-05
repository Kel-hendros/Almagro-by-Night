import { subscribeWithSelector } from 'zustand/middleware';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { GENERIC_LIGHT_PRESETS } from '../atlas/gameSystems/lightPresets/generic';
import { resolveMeasurementSettings, type MeasurementSettings } from '../atlas/grid/measurementFormat';
import { DEFAULT_EXPLORED_BRUSH, type ExploredBrushOptions } from '../atlas/lighting/exploredEdits';
import { lightPresetsOnMap } from '../atlas/lighting/lightPresetChoice';
import { maxLightRange } from '../atlas/lighting/lightRanges';
import { DEFAULT_LIGHTING_TOOL, type LightingToolOptions } from '../atlas/lighting/lightingTool';
import { unitScaleOf } from '../atlas/lighting/lightingUnits';
import type { ViewAtlasState, ViewAtlasStore } from '../atlas/storeFactory';
import type { HistoryState } from '../atlas/stores/history';
import { DEFAULT_ROOM_TOOL, type RoomToolOptions } from '../atlas/stores/roomsSlice';
import type { GridState } from '../atlas/types/gridTypes';
import type { LightPresetDefinition } from '../atlas/types/lightPresetTypes';
import type { LightInput, LightSource } from '../atlas/types/lightingTypes';
import { DEFAULT_TOOL_SWITCHES, type ToolSwitchId } from '../atlas/types/toolSwitches';
import type { WallInput, WallSegment } from '../atlas/types/wallTypes';
import { setNoticeHost } from '../atlas/ui/notice';
import type { MapLight, SceneGrid, SceneState, SceneStore } from './sceneStore';
import { fromSegment, segmentsOf } from './wallSegments';

/** Cuánto mide una celda del mapa: 1,5 metros. */
export const METERS_PER_CELL = 1.5;

type AtlasObjects = ViewAtlasState['objects'];
type AtlasTool = ViewAtlasState['activeTool'];

const grids = new WeakMap<SceneGrid, GridState>();

/** La cuadrícula de la escena como la lee Atlas: mide en metros, y lo que se pone cae en ella salvo que se pida otra cosa. */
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
      opacity: 1,
      measurementType: 'units',
      unitType: 'meters',
      unitDistance: METERS_PER_CELL,
    };
    grids.set(grid, known);
  }
  return known;
}

const lightSources = new WeakMap<MapLight, LightSource>();

/** Una luz de la escena como la lee Atlas: sus radios en metros (la escena los guarda en celdas). */
function toLightSource(light: MapLight): LightSource {
  let source = lightSources.get(light);
  if (!source) {
    source = {
      id: light.id,
      kind: 'light',
      x: light.x,
      y: light.y,
      emission: {
        bright: light.bright * METERS_PER_CELL,
        dim: light.dim * METERS_PER_CELL,
        color: light.color,
        intensity: light.intensity,
        animation: light.animation,
      },
    };
    lightSources.set(light, source);
  }
  return source;
}

const ANIMATIONS: readonly string[] = ['none', 'torch', 'candle', 'pulse', 'magic', 'smoulder'] satisfies MapLight['animation'][];

/** Una luz de Atlas como la guarda la escena: dónde está, hasta dónde llega, su color, su fuerza y cómo titila. */
function fromLightSource(id: string, light: LightInput): MapLight {
  const { emission } = light;
  const bright = Math.max(0, emission.bright) / METERS_PER_CELL;
  return {
    id,
    x: light.x,
    y: light.y,
    bright,
    dim: Math.max(bright, emission.dim / METERS_PER_CELL),
    color: /^#[0-9a-fA-F]{6}$/.test(emission.color) ? emission.color : '#ffffff',
    intensity: Math.max(0, emission.intensity),
    animation: ANIMATIONS.includes(emission.animation) ? (emission.animation as MapLight['animation']) : 'none',
  };
}

const lightRecords = new WeakMap<SceneState['lights'], Record<string, LightSource>>();

function lightSourcesOf(lights: SceneState['lights']): Record<string, LightSource> {
  let record = lightRecords.get(lights);
  if (!record) {
    record = Object.fromEntries(Object.values(lights).map((light) => [light.id, toLightSource(light)]));
    lightRecords.set(lights, record);
  }
  return record;
}

/** Lo que Atlas tiene en una escena y nosotros no le damos (todavía): vacío, siempre el mismo. */
const NONE = { tokens: {}, fog: {}, pins: {}, texts: {}, drawings: {}, audios: {} } as const;

function objectsOf(state: SceneState, before?: AtlasObjects): AtlasObjects {
  const walls = segmentsOf(state.walls);
  const lights = lightSourcesOf(state.lights);
  return before && before.walls === walls && before.lights === lights ? before : { ...NONE, walls, lights };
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
 * - Lo que es de la escena (muros, luces, cuadrícula, iluminación) sale de nuestro estado, que es
 *   el que se guarda y se comparte. Las acciones de Atlas sobre eso (`addObject`, `patchObject`,
 *   `removeObjects`, `editWalls`, `toggleDoor`) escriben en nuestro estado, y la vista lo sigue.
 * - Deshacer y rehacer son los de nuestra escena (`temporal`), que ya es el historial de Atlas.
 * - Lo que en Atlas es de la pantalla (la herramienta en uso y lo que eligió) vive acá.
 *
 * Lo que la escena todavía no guarda se pierde al escribir: de un muro, todo salvo sus extremos,
 * si es puerta y si está abierta; de una luz, su haz, su giro y su tipo.
 */
export interface AtlasStore {
  readonly store: ViewAtlasStore;
  /** La herramienta en uso, con los nombres de Atlas (`wall` es la de iluminación). */
  setActiveTool(tool: AtlasTool): void;
  /** El modo de la herramienta de iluminación y lo que eligió: en Atlas, `setLightingTool`. */
  setLightingTool(changes: Partial<LightingToolOptions>): void;
  /** Qué hace el modo salas y con qué forma: en Atlas, `setRoomTool`. */
  setRoomTool(changes: Partial<RoomToolOptions>): void;
  /** Un interruptor de las herramientas (el ajuste que en el teclado es una tecla): en Atlas, `setToolSwitch`. */
  setToolSwitch(id: ToolSwitchId, on: boolean): void;
  /** Qué hace el modo de zonas exploradas: en Atlas, `setExploredBrush`. */
  setExploredBrush(changes: Partial<ExploredBrushOptions>): void;
  /** Cómo se miden las distancias de la escena: en metros. */
  measurement(): MeasurementSettings;
  /** Las luces que se pueden poner, con sus radios en metros (`lightPresetsOnMap` de Atlas). */
  lightPresets(): readonly LightPresetDefinition[];
  destroy(): void;
}

/** `notice` muestra los avisos que dan las piezas de Atlas ("ahí los muros no cierran una sala"). */
export function createAtlasStore(scene: SceneStore, notice: (message: string) => void): AtlasStore {
  const unhost = setNoticeHost((message) => notice(message));
  const wallOf = (id: string): WallSegment | undefined => store.getState().objects.walls[id];
  const lightOf = (id: string): LightSource | undefined => store.getState().objects.lights[id];

  const store: ViewAtlasStore = createStore<ViewAtlasState>()(subscribeWithSelector((set, get) => ({
    objects: objectsOf(scene.getState()),
    grid: atlasGrid(scene.getState().grid),
    lighting: scene.getState().lighting,
    mapPath: scene.getState().mapPath,
    activeTool: 'move',
    lightingTool: DEFAULT_LIGHTING_TOOL,
    roomTool: DEFAULT_ROOM_TOOL,
    exploredBrush: DEFAULT_EXPLORED_BRUSH,
    toolSwitches: DEFAULT_TOOL_SWITCHES,
    lightPopover: null,

    addObject: (kind, data) => {
      const id = crypto.randomUUID();
      if (kind === 'walls') scene.getState().putWall(fromSegment(id, data as WallInput));
      else if (kind === 'lights') scene.getState().putLight(fromLightSource(id, data as LightInput));
      else throw new Error(`La escena todavía no guarda objetos de Atlas del tipo "${kind}".`);
      return id;
    },
    patchObject: (kind, id, changes) => {
      if (kind === 'walls') {
        const wall = wallOf(id);
        if (wall) scene.getState().putWall(fromSegment(id, patched(wall, changes)));
      } else if (kind === 'lights') {
        const light = lightOf(id);
        if (light) scene.getState().putLight(fromLightSource(id, patched(light, changes)));
      }
    },
    removeObjects: (ids) => {
      const state = scene.getState();
      const walls = ids.filter((id) => state.walls[id]);
      if (walls.length > 0) state.editWalls(walls, []);
      for (const id of ids) if (state.lights[id]) scene.getState().removeLight(id);
    },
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
    openLightPopover: (lightId) => {
      if (get().lightPopover !== lightId) set({ lightPopover: lightId });
    },
    closeLightPopover: () => {
      if (get().lightPopover !== null) set({ lightPopover: null });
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
    if (objects === shown.objects && grid === shown.grid && state.lighting === shown.lighting && lightPopover === shown.lightPopover) return;
    store.setState({ objects, grid, lighting: state.lighting, lightPopover });
  });

  const measurement = (): MeasurementSettings => resolveMeasurementSettings(undefined, store.getState().grid);
  let presets: { grid: GridState | null; list: LightPresetDefinition[] } | null = null;

  return {
    store,
    setActiveTool: (activeTool) => {
      if (store.getState().activeTool !== activeTool) store.setState({ activeTool });
    },
    setLightingTool: (changes) => store.setState((state) => ({ lightingTool: { ...state.lightingTool, ...changes } })),
    setRoomTool: (changes) => store.setState((state) => ({ roomTool: { ...state.roomTool, ...changes } })),
    setToolSwitch: (id, on) => {
      if (store.getState().toolSwitches[id] !== on) store.setState((state) => ({ toolSwitches: { ...state.toolSwitches, [id]: on } }));
    },
    setExploredBrush: (changes) => store.setState((state) => ({ exploredBrush: { ...state.exploredBrush, ...changes } })),
    measurement,
    lightPresets: () => {
      const { grid } = store.getState();
      if (presets?.grid === grid) return presets.list;
      const settings = measurement();
      // La oscuridad mágica queda afuera hasta que una luz pueda guardarla.
      const list = lightPresetsOnMap(GENERIC_LIGHT_PRESETS.filter((preset) => !preset.darkness), settings, maxLightRange(unitScaleOf(settings, grid)));
      presets = { grid, list };
      return list;
    },
    destroy: () => {
      unsubscribe();
      unhost();
    },
  };
}

