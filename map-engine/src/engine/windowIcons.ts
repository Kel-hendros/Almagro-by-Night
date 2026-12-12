import type { Graphics } from 'pixi.js';
import { levelObjects } from '../atlas/levels/levelObjects';
import { BADGE_SHARE, type DoorIconsState } from '../atlas/pixi/lighting/DoorIcons';
import { doorMiddle } from '../atlas/vision/doorSight';
import { wallList } from '../atlas/vision/wallList';

// Mismo disco que las puertas de Atlas. El marco de cuatro paños se distingue también sin color.
const WINDOW_COLOR = 0x5cead0;

export function drawWindowIcons(g: Graphics, state: DoorIconsState): void {
  g.clear();
  const r = (state.grid?.size ?? 70) * BADGE_SHARE;
  const stroke = { width: r * 0.14, color: WINDOW_COLOR };
  const half = r * 0.48;
  for (const wall of wallList(levelObjects(state).walls)) {
    if (wall.type !== 'solid' || wall.blocks !== 'movement' || wall.passable) continue;
    const { x, y } = doorMiddle(wall);
    g.circle(x, y, r).fill({ color: 0x1b1b1f, alpha: 0.9 }).stroke(stroke);
    g.rect(x - half, y - half, half * 2, half * 2)
      .moveTo(x, y - half).lineTo(x, y + half)
      .moveTo(x - half, y).lineTo(x + half, y)
      .stroke(stroke);
  }
}
