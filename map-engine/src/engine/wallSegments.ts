import type { WallInput, WallSegment } from '../atlas/types/wallTypes';
import type { MapWall } from './sceneStore';

const segments = new WeakMap<MapWall, WallSegment>();

/** Una pared de la escena como la leen las funciones de Atlas; el mismo objeto mientras la pared no cambie. */
export function toSegment(wall: MapWall): WallSegment {
  let segment = segments.get(wall);
  if (!segment) {
    segment = {
      id: wall.id,
      kind: 'wall',
      type: wall.type,
      p1: { x: wall.x1, y: wall.y1 },
      p2: { x: wall.x2, y: wall.y2 },
      ...(wall.type === 'door' && { closed: !wall.open }),
      ...(wall.chainId !== undefined && { chainId: wall.chainId }),
    };
    segments.set(wall, segment);
  }
  return segment;
}

/** Una pared de Atlas como la guarda la escena: de sus tipos, lo que no es sólido es una puerta. */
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
    ...(piece.chainId !== undefined && { chainId: piece.chainId }),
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
