import { GENERIC_SENSES } from '../atlas/gameSystems/senses/generic';
import { computeTokenPixelSize } from '../atlas/pixi/token-renderer/tokenSizing';
import type { SenseDefinition } from '../atlas/types/senseTypes';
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

/** Hasta dónde llega el tacto, en metros desde el borde de la ficha. */
export const TOUCH_METERS = 0.8;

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
        ...tokenSenses(token.vision, base),
        { id: TOUCH.id, range: radius(token.size) + TOUCH_METERS },
      ],
      ...(token.vision?.range !== undefined && { sightRange: token.vision.range }),
    }),
  };
  cached = { cellSize, metersPerCell, rules };
  return rules;
}
