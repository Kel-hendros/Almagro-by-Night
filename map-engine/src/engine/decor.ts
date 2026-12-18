import { DEFAULT_BODY, section, type Body } from './heights';
import { sealedWalls } from '../atlas/lighting/sealWalls';
import { segOf } from '../atlas/lighting/segments';
import { movementWalls, type MapSize } from '../atlas/online/movement/movementWalls';
import type { MoveWalls } from '../atlas/online/movement/wallCollision';
import type { WallSegment } from '../atlas/types/wallTypes';
import { toSegment, wallSegments } from './wallSegments';
import { pointInPolygon } from '../atlas/vision/visibility';
import type { MapToken, MapWall, SceneState, SceneStore } from './sceneStore';

export interface Decor {
  kind: 'decor';
  assetId: string;
  /** Ancho en casillas y proporción original de la imagen. */
  width: number;
  aspect: number;
  /** Contornos en coordenadas de imagen entre 0 y 1. Ausentes en las copias antiguas. */
  contours?: Point[][];
  /** Altura de composición del decorado en el archivo, en metros. */
  layer?: number;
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

const rectangle = [[{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]];

function contoursOf(token: DecorToken): Point[][] {
  const rings = token.resource.contours;
  if (!Array.isArray(rings) || !rings.length || rings.length > 4) return rectangle;
  return rings.every((ring) => Array.isArray(ring) && ring.length >= 3 && ring.length <= 24 &&
    ring.every((p) => Number.isFinite(p?.x) && p.x >= 0 && p.x <= 1 && Number.isFinite(p.y) && p.y >= 0 && p.y <= 1))
    ? rings : rectangle;
}

// El clic derecho y el arrastre usan la misma zona, incluidos los huecos.
export function decorHitArea(token: DecorToken, cell: number) {
  const { width, height } = decorBox(token, cell);
  const rings = contoursOf(token);
  return {
    contains(x: number, y: number) {
      const point = { x: x / width + 0.5, y: y / height + 0.5 };
      if (point.x < 0 || point.y < 0 || point.x > 1 || point.y > 1) return false;
      let inside = false;
      for (const ring of rings) if (pointInPolygon(point, ring)) inside = !inside;
      return inside;
    },
  };
}

export function containsPoint(token: DecorToken, cell: number, x: number, y: number, center: Point = token): boolean {
  const { angle } = decorBox(token, cell);
  const dx = x - center.x, dy = y - center.y;
  const c = Math.cos(angle), s = Math.sin(angle);
  return decorHitArea(token, cell).contains(dx * c + dy * s, dy * c - dx * s);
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
  const { movement, sight, light } = token.resource;
  const blocks = sight ? (light ? undefined : 'sight') : (light ? 'light' : 'movement');
  const walls: MapWall[] = [];
  for (const ring of contoursOf(token)) {
    const points = ring.map((point) => {
      const x = (point.x - 0.5) * width, y = (point.y - 0.5) * height;
      return { x: center.x + x * c - y * s, y: center.y + x * s + y * c };
    });
    for (const [i, { x, y }] of points.entries()) {
      const end = points[(i + 1) % points.length]!;
      walls.push({
        id: 'decor:' + token.id + ':' + walls.length, type: 'solid', x1: x, y1: y, x2: end.x, y2: end.y,
        ...(blocks && { blocks }), ...(!movement && { passable: true }),
      });
    }
  }
  return walls;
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
  const outlines: WallSegment[] = [];
  for (const token of decor) {
    for (const wall of sides(token, cell, drags[token.id] ?? token)) {
      result[wall.id] = wall;
      outlines.push(toSegment(wall));
    }
  }
  if (outlines.length) layers.set(result, { base: wallSegments(walls), outlines });
  cache.set(walls, { tokens, drags, cell, decor, result });
  return result;
}

// Atlas sella las juntas de muros dibujados a mano. Las siluetas ya están cerradas.
// Sellarlas también uniría detalles cercanos y taparía sus huecos.
const layers = new WeakMap<Walls, {
  base: WallSegment[];
  outlines: WallSegment[];
  light?: { texel: number; walls: readonly WallSegment[] };
  movement?: { base: MoveWalls; walls: MoveWalls };
}>();

export function lightingBarriers(walls: Walls, texel: number): readonly WallSegment[] {
  const layer = layers.get(walls);
  if (!layer) return sealedWalls(wallSegments(walls), texel);
  if (layer.light?.texel !== texel) {
    layer.light = { texel, walls: [...sealedWalls(layer.base, texel), ...layer.outlines] };
  }
  return layer.light.walls;
}

export function movementBarriers(walls: Walls, map: MapSize | null, body?: Body): MoveWalls {
  const layer = layers.get(walls);
  const linesAtBody = section(layer?.base ?? wallSegments(walls), body?.elevation ?? 0, body?.bodyHeight ?? DEFAULT_BODY);
  const base = movementWalls(linesAtBody, map);
  if (!layer) return base;
  if (layer.movement?.base === base) return layer.movement.walls;
  const extra = layer.outlines.filter((s) => !s.passable);
  if (!extra.length) return base;
  const lines = new Float64Array(base.lines.length + extra.length * 4);
  lines.set(base.lines);
  extra.forEach((s, i) => lines.set(segOf(s), base.lines.length + i * 4));
  const combined = { lines, gap: base.gap };
  layer.movement = { base, walls: combined };
  return combined;
}
