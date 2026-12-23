import { GENERIC_SENSES } from '../atlas/gameSystems/senses/generic';
import { computeTokenPixelSize } from '../atlas/pixi/token-renderer/tokenSizing';
import { parseTokenSenses } from '../atlas/gameSystems/senseValidation';
import type { SenseDefinition, TokenSense } from '../atlas/types/senseTypes';
import type { SightRules } from '../atlas/vision/sightRules';
import { tokenSenses } from '../atlas/vision/tokenSenses';

/**
 * El tacto: lo que una ficha conoce de lo que tiene pegado aunque no vea. Lo tiene toda ficha
 * que ve, sin que nadie se lo cargue. Las paredes lo frenan, anda sin luz y estando cegado, y
 * muestra el mapa en blanco y negro. Es impreciso: a otra ficha se la percibe, no se la ve.
 */
export const TOUCH: SenseDefinition = {
  id: 'abn-touch',
  name: 'Tacto',
  description: 'Percibe lo que tiene pegado, aunque no haya luz.',
  lineOfSight: true,
  sees: { bright: 'normal', dim: 'normal', dark: 'as-dim', magicalDark: 'as-dim' },
  look: 'black-and-white',
  reveals: 'all',
  precise: false,
  seesInvisible: false,
  worksWhileBlinded: true,
  range: 'required',
};

/** Hasta dónde llega el tacto de una ficha que no dice otra cosa, en metros desde su borde. */
export const TOUCH_METERS = 0.8;

/** El tacto que se le cargó a una ficha (`vision.senses`), en metros desde su borde; sin dato, no tiene uno propio. */
export function ownTouch(vision: { senses?: unknown } | undefined): number | undefined {
  return parseTokenSenses(vision?.senses)?.find((sense) => sense.id === TOUCH.id)?.range;
}

/** Hasta dónde llega el tacto de una ficha, en metros desde su borde: el suyo, o el de todas. */
export function touchMeters(vision: { senses?: unknown } | undefined): number {
  return ownTouch(vision) ?? TOUCH_METERS;
}

/** Los sentidos de una ficha con ese tacto propio, o sin él (`meters` sin dato); sin ninguno, sin lista. */
export function withTouch(senses: unknown, meters: number | undefined): TokenSense[] | undefined {
  const others = (parseTokenSenses(senses) ?? []).filter((sense) => sense.id !== TOUCH.id);
  const next = meters === undefined ? others : [...others, { id: TOUCH.id, range: meters }];
  return next.length ? next : undefined;
}

const DEFINITIONS: readonly SenseDefinition[] = [...GENERIC_SENSES, TOUCH];
let cached: { cellSize: number; metersPerCell: number; rules: SightRules } | null = null;

/**
 * Las reglas de visión de una escena: los sentidos genéricos de Atlas más el tacto, que se suma a
 * los de cada ficha. El alcance se cuenta desde el borde, así el tamaño de la ficha no lo cambia:
 * Atlas mide desde el centro, por eso se le suma el radio.
 */
export function touchRules(cellSize: number, metersPerCell: number): SightRules {
  if (cached?.cellSize === cellSize && cached.metersPerCell === metersPerCell) return cached.rules;
  // El radio dibujado de la ficha, en metros (el mismo con el que se la ve en el mapa).
  const radius = (size: number | undefined): number => computeTokenPixelSize(cellSize, size || 1) / 2 / cellSize * metersPerCell;
  const base = { definitions: DEFINITIONS, conditions: [] };
  const rules: SightRules = {
    ...base,
    visionOf: (token) => ({
      senses: [
        ...tokenSenses(token.vision, base).filter((sense) => sense.id !== TOUCH.id),
        { id: TOUCH.id, range: radius(token.size) + touchMeters(token.vision) },
      ],
      ...(token.vision?.range !== undefined && { sightRange: token.vision.range }),
    }),
  };
  cached = { cellSize, metersPerCell, rules };
  return rules;
}
