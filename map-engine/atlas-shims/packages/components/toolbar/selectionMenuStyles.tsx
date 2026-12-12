// NUESTRO, no de Atlas. Ocupa el lugar de `packages/components/toolbar/selectionMenuStyles.tsx`
// de Atlas, que arma con React las filas Color y Tamaño del menú de dibujos y textos.
//
// Es la misma función con las mismas filas; lo único que cambia es que el punto de color de cada
// fila se dice con su valor (`swatch`) en vez de con un elemento de React, y que los colores y los
// tamaños se leen de donde Atlas los define sin pasar por sus botones de React.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.
import type { StoreApi } from 'zustand';
import { isLocked } from '../../../annotations/annotationLock';
import { DRAW_SIZES, type Annotation } from '../../../annotations/annotationTypes';
import { drawCell } from '../../../annotations/drawSizes';
import { t } from '../../../i18n';
import type { ContextMenuEntry } from '../../../react/root/ContextMenuContext';
import type { ViewAtlasState } from '../../../storeFactory';
import { shownValue, styledBy } from './drawStyle';
import { pickDrawStyle } from './drawStyleStore';

/** Los colores que puede tener un dibujo (`MAP_COLOR_SWATCHES` de Atlas). */
export const DRAW_COLORS = [
  { value: '#ffffff', label: t('color.white') },
  { value: '#000000', label: t('color.black') },
  { value: '#e93147', label: t('color.red') },
  { value: '#ec7500', label: t('color.orange') },
  { value: '#e0ac00', label: t('color.yellow') },
  { value: '#08b94e', label: t('color.green') },
  { value: '#086ddd', label: t('color.blue') },
  { value: '#7852ee', label: t('color.purple') },
] as const;

/** Las filas Color y Tamaño del menú de los dibujos y textos elegidos, cada una un submenú con la opción que comparten tildada. */
export function selectionMenuStyles(selected: readonly Annotation[], store: StoreApi<ViewAtlasState>): ContextMenuEntry[] {
  const locked = selected.every((annotation) => isLocked(annotation));
  const state = store.getState();
  const cell = drawCell(state.grid);
  const rows: ContextMenuEntry[] = [];
  if (selected.length > 0 && styledBy('color', selected).length === selected.length) {
    const shown = shownValue('color', state.drawTool, selected, cell);
    rows.push(locked ? disabledRow(t('toolbar.colour'), 'palette') : {
      type: 'submenu',
      label: t('toolbar.colour'),
      icon: 'palette',
      children: DRAW_COLORS.map((swatch) => ({
        type: 'item',
        label: swatch.label,
        swatch: swatch.value,
        checked: shown === swatch.value,
        onClick: () => pickDrawStyle(store, 'color', swatch.value),
      })),
    });
  }
  // Un tamaño solo donde todos los elegidos tienen uno (`selectionBarTools` de Atlas).
  if (selected.length > 0 && styledBy('size', selected).length === selected.length) {
    const shown = shownValue('size', state.drawTool, selected, cell);
    rows.push(locked ? disabledRow(t('draw.size'), 'ruler') : {
      type: 'submenu',
      label: t('draw.size'),
      icon: 'ruler',
      children: DRAW_SIZES.map((size) => ({
        type: 'item',
        label: t(`draw.size.${size}`),
        checked: shown === size,
        onClick: () => pickDrawStyle(store, 'size', size),
      })),
    });
  }
  return rows;
}

function disabledRow(label: string, icon: string): ContextMenuEntry {
  return { type: 'item', label, icon, disabled: true, onClick: () => undefined };
}
