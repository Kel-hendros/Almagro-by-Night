import type { WallSegment } from '../atlas/types/wallTypes';
import type { MapWall } from './sceneStore';

/** Una pared de la escena como la leen las funciones de Atlas. */
export function toSegment(wall: MapWall): WallSegment {
  return {
    id: wall.id,
    kind: 'wall',
    type: wall.type,
    p1: { x: wall.x1, y: wall.y1 },
    p2: { x: wall.x2, y: wall.y2 },
    ...(wall.type === 'door' && { closed: !wall.open }),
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
