import { Graphics, type Application, type FederatedPointerEvent } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import type { MapLight, MapWall, SceneStore } from './sceneStore';

/** Lo que hace el puntero sobre el mapa. */
export type SceneTool = 'move' | 'wall' | 'door' | 'light' | 'erase';

/** Distancia en píxeles de pantalla dentro de la cual el puntero se pega a un extremo de pared o toma una luz o una puerta. */
const GRAB_PX = 12;
/** Una pared más corta que esto (píxeles de pantalla) es un clic, no un trazo. */
const MIN_WALL_PX = 6;
const PREVIEW_COLOR = 0xffffff;

/** La luz que pone un clic: una antorcha. */
const NEW_LIGHT: Omit<MapLight, 'id' | 'x' | 'y'> = { bright: 3, dim: 6, color: '#ff9a3c', intensity: 1, animation: 'torch' };

export interface SceneToolsDeps {
  app: Application;
  viewport: Viewport;
  store: SceneStore;
  /** Dónde se dibuja el trazo de la pared mientras se arrastra. */
  preview: Graphics;
  /** El cruce de grilla más cercano a un punto del mundo. */
  snapToGrid(x: number, y: number): { x: number; y: number };
  /** Si quien mira puede editar la escena. */
  canEdit(): boolean;
  /** Los tokens se pueden tomar con el puntero (solo con la herramienta de mover). */
  setTokensInteractive(on: boolean): void;
}

interface Point { x: number; y: number }

function distanceToSegment(point: Point, wall: MapWall): number {
  const dx = wall.x2 - wall.x1;
  const dy = wall.y2 - wall.y1;
  const lengthSquared = dx * dx + dy * dy;
  const along = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - wall.x1) * dx + (point.y - wall.y1) * dy) / lengthSquared));
  return Math.hypot(point.x - (wall.x1 + dx * along), point.y - (wall.y1 + dy * along));
}

/**
 * Las herramientas del narrador sobre el mapa: trazar paredes y puertas, poner y mover luces,
 * borrar, y abrir o cerrar una puerta con un clic. Todo lo que hacen queda en el estado de la escena.
 *
 * Con una herramienta de edición el botón izquierdo dibuja y el mapa se desplaza con el derecho o
 * el del medio. Un punto de pared se pega al extremo de otra pared si está cerca; si no, al cruce
 * de grilla más cercano; con Alt queda donde está el puntero.
 */
export class SceneTools {
  private current: SceneTool = 'move';
  private wallStart: Point | null = null;
  private movingLight: string | null = null;

  constructor(private readonly deps: SceneToolsDeps) {
    const { stage } = deps.app;
    stage.eventMode = 'static';
    stage.hitArea = deps.app.screen;
    stage.on('pointerdown', this.onDown);
    stage.on('pointermove', this.onMove);
    stage.on('pointerup', this.onUp);
    stage.on('pointerupoutside', this.onUp);
    stage.on('pointertap', this.onTap);
  }

  get tool(): SceneTool {
    return this.current;
  }

  setTool(tool: SceneTool): void {
    if (tool !== 'move' && !this.deps.canEdit()) tool = 'move';
    this.cancel();
    this.current = tool;
    const editing = tool !== 'move';
    // Mientras se edita, el botón izquierdo es de la herramienta.
    this.deps.viewport.drag({ mouseButtons: editing ? 'middle-right' : 'all' });
    this.deps.setTokensInteractive(!editing);
    this.deps.app.canvas.style.cursor = editing ? 'crosshair' : '';
  }

  /** Deja a medio hacer lo que se estaba trazando o moviendo. */
  cancel(): void {
    this.wallStart = null;
    this.movingLight = null;
    this.deps.preview.clear();
  }

  destroy(): void {
    const { stage } = this.deps.app;
    stage.off('pointerdown', this.onDown);
    stage.off('pointermove', this.onMove);
    stage.off('pointerup', this.onUp);
    stage.off('pointerupoutside', this.onUp);
    stage.off('pointertap', this.onTap);
  }

  private world(event: FederatedPointerEvent): Point {
    const point = this.deps.viewport.toWorld(event.global);
    return { x: point.x, y: point.y };
  }

  /** Cuántas unidades de mundo son `pixels` de pantalla con el zoom de ahora. */
  private reach(pixels: number): number {
    return pixels / this.deps.viewport.scale.x;
  }

  private wallPoint(event: FederatedPointerEvent): Point {
    const point = this.world(event);
    if (event.altKey) return point;
    const grab = this.reach(GRAB_PX);
    let nearest: Point | null = null;
    let nearestDistance = grab;
    for (const wall of Object.values(this.deps.store.getState().walls)) {
      for (const end of [{ x: wall.x1, y: wall.y1 }, { x: wall.x2, y: wall.y2 }]) {
        const distance = Math.hypot(end.x - point.x, end.y - point.y);
        if (distance <= nearestDistance) {
          nearest = end;
          nearestDistance = distance;
        }
      }
    }
    return nearest ?? this.deps.snapToGrid(point.x, point.y);
  }

  private lightAt(point: Point): MapLight | null {
    const grab = this.reach(GRAB_PX);
    return Object.values(this.deps.store.getState().lights).find((light) => Math.hypot(light.x - point.x, light.y - point.y) <= grab) ?? null;
  }

  private wallAt(point: Point, only?: MapWall['type']): MapWall | null {
    const grab = this.reach(GRAB_PX);
    let nearest: MapWall | null = null;
    let nearestDistance = grab;
    for (const wall of Object.values(this.deps.store.getState().walls)) {
      if (only && wall.type !== only) continue;
      const distance = distanceToSegment(point, wall);
      if (distance <= nearestDistance) {
        nearest = wall;
        nearestDistance = distance;
      }
    }
    return nearest;
  }

  private readonly onDown = (event: FederatedPointerEvent): void => {
    if (event.button !== 0 || this.current === 'move') return;
    if (this.current === 'wall' || this.current === 'door') {
      this.wallStart = this.wallPoint(event);
      return;
    }
    if (this.current === 'light') {
      const point = this.world(event);
      const light = this.lightAt(point) ?? { id: crypto.randomUUID(), ...NEW_LIGHT, x: point.x, y: point.y };
      this.deps.store.getState().putLight(light);
      this.movingLight = light.id;
      return;
    }
    const point = this.world(event);
    const state = this.deps.store.getState();
    const light = this.lightAt(point);
    if (light) {
      state.removeLight(light.id);
      return;
    }
    const wall = this.wallAt(point);
    if (wall) state.removeWall(wall.id);
  };

  private readonly onMove = (event: FederatedPointerEvent): void => {
    if (this.wallStart) {
      const end = this.wallPoint(event);
      this.deps.preview
        .clear()
        .moveTo(this.wallStart.x, this.wallStart.y)
        .lineTo(end.x, end.y)
        .stroke({ width: this.reach(2), color: PREVIEW_COLOR, alpha: 0.9 });
      return;
    }
    if (this.movingLight) {
      const state = this.deps.store.getState();
      const light = state.lights[this.movingLight];
      const point = this.world(event);
      if (light) state.putLight({ ...light, x: point.x, y: point.y });
    }
  };

  private readonly onUp = (event: FederatedPointerEvent): void => {
    this.movingLight = null;
    const start = this.wallStart;
    if (!start) return;
    this.wallStart = null;
    this.deps.preview.clear();
    const end = this.wallPoint(event);
    if (Math.hypot(end.x - start.x, end.y - start.y) < this.reach(MIN_WALL_PX)) return;
    this.deps.store.getState().putWall({
      id: crypto.randomUUID(),
      x1: start.x,
      y1: start.y,
      x2: end.x,
      y2: end.y,
      type: this.current === 'door' ? 'door' : 'solid',
    });
  };

  /** Con la herramienta de mover, un clic del narrador sobre una puerta la abre o la cierra. */
  private readonly onTap = (event: FederatedPointerEvent): void => {
    if (this.current !== 'move' || event.button !== 0 || !this.deps.canEdit()) return;
    const door = this.wallAt(this.world(event), 'door');
    if (door) this.deps.store.getState().putWall({ ...door, open: !door.open });
  };
}
