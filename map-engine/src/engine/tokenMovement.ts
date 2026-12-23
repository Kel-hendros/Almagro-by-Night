import type { GridSystem } from '../atlas/grid/GridSystem';
import type { MapSize } from '../atlas/online/movement/movementWalls';
import { movePath, reaches, type MoveWalls, type Point } from '../atlas/online/movement/wallCollision';
import type { SceneState } from './sceneStore';
import { movementBarriers } from './decor';

interface PlayerLimits {
  walls: MoveWalls;
  map: MapSize | null;
}

/** El narrador coloca libremente. Las paredes del jugador valen incluso sin iluminación. */
export function movementLimits(canEdit: boolean, walls: SceneState['walls'], map: MapSize | null, body?: import('./heights').Body): PlayerLimits | null {
  return canEdit ? null : { walls: movementBarriers(walls, map, body), map };
}

function inside(point: Point, map: MapSize | null): boolean {
  return !map || (point.x >= 0 && point.y >= 0 && point.x <= map.width && point.y <= map.height);
}

/** Cada evento parte del último lugar alcanzado. Así se puede doblar una esquina sin saltar la pared. */
export function dragPosition(limits: PlayerLimits | null, from: Point, to: Point): Point {
  if (!limits) return to;
  const { walls, map } = limits;
  const target = map ? {
    x: Math.max(0, Math.min(to.x, map.width)),
    y: Math.max(0, Math.min(to.y, map.height)),
  } : to;
  const path = movePath(walls, from, target);
  // Deslizar por una diagonal puede sacar al token del mapa aunque el puntero esté adentro.
  for (let i = 1; i < path.length; i++) {
    if (!inside(path[i]!, map)) return path[i - 1]!;
  }
  return path.at(-1)!;
}

// Los puntos del puntero son propuestas de destino. Solo conservar un giro si
// el camino directo al nuevo destino atravesaría un obstáculo.
export function travelLeg(limits: PlayerLimits | null, path: Point[], point: Point, end: Point, scale: number) {
  function originIndex(to: Point): number {
    if (!limits) return 0;
    const first = path.findIndex(from => reaches(limits.walls, from, to));
    return first < 0 ? path.length - 1 : first;
  }
  // Conservar el recorrido real para el siguiente evento, sin sumar los
  // saltos entre centros de casillas que solo se previsualizan.
  path.length = originIndex(point) + 1;
  path.push(point);
  const last = originIndex(end);
  const origin = path[last]!;
  let before = 0;
  for (let i = 1; i <= last; i++) {
    const from = path[i - 1]!, to = path[i]!;
    before += Math.hypot(to.x - from.x, to.y - from.y) * scale;
  }
  return { origin, before, meters: before + Math.hypot(end.x - origin.x, end.y - origin.y) * scale };
}

/** La visión, la posición remota y el guardado usan el mismo tope. Si el centro
 * de la siguiente casilla queda afuera, terminar exactamente en el límite. */
export function explorationLeg(limits: PlayerLimits | null, path: Point[], point: Point,
  end: Point, scale: number, remaining: number) {
  const raw = travelLeg(limits, path, point, point, scale);
  const clamp = (to: Point, leg: typeof raw) => {
    if (leg.meters <= remaining) return to;
    const { origin, before } = leg;
    const factor = Math.max(0, remaining - before) / (leg.meters - before || 1);
    return { x: origin.x + (to.x - origin.x) * factor, y: origin.y + (to.y - origin.y) * factor };
  };
  const at = clamp(point, raw);
  path[path.length - 1] = at;
  const leg = at !== point ? raw : travelLeg(limits, path, point, end, scale);
  const drop = at !== point ? at : clamp(end, leg);
  return { ...leg, meters: Math.min(remaining, leg.meters), at, drop };
}

// Como dropPlace de Atlas, probar también centros vecinos si una pared corta la casilla.
const DIRECTIONS = 12;

export function dropPosition(limits: PlayerLimits | null, rest: Point, size: number, grid: Pick<GridSystem, 'snapTokenCenter' | 'gridSize'>): Point {
  const snapped = grid.snapTokenCenter(rest.x, rest.y, size);
  if (!limits) return snapped;
  const reachable = (place: Point) => inside(place, limits.map) && reaches(limits.walls, rest, place);
  if (reachable(snapped)) return snapped;

  let nearest = rest;
  let distance = Infinity;
  for (let i = 0; i < DIRECTIONS; i++) {
    const angle = i * 2 * Math.PI / DIRECTIONS;
    const place = grid.snapTokenCenter(rest.x + Math.cos(angle) * grid.gridSize, rest.y + Math.sin(angle) * grid.gridSize, size);
    const away = Math.hypot(place.x - rest.x, place.y - rest.y);
    if (away < distance && reachable(place)) {
      nearest = place;
      distance = away;
    }
  }
  return nearest;
}
