import { parseTokenSenses } from '../atlas/gameSystems/senseValidation';
import { GENERIC_SENSES } from '../atlas/gameSystems/senses/generic';
import { seeing, sensesOf } from '../atlas/gameSystems/senses/senseHelpers';
import { computeTokenPixelSize } from '../atlas/pixi/token-renderer/tokenSizing';
import type { SenseDefinition, TokenSense } from '../atlas/types/senseTypes';
import type { SightRules } from '../atlas/vision/sightRules';
import { tokenSenses } from '../atlas/vision/tokenSenses';

/** Lo que tienen en común los sentidos que perciben lo pegado a la ficha: sin luz, sin ojos, en blanco y negro, y las paredes los frenan. */
const BY_TOUCH = {
  lineOfSight: true,
  sees: { bright: 'normal', dim: 'normal', dark: 'as-dim', magicalDark: 'as-dim' },
  look: 'black-and-white',
  reveals: 'all',
  precise: false,
  seesInvisible: false,
  worksWhileBlinded: true,
  range: 'required',
} as const;

/**
 * Los sentidos de Vampiro V20, como Atlas define los de cada sistema de juego (`sensesOf`: el id es
 * `v20-` más la clave, y no se cambia nunca, porque las fichas lo guardan). La vista normal no va
 * en la lista: la tiene toda ficha que ve (`NORMAL_SIGHT` de Atlas).
 */
export const V20_SENSES = sensesOf('v20', {
  touch: {
    name: 'Tacto',
    description: 'Percibe lo que tiene pegado, aunque no haya luz.',
    ...BY_TOUCH,
    defaultRange: 0.8,
  },
  'eyes-of-the-beast': {
    name: 'Ojos de la Bestia',
    description: 'Ve en la penumbra como a plena luz. En oscuridad total no ve nada.',
    ...seeing({ bright: 'normal', dim: 'as-bright', dark: 'none', magicalDark: 'none' }),
    range: 'unlimited',
  },
  'heightened-senses': {
    name: 'Sentidos aumentados',
    description: 'Auspex: percibe lo que tiene cerca aunque no haya luz, más lejos que el tacto.',
    ...BY_TOUCH,
    defaultRange: 1.3,
  },
  darkvision: {
    name: 'Visión en la oscuridad',
    description: 'Ve en la oscuridad hasta su alcance, en grises.',
    ...seeing({ bright: 'normal', dim: 'normal', dark: 'as-dim', magicalDark: 'none' }, 'monochrome'),
    range: 'required',
    defaultRange: 18,
    role: 'darkvision',
  },
});

const byId = (id: string): SenseDefinition => V20_SENSES.find((sense) => sense.id === id)!;

/** El tacto: lo tiene toda ficha que ve, sin que nadie se lo cargue. */
export const TOUCH = byId('v20-touch');

/** Los sentidos que se le eligen a una ficha: todos menos el tacto, que tiene siempre. */
export const CHOSEN_SENSES: readonly SenseDefinition[] = V20_SENSES.filter((sense) => sense !== TOUCH);

/**
 * Los que perciben lo pegado: su alcance se cuenta desde el borde de la ficha, así el tamaño no lo
 * cambia, y a otra ficha la perciben de borde a borde (ver `Lighting`).
 */
const FROM_EDGE = new Set(V20_SENSES.filter((sense) => sense.worksWhileBlinded).map((sense) => sense.id));

/** Los sentidos cargados en una ficha (`vision.senses`), como los lee Atlas. */
export function listedSenses(vision: { senses?: unknown } | undefined): TokenSense[] {
  return parseTokenSenses(vision?.senses) ?? [];
}

/** Los sentidos de una ficha que ve: los cargados, más el tacto si no lo trae con alcance propio. */
function sensesOfToken(vision: { senses?: unknown } | undefined, listed: readonly TokenSense[] = listedSenses(vision)): TokenSense[] {
  return listed.some((sense) => sense.id === TOUCH.id) ? [...listed] : [...listed, { id: TOUCH.id }];
}

/** Hasta dónde percibe una ficha lo que tiene pegado, en metros desde su borde: el mayor de sus sentidos de ese tipo. */
export function edgeReach(vision: { senses?: unknown } | undefined): number {
  return Math.max(...sensesOfToken(vision).filter((sense) => FROM_EDGE.has(sense.id)).map((sense) => sense.range ?? byId(sense.id).defaultRange ?? 0));
}

const DEFINITIONS: readonly SenseDefinition[] = [...GENERIC_SENSES, ...V20_SENSES];
let cached: { cellSize: number; metersPerCell: number; rules: SightRules } | null = null;

/**
 * Las reglas de visión de una escena: los sentidos de V20 (y los genéricos de Atlas, por si una
 * ficha trae uno) y cómo percibe cada ficha. A los que se cuentan desde el borde se les suma el
 * radio dibujado de la ficha, porque Atlas mide desde el centro.
 */
export function v20Rules(cellSize: number, metersPerCell: number): SightRules {
  if (cached?.cellSize === cellSize && cached.metersPerCell === metersPerCell) return cached.rules;
  const radius = (size: number | undefined): number => computeTokenPixelSize(cellSize, size || 1) / 2 / cellSize * metersPerCell;
  const base = { definitions: DEFINITIONS, conditions: [] };
  const rules: SightRules = {
    ...base,
    visionOf: (token) => ({
      senses: sensesOfToken(token.vision, tokenSenses(token.vision, base)).map((sense) => FROM_EDGE.has(sense.id)
        ? { id: sense.id, range: radius(token.size) + (sense.range ?? byId(sense.id).defaultRange ?? 0) }
        : sense),
      ...(token.vision?.range !== undefined && { sightRange: token.vision.range }),
    }),
  };
  cached = { cellSize, metersPerCell, rules };
  return rules;
}
