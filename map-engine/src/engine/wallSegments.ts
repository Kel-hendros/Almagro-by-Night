import type { WallInput, WallSegment } from '../atlas/types/wallTypes';
import type { MapWall } from './sceneStore';

const segments = new WeakMap<MapWall, WallSegment>();
const lists = new WeakMap<Record<string, MapWall>, WallSegment[]>();

/** Visión y movimiento comparten la lista y el sellado de uniones hasta que cambian las paredes. */
export function wallSegments(walls: Record<string, MapWall>): WallSegment[] {
  let list = lists.get(walls);
  if (!list) {
    list = Object.values(walls).map(toSegment);
    lists.set(walls, list);
  }
  return list;
}

/** Una pared de la escena como la leen las funciones de Atlas; el mismo objeto mientras la pared no cambie. */
export function toSegment(wall: MapWall): WallSegment {
  let segment = segments.get(wall);
  if (!segment) {
    segment = {
      id: wall.id,
      kind: 'wall',
      type: wall.type === 'door' && wall.secret ? 'secret-door' : wall.type,
      p1: { x: wall.x1, y: wall.y1 },
      p2: { x: wall.x2, y: wall.y2 },
      ...(wall.type === 'door' && { closed: !wall.open }),
      ...(wall.type === 'door' && wall.locked && { locked: true }),
      ...(wall.direction !== undefined && { direction: wall.direction }),
      ...(wall.blocks !== undefined && { blocks: wall.blocks }),
      ...(wall.type === 'solid' && wall.passable && { passable: true }),
      ...(wall.wallHeight !== undefined && { wallHeight: wall.wallHeight }),
      ...(wall.elevation !== undefined && { elevation: wall.elevation }),
      ...(wall.limited && { limited: true }),
      ...(wall.chainId !== undefined && { chainId: wall.chainId }),
      ...(wall.floor !== undefined && { floor: wall.floor }),
    };
    segments.set(wall, segment);
  }
  return segment;
}

/** Una pared de Atlas como la guarda la escena: una puerta secreta es una puerta, marcada como secreta. */
export function fromSegment(id: string, piece: WallInput): MapWall {
  const door = piece.type !== 'solid';
  return {
    id,
    x1: piece.p1.x,
    y1: piece.p1.y,
    x2: piece.p2.x,
    y2: piece.p2.y,
    type: door ? 'door' : 'solid',
    ...(door && piece.closed === false && { open: true }),
    ...(door && piece.locked && { locked: true }),
    ...(piece.type === 'secret-door' && { secret: true }),
    ...(piece.direction !== undefined && { direction: piece.direction }),
    ...(piece.blocks !== undefined && { blocks: piece.blocks }),
    ...(!door && piece.passable && { passable: true }),
    ...(piece.wallHeight !== undefined && { wallHeight: piece.wallHeight }),
    ...(piece.elevation !== undefined && { elevation: piece.elevation }),
    ...(piece.limited && { limited: true }),
    ...(piece.chainId !== undefined && { chainId: piece.chainId }),
    ...(piece.floor !== undefined && { floor: piece.floor }),
  };
}

const records = new WeakMap<Record<string, MapWall>, Record<string, WallSegment>>();

/** Las paredes de la escena como las leen las funciones de Atlas; el mismo objeto mientras no cambien. */
export function segmentsOf(walls: Record<string, MapWall>): Record<string, WallSegment> {
  let record = records.get(walls);
  if (!record) {
    record = Object.fromEntries(Object.values(walls).map((wall) => [wall.id, toSegment(wall)]));
    records.set(walls, record);
  }
  return record;
}
