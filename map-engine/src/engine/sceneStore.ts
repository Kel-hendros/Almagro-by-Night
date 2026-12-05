import { createStore, type StoreApi } from 'zustand/vanilla';

/** Un token sobre el mapa. `x`, `y` son su centro, en unidades de mundo (píxeles de la imagen). */
export interface MapToken {
  id: string;
  name: string;
  x: number;
  y: number;
  /** Tamaño como lo cuenta Atlas: 1 ocupa una celda, 1.5 ocupa 2×2, 2 ocupa 3×3. */
  size: number;
  color: number;
  imageUrl?: string;
}

export interface SceneState {
  /** Lado de una celda de la grilla, en unidades de mundo. */
  gridSize: number;
  tokens: Record<string, MapToken>;
  replaceScene(scene: { gridSize: number; tokens: MapToken[] }): void;
  putToken(token: MapToken): void;
  moveToken(id: string, x: number, y: number): void;
  removeToken(id: string): void;
}

export type SceneStore = StoreApi<SceneState>;

/** El estado de una escena. Lo que se dibuja y lo que se sincroniza sale de acá. */
export function createSceneStore(gridSize: number): SceneStore {
  return createStore<SceneState>((set) => ({
    gridSize,
    tokens: {},
    replaceScene: (scene) => set({
      gridSize: scene.gridSize,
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
