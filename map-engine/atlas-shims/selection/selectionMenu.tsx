// NUESTRO, no de Atlas. Ocupa el lugar de `selection/selectionMenu.tsx` de Atlas, que es igual
// salvo por una cosa: las acciones que en Atlas comparten una fila (`sideBySide`, dibujada con
// React) acá van cada una en su fila.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.
import type { ContextMenuEntry } from '../react/components/context-menu/AtlasContextMenu';
import type { RunAction, SelectionAction } from './selectionActions';

function item(action: RunAction): ContextMenuEntry {
  return {
    type: 'item',
    label: action.label,
    ...(action.icon !== undefined && { icon: action.icon }),
    ...(action.checked !== undefined && { checked: action.checked }),
    ...(!action.enabled && { disabled: true }),
    ...(action.destructive && { destructive: true }),
    onClick: () => action.run(),
  };
}

/** El menú de `actions`, fila por fila en su orden: una acción es una opción, y las que abren opciones son un submenú. */
export function selectionMenu(actions: readonly SelectionAction[], _close: () => void = () => undefined): ContextMenuEntry[] {
  const entries: ContextMenuEntry[] = [];
  for (const action of actions) {
    if (action.kind === 'row') entries.push(action.row);
    else if (action.kind === 'run') entries.push(item(action));
    else {
      entries.push({
        type: 'submenu', label: action.label, ...(action.icon !== undefined && { icon: action.icon }), children: action.choices,
        ...(action.follow && { subscribe: action.follow }),
      });
    }
  }
  return entries;
}
