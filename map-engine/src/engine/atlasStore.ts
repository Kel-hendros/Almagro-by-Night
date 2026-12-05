import { subscribeWithSelector } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { DEFAULT_EXPLORED_BRUSH, type ExploredBrushOptions } from '../atlas/lighting/exploredEdits';
import type { ViewAtlasState, ViewAtlasStore } from '../atlas/storeFactory';
import type { SceneStore } from './sceneStore';

/**
 * Nuestra escena, vista como el estado de Atlas: lo que leen las piezas de Atlas que se traen
 * enteras (sus "directores", que piden `ViewAtlasStore`). Qué partes tiene lo dice
 * `atlas-shims/storeFactory.ts`; acá se arma cada una desde lo nuestro y se mantiene al día.
 *
 * - Lo que es de la escena (la iluminación) sale de nuestro estado, que es el que se guarda.
 * - Lo que en Atlas es de la pantalla (qué hace cada herramienta) vive acá, y lo cambia la barra.
 */
export interface AtlasStore {
  readonly store: ViewAtlasStore;
  /** Qué hace el modo de zonas exploradas: en Atlas, `setExploredBrush`. */
  setExploredBrush(changes: Partial<ExploredBrushOptions>): void;
  destroy(): void;
}

export function createAtlasStore(scene: SceneStore): AtlasStore {
  const store = createStore<ViewAtlasState>()(subscribeWithSelector(() => ({
    lighting: scene.getState().lighting,
    exploredBrush: DEFAULT_EXPLORED_BRUSH,
  })));
  const unsubscribe = scene.subscribe((state, previous) => {
    if (state.lighting !== previous.lighting) store.setState({ lighting: state.lighting });
  });
  return {
    store,
    setExploredBrush: (changes) => store.setState((state) => ({ exploredBrush: { ...state.exploredBrush, ...changes } })),
    destroy: unsubscribe,
  };
}
