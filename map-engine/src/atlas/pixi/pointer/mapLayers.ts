// NUESTRO, no de Atlas. Ocupa el lugar de `pixi/pointer/mapLayers.ts` de Atlas.
//
// En Atlas reúne todas las capas del mapa que toman el puntero. Acá cada capa se engancha por su
// lado (`engine/`), y de este archivo solo hace falta lo que las chinchetas le piden.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.

import type { FederatedPointerEvent } from 'pixi.js';

/** Las chinchetas, con cualquier herramienta. */
export interface PinPointer {
  hitTest(x: number, y: number): string | null;
  /** Se apretó la chincheta `id`: con el botón principal se arrastra o se abre, con el secundario abre su menú. */
  press(id: string, event: FederatedPointerEvent): void;
  /** El puntero está sobre la chincheta `id`, o sobre ninguna (null). */
  hover(id: string | null, event?: FederatedPointerEvent): void;
}
