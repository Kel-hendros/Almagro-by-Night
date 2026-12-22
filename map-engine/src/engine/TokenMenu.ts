import { chosenSpeed, speedKindOf, type StatedSpeed } from '../atlas/creatures/statblockSpeeds';
import { formatDistance, formatGameDistance, type MeasurementSettings } from '../atlas/grid/measurementFormat';
import { t } from '../atlas/i18n';
import { emissionOf, lightPresetOf } from '../atlas/lighting/lightPresetChoice';
import { lightPresetName } from '../atlas/lighting/lightPresetNames';
import { auraCells, auraDirection, auraPoints, steppedAura } from '../atlas/measure/auraArea';
import type { KeptAura } from '../atlas/measure/measureTypes';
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
  /** Avisa cuando cambia algún token de la escena, o un aura; devuelve cómo dejar de avisar. */
  follow(onChange: () => void): () => void;
  /** Cómo mide distancias la escena. */
  measurement(): MeasurementSettings;
  /** Las velocidades entre las que ese token puede elegir, la de siempre primero (`TokenMovement.choicesOf` de Atlas): las de su ficha. */
  speedChoices(token: MapToken): StatedSpeed[];
  /** Las luces que un token puede llevar: las predefinidas del mapa. */
  lightPresets(): readonly LightPresetDefinition[];
  /** El aura del token (la primera que tenga), o null. */
  auraOf(tokenId: string): KeptAura | null;
  /** Les da a los tokens sus auras: la de cada uno pasa a llegar hasta donde se dice, o se va si es 0. */
  setAuras(auras: TokenAura[]): void;
  /** Lado de una celda, en unidades de mundo. */
  cellSize(): number;
  duplicate(): void;
  copy(): void;
  /** Abre el diálogo "Editar token" del token sobre el que se abrió el menú. */
  edit(): void;
  remove: (() => void) | null;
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

/** El renglón de una velocidad: su nombre con mayúscula; la que no tiene nombre es andar (`speedLabel` de Atlas). */
function speedLabel(speed: StatedSpeed): string {
  const name = speed.name?.trim() ?? '';
  return name === '' ? t('token.movementWalk') : name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * "Movimiento ▸" (`tokenMovementSubmenu` de Atlas): un renglón por cada velocidad que da la ficha
 * del token, la primera arriba y tildada aquella con la que se mueve. Con varios tokens, un
 * renglón solo se ofrece si todos tienen esa velocidad, y elegirlo la pone en todos. No está para
 * un token sin ficha, ni cuando quedan menos de dos entre las que elegir.
 */
function movementSubmenu(token: MapToken, actions: TokenMenuActions): MapMenuEntry | null {
  const settings = actions.measurement();
  const choices = actions.speedChoices(token);
  const others = actions.targets().flatMap((other) => (other.id === token.id ? [] : [new Set(actions.speedChoices(other).map((speed) => speedKindOf(speed.name)))]));
  // El primer renglón saca lo elegido, que le sirve a todo token con velocidades; los demás piden la velocidad por su nombre.
  const offered = choices.filter((choice, index) => others.every((kinds) => (index === 0 ? kinds.size > 0 : kinds.has(speedKindOf(choice.name)))));
  if (offered.length < 2 || offered[0] !== choices[0]) return null;
  const current = chosenSpeed(choices, token.speedKind);
  return {
    type: 'submenu',
    label: t('token.movement'),
    icon: 'footprints',
    children: offered.map((choice, index) => ({
      type: 'item' as const,
      label: speedLabel(choice),
      detail: formatGameDistance(choice.speed, settings),
      checked: choice === current,
      onClick: () => actions.change({ speedKind: index === 0 ? undefined : choice.name ?? undefined }),
    })),
  };
}

/** El aura que un token pasa a tener (`TokenAura` de Atlas): hasta dónde llega, en metros (0 es ninguna), y sus dos puntos. */
export interface TokenAura {
  tokenId: string;
  aura: number;
  points: { x: number; y: number }[];
}

/**
 * "Aura" (`tokenAuraSubmenu` de Atlas): − valor + de a una celda, cada token desde la suya, y una
 * fila que se las saca a todos. El primer paso hacia arriba le da su aura a un token; bajar hasta
 * nada se la saca. El submenú queda abierto y sigue a los tokens.
 */
function auraSubmenu(actions: TokenMenuActions): MapMenuEntry | null {
  if (!countsHeight(actions.measurement())) return null;
  const aurasNow = (): number[] => actions.targets().map((token) => actions.auraOf(token.id)?.aura ?? 0);
  const setAuras = (next: (aura: number) => number): void => {
    const { unitDistance } = actions.measurement();
    const grid = { size: actions.cellSize() };
    actions.setAuras(actions.targets().map((token) => {
      const known = actions.auraOf(token.id);
      const aura = next(known?.aura ?? 0);
      return { tokenId: token.id, aura, points: auraPoints(token, auraCells(aura, unitDistance), grid, known ? auraDirection(known) : undefined) };
    }));
  };
  const children = (): MapMenuEntry[] => {
    const settings = actions.measurement();
    const auras = aurasNow();
    const step = (steps: number): void => setAuras((aura) => steppedAura(aura, steps, settings));
    return [
      { type: 'item', label: t('token.aura'), keepOpen: true, onClick: () => undefined, stepper: auraStepper(auras, settings, step) },
      { type: 'item', label: t('token.noAura'), keepOpen: true, disabled: auras.every((aura) => aura === 0), onClick: () => setAuras(() => 0) },
    ];
  };
  return { type: 'submenu', label: t('token.aura'), icon: 'circle-dot', children, subscribe: actions.follow };
}

/** Hasta dónde llegan, o entre cuánto y cuánto si difieren ("1,5 m–3 m"). */
function auraStepper(auras: readonly number[], settings: MeasurementSettings, step: (steps: number) => void): MenuStepper {
  const low = auras.length > 0 ? Math.min(...auras) : 0;
  const high = auras.length > 0 ? Math.max(...auras) : 0;
  const written = (aura: number): string => (aura === 0 && settings.mode === 'abstract' ? '–' : formatDistance(auraCells(aura, settings.unitDistance), settings));
  return {
    value: low === high ? written(low) : `${written(low)}–${written(high)}`,
    label: t('token.aura'),
    canDecrement: high > 0,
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
  const aura = auraSubmenu(actions);
  const movement = movementSubmenu(token, actions);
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
    ...(movement ? [movement] : []),
    ...(height ? [height] : []),
    ...(aura ? [aura] : []),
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
    ...(actions.remove ? [{ type: 'item' as const, label: t('common.delete'), icon: 'trash', destructive: true, onClick: actions.remove }] : []),
  ];
}
