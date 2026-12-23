import type { SceneState } from './sceneStore';
import type { Graphics } from 'pixi.js';
import { levelObjects } from '../atlas/levels/levelObjects';
import { BADGE_SHARE, type DoorIconsState } from '../atlas/pixi/lighting/DoorIcons';
import { doorMiddle } from '../atlas/vision/doorSight';
import { wallList } from '../atlas/vision/wallList';

// Mismo disco que las puertas de Atlas. El marco de cuatro paños se distingue también sin color.
const WINDOW_COLOR = 0x5cead0;
// Una ventana no se opera: su marca queda tenue para no competir con puertas y tokens.
const WINDOW_ALPHA = 0.4;

function isWindow(wall: { type: string; blocks?: string | undefined; passable?: boolean | undefined }): boolean {
  return wall.type === 'solid' && wall.blocks === 'movement' && !wall.passable;
}

// Solo aberturas de reglas. No se infieren ventanas a partir de los GLB
// ni de los contornos temporales de los muebles. La cerradura es privada.
export function playerOpenings(walls: SceneState['walls'], seen?: ReadonlySet<string>,
  shows?: (p: { x: number; y: number }) => boolean) {
  const result = [];
  for (const wall of Object.values(walls)) {
    if (wall.secret) continue;
    const door = wall.type === 'door';
    if (door && seen && !seen.has(wall.id)) continue;
    if (!door && !isWindow(wall)) continue;
    const x = (wall.x1 + wall.x2) / 2, y = (wall.y1 + wall.y2) / 2;
    if (!door && shows && !shows({ x, y })) continue;
    const height = (wall.elevation ?? 0) + Math.min(1.3, (wall.wallHeight ?? 2.5) / 2);
    result.push({ id: wall.id, x, y, height, kind: door ? (wall.open ? 'open' : 'closed') : 'window',
      color: door ? 0x44aaff : WINDOW_COLOR });
  }
  return result;
}

export function drawWindowIcons(g: Graphics, state: DoorIconsState): void {
  g.clear();
  g.alpha = WINDOW_ALPHA;
  const r = (state.grid?.size ?? 70) * BADGE_SHARE;
  const stroke = { width: r * 0.14, color: WINDOW_COLOR };
  const half = r * 0.48;
  for (const wall of wallList(levelObjects(state).walls)) {
    if (!isWindow(wall)) continue;
    const { x, y } = doorMiddle(wall);
    g.circle(x, y, r).fill({ color: 0x1b1b1f, alpha: 0.9 }).stroke(stroke);
    g.rect(x - half, y - half, half * 2, half * 2)
      .moveTo(x, y - half).lineTo(x, y + half)
      .moveTo(x - half, y).lineTo(x + half, y)
      .stroke(stroke);
  }
}
