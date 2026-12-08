// NUESTRO, no de Atlas. Ocupa el lugar de `pixi/pinSceneLevelMenu.ts` de Atlas.
//
// En Atlas suma al menú de una chincheta la planta en la que abre la escena que enlaza. Acá una
// chincheta no enlaza escenas: el menú se abre como viene.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.

import type { ContextMenuEntry } from '../react/components/context-menu/AtlasContextMenu';
import { openContextMenuGlobal } from '../react/root/ContextMenuContext';
import type { ViewAtlasStore } from '../storeFactory';
import type { NotePin } from '../types';

export type PinnedSceneLevels = (pin: NotePin) => Promise<readonly unknown[] | null>;

export function openPinMenu(_store: ViewAtlasStore, _pin: NotePin, entries: ContextMenuEntry[], position: { x: number; y: number }, _read: PinnedSceneLevels | null | undefined): void {
  openContextMenuGlobal(entries, position);
}
