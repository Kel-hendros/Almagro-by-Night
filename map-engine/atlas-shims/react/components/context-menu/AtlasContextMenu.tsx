// NUESTRO, no de Atlas. Ocupa el lugar de `react/components/context-menu/AtlasContextMenu.tsx`
// de Atlas, que dibuja sus menús con React.
//
// Las piezas de Atlas que se traen sin tocar toman de acá la forma de una entrada de menú y la
// línea que separa dos grupos. Las entradas son las de `react/root/ContextMenuContext` (también
// nuestro), que le pasa el menú a quien use el motor para que lo dibuje.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.
import type { ContextMenuEntry } from '../../root/ContextMenuContext';

export type { ContextMenuEntry, MenuStepper } from '../../root/ContextMenuContext';

/** Una línea entre dos grupos de filas. */
export const MENU_SEPARATOR: ContextMenuEntry = { type: 'custom', separator: true };
