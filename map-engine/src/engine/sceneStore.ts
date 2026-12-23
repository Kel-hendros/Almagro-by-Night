import type { Decor } from './decor';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { GridType } from '../atlas/grid/GridSystem';
import { withHistory } from '../atlas/stores/history';
import { isFogArea } from '../atlas/fog/fogAreas';
import type { FogOperation, FogOperationInput } from '../atlas/types/fogTypes';
import type { SceneWeather } from '../atlas/lighting/sceneWeather';
import type { DarkSightLook, LightEmission, LightZone, TokenVision } from '../atlas/types/lightingTypes';
import { aurasOf } from '../atlas/measure/auraUpkeep';
import type { KeptMeasure } from '../atlas/measure/measureTypes';
import type { DrawingStroke, NotePin, TextElement } from '../atlas/types';

export type { DrawingStroke, FogOperation, FogOperationInput, KeptMeasure, LightEmission, LightZone, TextElement, TokenVision };

/**
 * Una chincheta del mapa: la de Atlas (`NotePin`), con su nota adentro. En Atlas la nota es un
 * archivo de la bóveda (`notePath`, acá siempre vacío); acá es de la chincheta y del encuentro: un
 * texto, que puede nombrar documentos de la crónica entre corchetes dobles (`[[Carta de Zarlanga]]`).
 */
export interface MapPin extends NotePin {
  body?: string;
  /** Radio de lectura en metros. Sin valor se usa toda la visión actual. */
  revealMeters?: number;
  /** La ficha de Mundo que este POI ubica en el mapa. Quien interactúa pasa a conocerla. */
  docId?: string;
  /** El jugador puede pedir llevarse el objeto de la ficha. */
  takeable?: boolean;
}

/** Un token sobre el mapa. `x`, `y` son su centro, en unidades de mundo (píxeles de la imagen). */
export interface MapToken {
  portraitFrames?: import('./portraitFrames').PortraitFrames;
  id: string;
  name: string;
  x: number;
  y: number;
  /** Tamaño como lo cuenta Atlas: 1 ocupa una celda, 1.5 ocupa 2×2, 2 ocupa 3×3. */
  size: number;
  color: number;
  imageUrl?: string | null;
  /** La ficha que el token representa; su dueño puede moverlo. */
  characterSheetId?: string | null;
  /** Una entidad de Mundo, una copia de arquetipo o un decorado de la escena. */
  resource?: Decor | { kind: 'npc' | 'object'; entityId: string }
    | { kind: 'archetype'; summonType?: string; groups: unknown[]; maxHealth: number; health: number };
  /**
   * Cómo ve el token (`TokenVision` de Atlas): si ve, hasta dónde, con qué ángulo y con qué
   * sentidos. Sin dato, ve el que representa una ficha (`visionOf`).
   */
  vision?: TokenVision;
  /** La luz que lleva (`LightEmission` de Atlas, con alcances en metros): se mueve con él. */
  light?: LightEmission;
  /** El narrador lo ocultó: los jugadores no lo ven. */
  hidden?: boolean;
  /** Se muestra su nombre debajo. */
  showNameplate?: boolean;
  /** A qué altura del piso está, en metros (`elevation` de Atlas): un volador, o bajo 0 uno en un pozo. Sin dato, en el piso. */
  elevation?: number;
  bodyHeight?: number;
  eyeHeight?: number;
  /** Hacia dónde está girado, en grados (`rotation` de Atlas): su arte gira con él, y su cono de visión y su haz de luz miran hacia ahí. */
  rotation?: number;
  /**
   * Lo que su ficha dice que se mueve por turno, en metros, según su Destreza y su daño: la
   * primera es con la que se mueve si no elige otra; ninguna es que no puede moverse. Lo calcula
   * la ficha y llega con el token: acá solo se lee. Sin dato (un token sin ficha, o una ficha que
   * todavía no lo guardó), camina como cualquiera.
   */
  speeds?: readonly SheetSpeed[];
  /** La velocidad que se le escribió a mano, en metros (`speed` de Atlas): pasa por encima de la de su ficha. */
  speed?: number;
  /** Con cuál de las velocidades de su ficha se mueve, por su nombre (`speedKind` de Atlas); sin dato, con la primera. */
  speedKind?: string;
}

/** Una velocidad de una ficha: cómo se llama ("Trotar") y cuántos metros da por turno. */
export interface SheetSpeed {
  name: string;
  speed: number;
}

/** Un token que todavía no está en la escena: una copia de otro, con todo lo suyo. */
export type TokenCopy = Omit<MapToken, 'id'>;

/** Lo que se le puede cambiar a un token desde su menú o su diálogo; un campo dado como `undefined` se quita. */
export type TokenChanges = { [Field in 'resource' | 'name' | 'size' | 'color' | 'vision' | 'light' | 'hidden' | 'showNameplate' | 'elevation' | 'bodyHeight' | 'eyeHeight' | 'portraitFrames' | 'rotation' | 'speed' | 'speedKind']?: MapToken[Field] | undefined };

/** Cómo ve el token: lo que tiene dicho, o que ve si representa una ficha. */
export function visionOf(token: MapToken): TokenVision {
  return token.vision ?? { enabled: !!token.characterSheetId };
}

/** Una pared: corta la luz y la vista de un extremo al otro. Coordenadas en unidades de mundo. */
export interface MapWall {
  elevation?: number;
  wallHeight?: number;
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  type: 'solid' | 'door';
  /** Solo puertas: abierta deja pasar luz y vista. */
  open?: boolean;
  /** Solo puertas: el narrador la trabó; su marca no la abre hasta destrabarla. */
  locked?: boolean;
  /** Solo puertas: es secreta (`secret-door` de Atlas); los jugadores la ven como un muro. */
  secret?: boolean;
  /** De qué lado deja pasar la luz, mirando del primer extremo al segundo. Sin dato, frena de los dos. */
  direction?: 'left' | 'right';
  /** Canales ópticos de Atlas. Sin dato frena ambos. 'movement' deja pasar ambos. */
  blocks?: 'sight' | 'light' | 'movement';
  /** Permite cruzar el muro sin afectar sus propiedades ópticas. */
  passable?: boolean;
  /** Un muro bajo o un seto: la vista y la luz pasan el primero y se frenan en el segundo. */
  limited?: boolean;
  /** Con qué otras paredes se dibujó de un tirón (`chainId` de Atlas): un clic las selecciona juntas. */
  chainId?: string;
  /** En un muro que hizo el modo salas: de qué lado queda el piso de la sala (`floor` de Atlas). */
  floor?: 'left' | 'right';
  /** Etiquetas libres que ponen el MCP y el importador. La app no las muestra: las conserva al duplicar. */
  tags?: string[];
}

/** Una luz puesta en el mapa. Los radios se cuentan en celdas. */
export interface MapLight {
  elevation?: number;
  id: string;
  x: number;
  y: number;
  /** Hasta dónde ilumina del todo. */
  bright: number;
  /** Hasta dónde llega; al menos `bright`. */
  dim: number;
  /** `#rrggbb`. */
  color: string;
  intensity: number;
  animation: 'none' | 'torch' | 'candle' | 'pulse' | 'magic' | 'smoulder';
  /** El narrador la apagó. */
  hidden?: boolean;
  /** Hacia dónde apunta una luz con haz, en grados: 0 es arriba en el mapa, 90 a la derecha. */
  rotation?: number;
  /** Ancho del haz, en grados (1 a 359). Sin dato, alumbra para todos lados. */
  angle?: number;
  /** Ancho, en grados, de la parte del haz que alumbra del todo. */
  innerAngle?: number;
  /** Qué es la luz para el narrador: elige su marca en el mapa. */
  kind?: 'candle' | 'torch' | 'lantern' | 'magical' | 'darkness' | 'custom';
  /** De qué luz predefinida se hizo. */
  preset?: string;
  /** Tamaño de la llama, en celdas: una fuente más grande da sombras más suaves. */
  sourceRadius?: number;
  /** Es una fuente de oscuridad mágica. */
  darkness?: boolean;
  /** Quién gana donde se cruzan una luz y una oscuridad: la de prioridad más alta. */
  priority?: number;
  /** Alumbra solo mientras la luz ambiente de la escena (0 a 1) no pase de este nivel. */
  activeBelowAmbient?: number;
  /** Etiquetas libres, como en los muros. */
  tags?: string[];
}

/** La iluminación de la escena. Apagada, todo se ve como está dibujado. */
export interface SceneLight {
  enabled: boolean;
  /** Luz sin fuente: 0 es oscuridad total, 1 es pleno día. */
  ambient: number;
  /** El color de esa luz (`#rrggbb`); sin él, blanca. */
  ambientColor?: string;
  // Los ajustes de iluminación, como los guarda Atlas (`SceneLighting`); sin ellos, sus valores por defecto.
  /** La visión de los tokens limita lo que ven los jugadores; sin esto, sí. */
  tokenVision?: boolean;
  /** Lo que los tokens vieron queda como explorado; sin esto, sí. */
  exploredMemory?: boolean;
  /** El tinte de lo recordado en la vista de los jugadores; sin él, neutro. */
  exploredColor?: string;
  /** El relleno de lo nunca visto en la vista de los jugadores; sin él, negro. */
  unexploredColor?: string;
  /** La luz ambiente (0 a 1) desde la que todo lo que se ve cuenta como iluminado; sin esto, 0,25. */
  litThreshold?: number;
  /** Un token que se arrastra ve y alumbra desde donde empezó hasta que se lo suelta; sin esto, no. */
  sightOnDrop?: boolean;
  /** Cómo se dibuja lo que muestra un sentido sin color en la oscuridad; sin esto, el del sistema. */
  darkSightLook?: DarkSightLook;
  /** El tinte de ese dibujo (`#rrggbb`); sin él, ninguno. */
  darkSightTint?: string;
}

export const DEFAULT_GRID_ALPHA = 0.67;

export interface SceneGrid {
  /** Opacidad de las líneas entre 0 y 1. El ajuste a las casillas sigue activo en 0. */
  alpha: number;
  type: GridType;
  /** Distancia real en metros, independiente del tamaño en píxeles. */
  metersPerCell: number;
  /** Lado de una celda, en unidades de mundo. */
  size: number;
  offsetX: number;
  offsetY: number;
}

export function squareGrid(size: number): SceneGrid {
  return { type: 'square', size, alpha: DEFAULT_GRID_ALPHA, metersPerCell: 1, offsetX: 0, offsetY: 0 };
}

export type TokenPosition = Pick<MapToken, 'id' | 'x' | 'y'>;

export interface SceneState {
  grid: SceneGrid;
  tokens: Record<string, MapToken>;
  decorDrags: Record<string, { x: number; y: number }>;
  walls: Record<string, MapWall>;
  lights: Record<string, MapLight>;
  lighting: SceneLight;
  /**
   * Las zonas de luz (`LightZone` de Atlas, tal cual): áreas con su propia luz ambiente, con sus
   * esquinas en unidades de mundo. Van en el orden en que se dibujaron.
   */
  lightZones: Record<string, LightZone>;
  /**
   * Las mediciones que quedan en el mapa (`KeptMeasure` de Atlas, tal cual), en el orden en que se
   * hicieron. Hoy, las auras de los tokens: un círculo que sigue a su token.
   */
  measures: Record<string, KeptMeasure>;
  /** Las chinchetas, en el orden en que se pusieron. No entran en el historial de deshacer. */
  pins: Record<string, MapPin>;
  /**
   * Lo que se dibuja con el lápiz (`DrawingStroke` de Atlas, tal cual): trazos, líneas, formas,
   * sellos y celdas pintadas. Su lugar entre ellos y los textos lo dice su `order`.
   */
  drawings: Record<string, DrawingStroke>;
  /** Los textos escritos sobre el mapa (`TextElement` de Atlas, tal cual). */
  texts: Record<string, TextElement>;
  /** El clima de la escena (`SceneWeather` de Atlas), o null si no hay. Se guarda con la escena y no se deshace. */
  weather: SceneWeather | null;
  /**
   * La niebla que pinta el narrador, como la guarda Atlas: trazos que tapan o destapan, en el orden
   * de su `timestamp`. Lo tapado es lo que queda de aplicarlos uno tras otro.
   */
  fog: Record<string, FogOperation>;
  /**
   * Lo que los tokens ya vieron (las zonas exploradas), como lo guarda Atlas: la imagen de la
   * memoria (`ExploredMemory`) hecha una dirección `data:`. Null mientras no se exploró nada.
   */
  exploredMask: string | null;
  /** Cuántas ediciones a mano lleva la memoria: deshacer y rehacer mueven esta cuenta y la memoria la sigue. */
  exploredEdits: number;
  /** Lo que la memoria de Atlas lee además: acá hay un solo mapa y nunca está cargando. */
  mapPath: string | null;
  isMapLoading: boolean;
  setExploredMask(mask: string | null, level?: string | null): void;
  setExploredEdits(count: number): void;
  replaceScene(scene: { grid: SceneGrid; tokens: MapToken[]; walls?: MapWall[]; lights?: MapLight[]; lightZones?: LightZone[]; measures?: KeptMeasure[]; pins?: MapPin[]; drawings?: DrawingStroke[]; texts?: TextElement[]; lighting?: SceneLight; weather?: SceneWeather | null; fog?: FogOperation[] }): void;
  setGrid(grid: SceneGrid): void;
  setLighting(lighting: SceneLight): void;
  setWeather(weather: SceneWeather | null): void;
  putWall(wall: MapWall): void;
  removeWall(id: string): void;
  /** Una edición entera de los muros, de una vez: saca los de `remove` y pone los de `add`. */
  editWalls(remove: readonly string[], add: readonly MapWall[]): void;
  putLight(light: MapLight): void;
  removeLight(id: string): void;
  putLightZone(zone: LightZone): void;
  removeLightZone(id: string): void;
  putMeasure(measure: KeptMeasure): void;
  removeMeasure(id: string): void;
  /** Saca varias mediciones de una vez: un solo paso de deshacer. */
  removeMeasures(ids: readonly string[]): void;
  putPin(pin: MapPin): void;
  removePin(id: string): void;
  /** Los dibujos y textos como quedan después de un cambio de Atlas, de una vez (un paso de deshacer). */
  setAnnotations(drawings: Record<string, DrawingStroke>, texts: Record<string, TextElement>): void;
  putDrawing(drawing: DrawingStroke): void;
  removeDrawing(id: string): void;
  putText(text: TextElement): void;
  removeText(id: string): void;
  /** Suma trazos de niebla, después de todos los que hay. */
  addFog(strokes: readonly FogOperationInput[]): void;
  /** Tapa `rect` entero (el mapa). */
  coverAllFog(rect: { x: number; y: number; width: number; height: number }): void;
  /** Quita toda la niebla. */
  clearFog(): void;
  putFog(operation: FogOperation): void;
  removeFog(id: string): void;
  putToken(token: MapToken): void;
  moveToken(id: string, x: number, y: number): void;
  moveTokens(positions: readonly TokenPosition[]): void;
  patchToken(id: string, changes: TokenChanges): void;
  removeToken(id: string): void;
}

export type SceneStore = StoreApi<SceneState>;

function byId<T extends { id: string }>(items: T[]): Record<string, T> {
  return Object.fromEntries(items.map((item) => [item.id, item]));
}

function without<T>(items: Record<string, T>, id: string): Record<string, T> {
  if (!(id in items)) return items;
  const { [id]: _removed, ...rest } = items;
  return rest;
}

/**
 * Lo que deshacer y rehacer recuerdan, entrada por entrada (`UndoDepths` de Atlas): los muros, las
 * luces, las zonas de luz, la niebla, y los dibujos y textos. Un paso solo toca lo que él cambió, así lo que otro
 * narrador hizo mientras tanto queda.
 */
const UNDO_DEPTHS = { walls: 1, lights: 1, lightZones: 1, fog: 1, drawings: 1, texts: 1, exploredEdits: 0 } as const;

/** Un momento posterior al de todos los trazos de niebla, también los de un reloj adelantado (`timeAfterAll` de Atlas). */
export function timeAfterAll(fog: Record<string, FogOperation>): number {
  let newest = -Infinity;
  for (const { timestamp } of Object.values(fog)) {
    if (Number.isFinite(timestamp) && timestamp > newest) newest = timestamp;
  }
  return Math.max(Date.now(), newest + 1);
}

function appended(fog: Record<string, FogOperation>, strokes: readonly FogOperationInput[]): Record<string, FogOperation> {
  const start = timeAfterAll(fog);
  const next = { ...fog };
  strokes.forEach((stroke, index) => {
    const id = crypto.randomUUID();
    next[id] = { id, kind: 'fog', timestamp: start + index, ...stroke } as FogOperation;
  });
  return next;
}

/** Publica todas las posiciones juntas para que la vista nunca lea una selección a medio mover. */
function movedTokens(state: SceneState, positions: readonly TokenPosition[]) {
  let tokens = state.tokens;
  for (const { id, x, y } of positions) {
    const token = tokens[id];
    if (!token || (token.x === x && token.y === y)) continue;
    if (tokens === state.tokens) tokens = { ...tokens };
    tokens[id] = { ...token, x, y };
  }
  return tokens === state.tokens ? state : { tokens };
}

/** El estado de una escena. Lo que se dibuja y lo que se sincroniza sale de acá. Lleva el historial de Atlas (`store.temporal`). */
export function createSceneStore(grid: SceneGrid): SceneStore {
  return createStore<SceneState>()(withHistory(UNDO_DEPTHS)((set) => ({
    grid,
    tokens: {},
    decorDrags: {},
    walls: {},
    lights: {},
    lightZones: {},
    measures: {},
    pins: {},
    drawings: {},
    texts: {},
    lighting: { enabled: false, ambient: 0.1 },
    weather: null,
    fog: {},
    exploredMask: null,
    exploredEdits: 0,
    mapPath: 'scene',
    isMapLoading: false,
    setExploredMask: (exploredMask) => set((state) => (state.exploredMask === exploredMask ? state : { exploredMask })),
    setExploredEdits: (exploredEdits) => set({ exploredEdits }),
    setGrid: (next) => set({ grid: next }),
    setLighting: (lighting) => set({ lighting }),
    setWeather: (weather) => set({ weather }),
    replaceScene: (scene) => set((state) => ({
      grid: scene.grid,
      tokens: byId(scene.tokens),
      decorDrags: {},
      walls: scene.walls ? byId(scene.walls) : state.walls,
      lights: scene.lights ? byId(scene.lights) : state.lights,
      lightZones: scene.lightZones ? byId(scene.lightZones) : state.lightZones,
      measures: scene.measures ? byId(scene.measures) : state.measures,
      pins: scene.pins ? byId(scene.pins) : state.pins,
      drawings: scene.drawings ? byId(scene.drawings) : state.drawings,
      texts: scene.texts ? byId(scene.texts) : state.texts,
      lighting: scene.lighting ?? state.lighting,
      weather: scene.weather !== undefined ? scene.weather : state.weather,
      fog: scene.fog ? byId(scene.fog) : state.fog,
    })),
    putWall: (wall) => set((state) => ({ walls: { ...state.walls, [wall.id]: wall } })),
    removeWall: (id) => set((state) => ({ walls: without(state.walls, id) })),
    editWalls: (remove, add) => set((state) => {
      const walls = { ...state.walls };
      for (const id of remove) delete walls[id];
      for (const wall of add) walls[wall.id] = wall;
      return { walls };
    }),
    putLight: (light) => set((state) => ({ lights: { ...state.lights, [light.id]: light } })),
    removeLight: (id) => set((state) => ({ lights: without(state.lights, id) })),
    putLightZone: (zone) => set((state) => ({ lightZones: { ...state.lightZones, [zone.id]: zone } })),
    removeLightZone: (id) => set((state) => ({ lightZones: without(state.lightZones, id) })),
    putMeasure: (measure) => set((state) => ({ measures: { ...state.measures, [measure.id]: measure } })),
    removeMeasure: (id) => set((state) => ({ measures: without(state.measures, id) })),
    removeMeasures: (ids) => set((state) => {
      const measures = { ...state.measures };
      for (const id of ids) delete measures[id];
      return { measures };
    }),
    putPin: (pin) => set((state) => ({ pins: { ...state.pins, [pin.id]: pin } })),
    removePin: (id) => set((state) => (state.pins[id] ? { pins: without(state.pins, id) } : state)),
    setAnnotations: (drawings, texts) => set((state) => (state.drawings === drawings && state.texts === texts ? state : { drawings, texts })),
    putDrawing: (drawing) => set((state) => ({ drawings: { ...state.drawings, [drawing.id]: drawing } })),
    removeDrawing: (id) => set((state) => ({ drawings: without(state.drawings, id) })),
    putText: (text) => set((state) => ({ texts: { ...state.texts, [text.id]: text } })),
    removeText: (id) => set((state) => ({ texts: without(state.texts, id) })),
    addFog: (strokes) => set((state) => (strokes.length ? { fog: appended(state.fog, strokes) } : state)),
    coverAllFog: ({ x, y, width, height }) => set((state) => {
      // Como en Atlas: lo destapado que estaba marcado como zona deja de estarlo, y un rectángulo tapa todo.
      const fog: Record<string, FogOperation> = {};
      for (const [id, operation] of Object.entries(state.fog)) {
        if (isFogArea(operation)) {
          const { area: _mark, ...plain } = operation;
          fog[id] = plain;
        } else fog[id] = operation;
      }
      return { fog: appended(fog, [{ type: 'rectangle', isErasing: false, x, y, width, height }]) };
    }),
    clearFog: () => set((state) => (Object.keys(state.fog).length ? { fog: {} } : state)),
    putFog: (operation) => set((state) => ({ fog: { ...state.fog, [operation.id]: operation } })),
    removeFog: (id) => set((state) => ({ fog: without(state.fog, id) })),
    putToken: (token) => set((state) => ({ tokens: { ...state.tokens, [token.id]: token } })),
    moveToken: (id, x, y) => set((state) => movedTokens(state, [{ id, x, y }])),
    moveTokens: (positions) => set((state) => movedTokens(state, positions)),
    patchToken: (id, changes) => set((state) => {
      const token = state.tokens[id];
      if (!token) return state;
      const next = { ...token } as Record<string, unknown>;
      for (const [field, value] of Object.entries(changes)) {
        if (value === undefined) delete next[field];
        else next[field] = value;
      }
      return { tokens: { ...state.tokens, [id]: next as unknown as MapToken } };
    }),
    removeToken: (id) => set((state) => {
      if (!(id in state.tokens)) return state;
      const { [id]: _removed, ...tokens } = state.tokens;
      // Su aura se va con él (`dropAurasOf` de Atlas).
      const gone = aurasOf(state.measures, new Set([id]), true);
      const decorDrags = without(state.decorDrags, id);
      if (gone.length === 0) return { tokens, decorDrags };
      const measures = { ...state.measures };
      for (const measure of gone) delete measures[measure];
      return { tokens, measures, decorDrags };
    }),
  })));
}
