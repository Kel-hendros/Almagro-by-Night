import { createStore, type StoreApi } from 'zustand/vanilla';
import type { GridType } from '../atlas/grid/GridSystem';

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
  replaceScene(scene: { grid: SceneGrid; tokens: MapToken[] }): void;
  setGrid(grid: SceneGrid): void;
  putToken(token: MapToken): void;
  moveToken(id: string, x: number, y: number): void;
  removeToken(id: string): void;
}

export type SceneStore = StoreApi<SceneState>;

/** El estado de una escena. Lo que se dibuja y lo que se sincroniza sale de acá. */
export function createSceneStore(grid: SceneGrid): SceneStore {
  return createStore<SceneState>((set) => ({
    grid,
    tokens: {},
    setGrid: (next) => set({ grid: next }),
    replaceScene: (scene) => set({
      grid: scene.grid,
      tokens: Object.fromEntries(scene.tokens.map((token) => [token.id, token])),
    }),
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
  }));
}
