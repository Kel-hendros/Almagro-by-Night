// Metros sobre un mismo nivel de referencia. Una pared sin datos conserva
// el bloqueo original, incluso para fichas que ya volaban o estaban en un pozo.
export const DEFAULT_BODY = 1.8;
export const DEFAULT_LIGHT = 0;
export interface Body { elevation?: number; bodyHeight?: number; eyeHeight?: number }
interface Span { elevation?: number | undefined; wallHeight?: number | undefined }

export function eyes(body: Body): number {
  const h = body.bodyHeight ?? DEFAULT_BODY;
  return (body.elevation ?? 0) + Math.min(h, body.eyeHeight ?? h * .93);
}

export function atHeight(w: Span, z: number): boolean {
  if (w.elevation === undefined && w.wallHeight === undefined) return true;
  const bottom = w.elevation ?? 0;
  return z >= bottom && z < bottom + (w.wallHeight ?? Infinity);
}

export function overlapsBody(w: Span, body: Body): boolean {
  if (w.elevation === undefined && w.wallHeight === undefined) return true;
  const feet = body.elevation ?? 0;
  const bottom = w.elevation ?? 0;
  return feet < bottom + (w.wallHeight ?? Infinity) && feet + (body.bodyHeight ?? DEFAULT_BODY) > bottom;
}

// Mantener las referencias que usan las cachés de visión, luz y movimiento.
// Se acota la cantidad de niveles guardados al editar alturas con el slider.
function slices<W extends Span>() {
  const cache = new WeakMap<readonly W[], Map<string, readonly W[]> | null>();
  return (walls: readonly W[], z: number, height?: number): readonly W[] => {
    let levels = cache.get(walls);
    if (levels === undefined) {
      levels = walls.some(w => w.elevation !== undefined || w.wallHeight !== undefined) ? new Map() : null;
      cache.set(walls, levels);
    }
    if (!levels) return walls;
    const key = z + '/' + height;
    let result = levels.get(key);
    if (!result) {
      const body = height === undefined ? null : { elevation: z, bodyHeight: height };
      const subset = walls.filter(w => body ? overlapsBody(w, body) : atHeight(w, z));
      result = subset.length === walls.length ? walls : subset;
      if (levels.size >= 64) levels.delete(levels.keys().next().value!);
      levels.set(key, result);
    }
    return result;
  };
}
export const section = slices<import('../atlas/types/wallTypes').WallSegment>();
