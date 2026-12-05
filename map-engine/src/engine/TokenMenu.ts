import { t } from '../atlas/i18n';
import { TOKEN_SIZE_OPTIONS } from '../atlas/pixi/token-renderer/tokenSizeOptions';
import type { MapMenuEntry } from './atlasStore';
import type { MapToken, TokenChanges } from './sceneStore';

/** Los colores del anillo que ofrece Atlas (`RING_COLORS` de `selection/tokenActionList.ts`). Acá todo token tiene uno, así que no está "Por defecto". */
const ringColours = (): { name: string; value: number }[] => [
  { name: t('color.blue'), value: 0x086ddd },
  { name: t('color.orange'), value: 0xec7500 },
  { name: t('color.red'), value: 0xe93147 },
  { name: t('color.yellow'), value: 0xe0ac00 },
  { name: t('color.brown'), value: 0xa97142 },
  { name: t('color.purple'), value: 0x7852ee },
  { name: t('color.green'), value: 0x08b94e },
  { name: t('color.pink'), value: 0xd53984 },
  { name: t('color.cyan'), value: 0x00bfbc },
  { name: t('color.gray'), value: 0xababab },
  { name: t('color.white'), value: 0xffffff },
];

export interface TokenMenuActions {
  /** Cambia lo mismo en todos los tokens del menú. */
  change(changes: TokenChanges): void;
  /** Abre el diálogo "Editar token" del token sobre el que se abrió el menú. */
  edit(): void;
  remove(): void;
}

/**
 * El menú de clic derecho de un token, para el narrador: lo que de `tokenActions` de Atlas
 * (`selection/tokenActionList.ts`) ya hace este mapa, en su orden. Vale para todos los elegidos
 * si el token es uno de ellos; lo tildado y el "Ocultar" o "Mostrar" los dice ese token.
 */
export function tokenMenuEntries(token: MapToken, actions: TokenMenuActions): MapMenuEntry[] {
  return [
    {
      type: 'submenu',
      label: t('menu.size'),
      icon: 'scaling',
      children: TOKEN_SIZE_OPTIONS.map((option) => ({
        type: 'item' as const,
        label: option.label,
        checked: token.size === option.size,
        onClick: () => actions.change({ size: option.size }),
      })),
    },
    {
      type: 'item',
      label: token.hidden ? t('token.show') : t('token.hide'),
      icon: token.hidden ? 'eye' : 'eye-off',
      onClick: () => actions.change({ hidden: token.hidden ? undefined : true }),
    },
    { type: 'item', label: t('editToken.title'), icon: 'edit', onClick: actions.edit },
    {
      type: 'submenu',
      label: t('token.ringColor'),
      icon: 'circle',
      children: ringColours().map((colour) => ({
        type: 'item' as const,
        label: colour.name,
        checked: colour.value === token.color,
        onClick: () => actions.change({ color: colour.value }),
      })),
    },
    { type: 'item', label: t('common.delete'), icon: 'trash', destructive: true, onClick: actions.remove },
  ];
}
