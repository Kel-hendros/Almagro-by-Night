// NUESTRO, no de Atlas. Ocupa el lugar de `pixi/pinMenu.ts` de Atlas.
//
// Las filas del menú de una chincheta. En Atlas salen de `pinActions` (abrir la nota de Obsidian,
// vista previa, renombrar con su diálogo, duplicar). Acá la nota es de la chincheta: se abre, se
// edita (nombre, ícono y texto, en su pantalla), se muestra o no a los jugadores, y se elimina.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.

import { t } from '../i18n';
import type { ContextMenuEntry } from '../react/components/context-menu/AtlasContextMenu';
import type { ViewAtlasStore } from '../storeFactory';
import { showsPinName } from '../tools/pinNames';
import type { NotePin } from '../types';
import { dispatchPinAction } from './utils/pinActions';

export function pinMenuEntries(store: ViewAtlasStore & { pinActions?(id: string): ContextMenuEntry[] }, pin: NotePin, _at?: { x: number; y: number }): ContextMenuEntry[] {
  const patch = (changes: { [Field in keyof NotePin]?: NotePin[Field] | undefined }): void => store.getState().patchObject('pins', pin.id, changes);
  const readable = pin.readable === true;
  const named = showsPinName(pin);
  return [
    { type: 'item', label: t('pinMenu.open'), icon: 'file-text', onClick: () => dispatchPinAction('open', pin, store) },
    { type: 'item', label: t('pinMenu.edit'), icon: 'edit', onClick: () => dispatchPinAction('edit', pin, store) },
    { type: 'item', label: t('pinMenu.readable'), icon: 'book-open', checked: readable, onClick: () => patch({ readable: readable ? undefined : true }) },
    { type: 'item', label: t('pinMenu.showName'), icon: 'type', checked: named, onClick: () => patch({ showName: named ? undefined : true }) },
    ...(store.pinActions?.(pin.id) ?? []),
    { type: 'item', label: t('common.delete'), icon: 'trash', destructive: true, onClick: () => store.getState().removeObjects([pin.id]) },
  ];
}
