// NUESTRO, no de Atlas. Ocupa el lugar de `storeFactory.ts` de Atlas, que arma su estado completo
// y arrastra toda su aplicación (Obsidian, React, guardado en archivos).
//
// El código de Atlas que se trae sin tocar importa de acá el tipo de su estado. Este archivo se lo
// describe con los mismos tipos de Atlas, pero solo con las partes que nuestro motor le sabe dar:
// si una pieza de Atlas lee algo que no está en la lista, no compila, y ahí se ve qué falta atar.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.
// Sin esto `Mutate` no conoce a 'zustand/subscribeWithSelector'.
import type {} from 'zustand/middleware';
import type { Mutate, StoreApi } from 'zustand/vanilla';
import type { ViewState } from './types/viewState';

/** Lo que nuestro motor le muestra a las piezas de Atlas de su estado (`engine/atlasStore.ts` lo arma). */
export type ViewAtlasState = Pick<ViewState, 'lighting' | 'exploredBrush'>;

/** El estado como lo leen las piezas de Atlas: leerlo, y seguir sus cambios (enteros o de una parte). */
export type ViewAtlasStore = Mutate<StoreApi<ViewAtlasState>, [['zustand/subscribeWithSelector', never]]>;
