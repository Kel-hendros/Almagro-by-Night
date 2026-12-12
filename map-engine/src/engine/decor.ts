import type { MapToken, MapWall, SceneState, SceneStore } from './sceneStore';

export interface Decor {
  kind: 'decor';
  assetId: string;
  /** Ancho en casillas y proporción original de la imagen. */
  width: number;
  aspect: number;
  locked?: boolean;
  movement?: boolean;
  sight?: boolean;
  light?: boolean;
}
export type DecorToken = MapToken & { resource: Decor };

export function isDecor(token: MapToken | undefined): token is DecorToken {
  return token?.resource?.kind === 'decor';
}

type Point = { x: number; y: number };

export function decorBox(token: DecorToken, cell: number) {
  const width = token.resource.width * cell;
  return { width, height: width / token.resource.aspect, angle: (token.rotation ?? 0) * Math.PI / 180 };
}

export function containsPoint(token: DecorToken, cell: number, x: number, y: number, center: Point = token): boolean {
  const { width, height, angle } = decorBox(token, cell);
  const dx = x - center.x, dy = y - center.y;
  const c = Math.cos(angle), s = Math.sin(angle);
  return Math.abs(dx * c + dy * s) <= width / 2 && Math.abs(dy * c - dx * s) <= height / 2;
}

/** El arrastre no altera la posición guardada. Al soltar o perder la conexión se deja de usar. */
export function holdDecor(store: SceneStore, id: string, at: Point | null): boolean {
  const { tokens, decorDrags } = store.getState();
  if (!isDecor(tokens[id])) return false;
  if (at) store.setState({ decorDrags: { ...decorDrags, [id]: at } });
  else if (decorDrags[id]) {
    const { [id]: _old, ...others } = decorDrags;
    store.setState({ decorDrags: others });
  }
  return true;
}

function sides(token: DecorToken, cell: number, center: Point): MapWall[] {
  const { width, height, angle } = decorBox(token, cell);
  const c = Math.cos(angle), s = Math.sin(angle);
  const corner = (x: number, y: number) => ({ x: center.x + x * c - y * s, y: center.y + x * s + y * c });
  const w = width / 2, h = height / 2;
  const points = [corner(-w, -h), corner(w, -h), corner(w, h), corner(-w, h)];
  const { movement, sight, light } = token.resource;
  const blocks = sight ? (light ? undefined : 'sight') : (light ? 'light' : 'movement');
  return points.map(({ x, y }, i) => {
    const end = points[(i + 1) % 4]!;
    return {
      id: 'decor:' + token.id + ':' + i, type: 'solid', x1: x, y1: y, x2: end.x, y2: end.y,
      ...(blocks && { blocks }), ...(!movement && { passable: true }),
    };
  });
}

type Walls = SceneState['walls'];
const cache = new WeakMap<Walls, {
  tokens: SceneState['tokens']; drags: SceneState['decorDrags']; cell: number; decor: DecorToken[]; result: Walls;
}>();

/** Solo para colisiones y trazado de luz y visión. El editor, el historial y la base
 * siguen viendo los muros reales. Al mover un personaje se reutilizan los mismos segmentos. */
export function blockingWalls(state: SceneState): Walls {
  const { walls, tokens, decorDrags: drags, grid: { size: cell } } = state;
  const prior = cache.get(walls);
  if (prior && prior.cell === cell && prior.drags === drags && prior.tokens === tokens) return prior.result;
  const decor = Object.values(tokens).filter(isDecor).filter((t) =>
    !t.hidden && (t.resource.movement || t.resource.sight || t.resource.light));
  if (prior && prior.cell === cell && prior.drags === drags && prior.decor.length === decor.length
    && decor.every((t, i) => prior.decor[i] === t)) {
    prior.tokens = tokens;
    return prior.result;
  }
  const result = decor.length ? { ...walls } : walls;
  for (const token of decor) {
    for (const wall of sides(token, cell, drags[token.id] ?? token)) result[wall.id] = wall;
  }
  cache.set(walls, { tokens, drags, cell, decor, result });
  return result;
}
