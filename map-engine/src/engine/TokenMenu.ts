import type { MeasurementSettings } from '../atlas/grid/measurementFormat';
import { t } from '../atlas/i18n';
import { emissionOf, lightPresetOf } from '../atlas/lighting/lightPresetChoice';
import { lightPresetName } from '../atlas/lighting/lightPresetNames';
import { countsHeight, heightField, MAX_TOKEN_HEIGHT, signedHeight, steppedHeight, tokenHeight } from '../atlas/measure/tokenHeight';
import { TOKEN_SIZE_OPTIONS } from '../atlas/pixi/token-renderer/tokenSizeOptions';
import type { MenuStepper } from '../atlas/react/root/ContextMenuContext';
import type { LightPresetDefinition } from '../atlas/types/lightPresetTypes';
import type { MapMenuEntry } from './atlasStore';
import { visionOf, type MapToken, type TokenChanges } from './sceneStore';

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
  /** Cambia cada token del menú desde como está él (su altura, su visión). */
  changeEach(changes: (token: MapToken) => TokenChanges): void;
  /** Los tokens del menú, como están ahora. */
  targets(): MapToken[];
  /** Avisa cuando cambia algún token de la escena; devuelve cómo dejar de avisar. */
  follow(onChange: () => void): () => void;
  /** Cómo mide distancias la escena. */
  measurement(): MeasurementSettings;
  /** Las luces que un token puede llevar: las predefinidas del mapa. */
  lightPresets(): readonly LightPresetDefinition[];
  duplicate(): void;
  copy(): void;
  /** Abre el diálogo "Editar token" del token sobre el que se abrió el menú. */
  edit(): void;
  remove(): void;
}

/**
 * "Altura" (`tokenHeightSubmenu` de Atlas): − valor + de a una celda, cada token desde su altura,
 * y una fila que los baja a todos al piso. Bajo el piso también es una altura (un pozo). El
 * submenú queda abierto y sigue a los tokens.
 */
function heightSubmenu(actions: TokenMenuActions): MapMenuEntry | null {
  if (!countsHeight(actions.measurement())) return null;
  const setHeights = (next: (height: number) => number): void => actions.changeEach((token) => heightField(next(tokenHeight(token))));
  const children = (): MapMenuEntry[] => {
    const settings = actions.measurement();
    const heights = actions.targets().map((token) => tokenHeight(token));
    const step = (steps: number): void => setHeights((height) => steppedHeight(height, steps, settings));
    return [
      { type: 'item', label: t('token.height'), keepOpen: true, onClick: () => undefined, stepper: heightStepper(heights, settings, step) },
      { type: 'item', label: t('token.onTheFloor'), keepOpen: true, disabled: heights.every((height) => height === 0), onClick: () => setHeights(() => 0) },
    ];
  };
  return { type: 'submenu', label: t('token.height'), icon: 'move-vertical', children, subscribe: actions.follow };
}

/** La altura que comparten, o entre cuáles están si difieren ("3 m–9 m"). */
function heightStepper(heights: readonly number[], settings: MeasurementSettings, step: (steps: number) => void): MenuStepper {
  const low = heights.length > 0 ? Math.min(...heights) : 0;
  const high = heights.length > 0 ? Math.max(...heights) : 0;
  return {
    value: low === high ? signedHeight(low, settings) : `${signedHeight(low, settings)}–${signedHeight(high, settings)}`,
    label: t('token.height'),
    canDecrement: heights.some((height) => height > -MAX_TOKEN_HEIGHT),
    onDecrement: () => step(-1),
    onIncrement: () => step(1),
  };
}

/**
 * La visión y la luz que lleva (`tokenLightingEntries` de Atlas): el token dice qué está tildado.
 * Una luz propia no tilda nada: no es ninguna ni una de las predefinidas.
 */
function lightingEntries(token: MapToken, actions: TokenMenuActions): MapMenuEntry[] {
  const presets = actions.lightPresets();
  const sees = visionOf(token).enabled;
  const current = token.light ? lightPresetOf(token.light, presets) ?? 'custom' : null;
  const option = (label: string, preset: LightPresetDefinition | null): MapMenuEntry => ({
    type: 'item',
    label,
    checked: current === preset,
    onClick: () => actions.change({ light: preset ? emissionOf(preset) : undefined }),
  });
  return [
    {
      type: 'item',
      label: t('vision.toggle'),
      icon: 'scan-eye',
      checked: sees,
      // Cada uno conserva su alcance, su ángulo y sus sentidos.
      onClick: () => actions.changeEach((each) => ({ vision: { ...each.vision, enabled: !sees } })),
    },
    {
      type: 'submenu',
      label: t('vision.carryLight'),
      icon: 'flame',
      children: [option(t('common.none'), null), ...presets.map((preset) => option(lightPresetName(preset), preset))],
    },
  ];
}

/**
 * El menú de clic derecho de un token, para el narrador: lo que de `tokenActions` de Atlas
 * (`selection/tokenActionList.ts`) ya hace este mapa, en su orden. Vale para todos los elegidos
 * si el token es uno de ellos; lo tildado y el "Ocultar" o "Mostrar" los dice ese token.
 */
export function tokenMenuEntries(token: MapToken, actions: TokenMenuActions): MapMenuEntry[] {
  const height = heightSubmenu(actions);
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
    ...(height ? [height] : []),
    {
      type: 'item',
      label: token.hidden ? t('token.show') : t('token.hide'),
      icon: token.hidden ? 'eye' : 'eye-off',
      onClick: () => actions.change({ hidden: token.hidden ? undefined : true }),
    },
    ...lightingEntries(token, actions),
    { type: 'item', label: t('common.duplicate'), icon: 'files', onClick: actions.duplicate },
    { type: 'item', label: t('common.copy'), icon: 'copy', onClick: actions.copy },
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
