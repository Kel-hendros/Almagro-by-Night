import { Container, Graphics } from 'pixi.js';
import type { SceneState, SceneStore } from './sceneStore';

const WALL_COLOR = 0xe8dcc0;
const DOOR_COLOR = 0xd9a441;
/** Grosor del trazo como parte de la celda. */
const STROKE_CELLS = 0.06;

const LIGHT_MARK_CELLS = 0.14;
/** El color de lo seleccionado. */
const SELECTED_COLOR = 0x6cb6ff;
/** Radio de la manija de un extremo seleccionado, como parte de la celda. */
const HANDLE_CELLS = 0.12;

/** Dibuja las paredes, las puertas y dónde está cada luz, para el narrador; un jugador no las ve. */
export class WallLayer {
  readonly container = new Container({ label: 'walls' });
  private readonly lines = new Graphics();
  /** El trazo de la pared que se está dibujando (`SceneTools`). */
  readonly preview = new Graphics();
  private readonly unsubscribe: () => void;
  private drawn: { walls: SceneState['walls']; lights: SceneState['lights']; cellSize: number } | null = null;
  private selectedWalls: ReadonlySet<string> = new Set();
  private selectedLights: ReadonlySet<string> = new Set();

  constructor(private readonly store: SceneStore, private readonly hidden: () => boolean) {
    this.container.eventMode = 'none';
    this.container.addChild(this.lines, this.preview);
    this.unsubscribe = store.subscribe(() => this.draw());
    this.draw();
  }

  /** Lo seleccionado se dibuja resaltado, y las paredes con una manija en cada extremo. */
  setSelection(walls: ReadonlySet<string>, lights: ReadonlySet<string>): void {
    this.selectedWalls = walls;
    this.selectedLights = lights;
    this.drawn = null;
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
    const { walls, lights, grid } = this.store.getState();
    if (this.drawn?.walls === walls && this.drawn.lights === lights && this.drawn.cellSize === grid.size) return;
    this.drawn = { walls, lights, cellSize: grid.size };
    const width = grid.size * STROKE_CELLS;
    this.lines.clear();
    for (const wall of Object.values(walls)) {
      const door = wall.type === 'door';
      const selected = this.selectedWalls.has(wall.id);
      const color = selected ? SELECTED_COLOR : door ? DOOR_COLOR : WALL_COLOR;
      this.lines
        .moveTo(wall.x1, wall.y1)
        .lineTo(wall.x2, wall.y2)
        .stroke({ width: selected ? width * 1.5 : width, color, alpha: door && wall.open ? 0.35 : 0.9, cap: 'round' });
      const end = selected ? grid.size * HANDLE_CELLS : width;
      this.lines.circle(wall.x1, wall.y1, end).circle(wall.x2, wall.y2, end).fill({ color });
      if (selected) this.lines.circle(wall.x1, wall.y1, end).circle(wall.x2, wall.y2, end).stroke({ width: width * 0.5, color: 0xffffff, alpha: 0.9 });
    }
    const mark = grid.size * LIGHT_MARK_CELLS;
    for (const light of Object.values(lights)) {
      this.lines
        .circle(light.x, light.y, mark)
        .fill({ color: Number.parseInt(light.color.slice(1), 16) })
        .stroke({ width: mark * (this.selectedLights.has(light.id) ? 0.6 : 0.3), color: this.selectedLights.has(light.id) ? SELECTED_COLOR : 0xffffff, alpha: 0.9 });
    }
  }
}
