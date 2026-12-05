import { createStore, type StoreApi } from 'zustand/vanilla';
import type { GridType } from '../atlas/grid/GridSystem';
import { withHistory } from '../atlas/stores/history';

/** Un token sobre el mapa. `x`, `y` son su centro, en unidades de mundo (píxeles de la imagen). */
export interface MapToken {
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
  /** El token ve: lo que no alcanza a ver queda oculto para su jugador. */
  vision?: boolean;
}

/** Una pared: corta la luz y la vista de un extremo al otro. Coordenadas en unidades de mundo. */
export interface MapWall {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  type: 'solid' | 'door';
  /** Solo puertas: abierta deja pasar luz y vista. */
  open?: boolean;
}

/** Una luz puesta en el mapa. Los radios se cuentan en celdas. */
export interface MapLight {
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
}

/** La iluminación de la escena. Apagada, todo se ve como está dibujado. */
export interface SceneLight {
  enabled: boolean;
  /** Luz sin fuente: 0 es oscuridad total, 1 es pleno día. */
  ambient: number;
}

export interface SceneGrid {
  type: GridType;
  /** Lado de una celda, en unidades de mundo. */
  size: number;
  offsetX: number;
  offsetY: number;
}

export function squareGrid(size: number): SceneGrid {
  return { type: 'square', size, offsetX: 0, offsetY: 0 };
}

export interface SceneState {
  grid: SceneGrid;
  tokens: Record<string, MapToken>;
  walls: Record<string, MapWall>;
  lights: Record<string, MapLight>;
  lighting: SceneLight;
  replaceScene(scene: { grid: SceneGrid; tokens: MapToken[]; walls?: MapWall[]; lights?: MapLight[]; lighting?: SceneLight }): void;
  setGrid(grid: SceneGrid): void;
  setLighting(lighting: SceneLight): void;
  putWall(wall: MapWall): void;
  removeWall(id: string): void;
  /** Una edición entera de los muros, de una vez: saca los de `remove` y pone los de `add`. */
  editWalls(remove: readonly string[], add: readonly MapWall[]): void;
  putLight(light: MapLight): void;
  removeLight(id: string): void;
  putToken(token: MapToken): void;
  moveToken(id: string, x: number, y: number): void;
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
 * Lo que deshacer y rehacer recuerdan, entrada por entrada (`UndoDepths` de Atlas): los muros y las
 * luces. Un paso solo toca lo que él cambió, así lo que otro narrador hizo mientras tanto queda.
 */
const UNDO_DEPTHS = { walls: 1, lights: 1 } as const;

/** El estado de una escena. Lo que se dibuja y lo que se sincroniza sale de acá. Lleva el historial de Atlas (`store.temporal`). */
export function createSceneStore(grid: SceneGrid): SceneStore {
  return createStore<SceneState>()(withHistory(UNDO_DEPTHS)((set) => ({
    grid,
    tokens: {},
    walls: {},
    lights: {},
    lighting: { enabled: false, ambient: 0.1 },
    setGrid: (next) => set({ grid: next }),
    setLighting: (lighting) => set({ lighting }),
    replaceScene: (scene) => set((state) => ({
      grid: scene.grid,
      tokens: byId(scene.tokens),
      walls: scene.walls ? byId(scene.walls) : state.walls,
      lights: scene.lights ? byId(scene.lights) : state.lights,
      lighting: scene.lighting ?? state.lighting,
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
    putToken: (token) => set((state) => ({ tokens: { ...state.tokens, [token.id]: token } })),
    moveToken: (id, x, y) => set((state) => {
      const token = state.tokens[id];
      if (!token || (token.x === x && token.y === y)) return state;
      return { tokens: { ...state.tokens, [id]: { ...token, x, y } } };
    }),
    removeToken: (id) => set((state) => {
      if (!(id in state.tokens)) return state;
      const { [id]: _removed, ...tokens } = state.tokens;
      return { tokens };
    }),
  })));
}
