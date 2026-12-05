import { Container, Graphics } from 'pixi.js';
import type { SceneState, SceneStore } from './sceneStore';

const WALL_COLOR = 0xe8dcc0;
const DOOR_COLOR = 0xd9a441;
/** Grosor del trazo como parte de la celda. */
const STROKE_CELLS = 0.06;

/** Dibuja las paredes y puertas de la escena para el narrador; un jugador no las ve. */
export class WallLayer {
  readonly container = new Container({ label: 'walls' });
  private readonly lines = new Graphics();
  private readonly unsubscribe: () => void;
  private drawn: { walls: SceneState['walls']; cellSize: number } | null = null;

  constructor(private readonly store: SceneStore, private readonly hidden: () => boolean) {
    this.container.eventMode = 'none';
    this.container.addChild(this.lines);
    this.unsubscribe = store.subscribe(() => this.draw());
    this.draw();
  }

  /** Cambió quién mira. */
  refresh(): void {
    this.container.visible = !this.hidden();
  }

  destroy(): void {
    this.unsubscribe();
    this.container.destroy({ children: true });
  }

  private draw(): void {
    this.refresh();
    const { walls, grid } = this.store.getState();
    if (this.drawn?.walls === walls && this.drawn.cellSize === grid.size) return;
    this.drawn = { walls, cellSize: grid.size };
    const width = grid.size * STROKE_CELLS;
    this.lines.clear();
    for (const wall of Object.values(walls)) {
      const door = wall.type === 'door';
      this.lines
        .moveTo(wall.x1, wall.y1)
        .lineTo(wall.x2, wall.y2)
        .stroke({ width, color: door ? DOOR_COLOR : WALL_COLOR, alpha: door && wall.open ? 0.35 : 0.9, cap: 'round' });
      this.lines.circle(wall.x1, wall.y1, width).circle(wall.x2, wall.y2, width).fill({ color: door ? DOOR_COLOR : WALL_COLOR });
    }
  }
}
