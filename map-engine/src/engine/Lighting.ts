import { Matrix, type Application, type Texture } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import type { UnlitGrid } from '../atlas/grid/gridLightingMark';
import { MIN_SOFTNESS, TINT_TO_WHITE, worldTexel } from '../atlas/lighting/lightingConstants';
import { sealedWalls } from '../atlas/lighting/sealWalls';
import { srgbToLinear } from '../atlas/lighting/srgb';
import { LightingEngine } from '../atlas/pixi/lighting/engine/LightingEngine';
import type { EngineLight } from '../atlas/pixi/lighting/engine/types';
import { requestRender } from '../atlas/pixi/RenderScheduler';
import { frameTime } from '../atlas/pixi/utils/animationFrames';
import { cameraBox, grownBox } from '../atlas/pixi/utils/shownView';
import type { WallSegment } from '../atlas/types/wallTypes';
import { computeSight, SightCache, type SightSource } from '../atlas/vision/sight';
import type { MapLight, MapToken, MapWall, SceneState, SceneStore } from './sceneStore';

/** El parpadeo de las luces se mira en lo que se ve más la mitad de su tamaño hacia cada lado, como en Atlas. */
const FLICKER_MARGIN = { share: 0.5 };
/** Radio de la llama de una luz, en celdas: de ahí sale lo blando del borde de sus sombras. */
const FLAME_CELLS = 0.2;

export interface LightingDeps {
  app: Application;
  viewport: Viewport;
  store: SceneStore;
  /** El tamaño del mapa en unidades de mundo, o null si todavía no hay. */
  bounds(): { width: number; height: number } | null;
  /** Los colores del mapa, de donde rebota la luz; null sin imagen. */
  albedo(): Texture | null;
  grid(): UnlitGrid | null;
  /** Lo que ve este token cuenta para quien mira: todos para el narrador, los propios para un jugador. */
  seesFor(token: MapToken): boolean;
  /** Quien mira ve el mapa como jugador: lo que sus tokens no ven queda oculto. */
  playerView(): boolean;
}

function toSegment(wall: MapWall): WallSegment {
  return {
    id: wall.id,
    kind: 'wall',
    type: wall.type,
    p1: { x: wall.x1, y: wall.y1 },
    p2: { x: wall.x2, y: wall.y2 },
    ...(wall.type === 'door' && { closed: !wall.open }),
  };
}

/** `#rrggbb` mezclado hacia el blanco y pasado a lineal, como hace Atlas con cada luz (`vision/lightSources.ts`). */
function tintedLinear(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  const linear = (channel: number): number => srgbToLinear(1 + (Math.fround(channel / 255) - 1) * TINT_TO_WHITE);
  return [linear((value >> 16) & 0xff), linear((value >> 8) & 0xff), linear(value & 0xff)];
}

/** Una luz de la escena como la pide el motor, en unidades de mundo. Adaptado de `engineLight` de Atlas. */
function toEngineLight(light: MapLight, cellSize: number): EngineLight {
  const bright = Math.max(0, light.bright) * cellSize;
  const dim = Math.max(bright, Math.max(0, light.dim) * cellSize);
  return {
    key: `light:${light.id}`,
    x: light.x,
    y: light.y,
    bright,
    dim,
    flame: Math.max(FLAME_CELLS * cellSize, dim * MIN_SOFTNESS),
    color: tintedLinear(light.color),
    intensity: light.intensity,
    animation: light.animation,
  };
}

/**
 * Luces, sombras y visión de una escena, con el motor de iluminación de Atlas.
 *
 * Acá solo se arma lo que el motor pide (paredes, luces y qué ve cada token) a partir del estado
 * de la escena, y se le avisa de la cámara en cada cuadro. El motor dibuja su capa encima del
 * mapa y los tokens: ilumina lo que hay debajo y, para un jugador, tapa lo que sus tokens no ven.
 */
export class Lighting {
  private readonly engine: LightingEngine;
  private readonly sightCache = new SightCache();
  private readonly unsubscribe: () => void;
  /** Tokens que se están arrastrando: ven desde donde van, no desde donde están guardados. */
  private readonly held = new Map<string, { x: number; y: number }>();
  private walls: { from: SceneState['walls']; drawn: WallSegment[] } | null = null;
  private lights: { from: SceneState['lights']; cellSize: number; list: EngineLight[] } | null = null;
  private dirty = true;

  constructor(private readonly deps: LightingDeps) {
    this.engine = new LightingEngine(deps.app.renderer);
    const { layer } = this.engine;
    layer.onRender = (): void => this.onLayerRender();
    deps.viewport.addChild(layer);
    this.unsubscribe = deps.store.subscribe(() => { this.dirty = true; });
    deps.app.ticker.add(this.tick);
  }

  /** El motor no puede iluminar en este equipo: el mapa se ve sin luces. */
  get failed(): boolean {
    return this.engine.failed;
  }

  /** Algo que no está en el estado cambió (el fondo, quién mira): la escena se arma de nuevo. */
  refresh(): void {
    this.dirty = true;
  }

  /** El token `id` se arrastra por `point`; null cuando se soltó. */
  hold(id: string, point: { x: number; y: number } | null): void {
    if (point) this.held.set(id, point);
    else if (!this.held.delete(id)) return;
    this.dirty = true;
  }

  destroy(): void {
    this.unsubscribe();
    this.deps.app.ticker.remove(this.tick);
    this.engine.destroy();
  }

  private readonly tick = (): void => {
    if (this.dirty) {
      this.dirty = false;
      this.update();
      requestRender(this.deps.app);
    }
    if (!this.engine.layer.visible || !this.engine.busy()) return;
    const camera = cameraBox(this.deps.viewport);
    const view = camera ? grownBox(camera, FLICKER_MARGIN) : undefined;
    if (this.engine.animate(frameTime(this.deps.app.ticker), view)) requestRender(this.deps.app);
  };

  private update(): void {
    const state = this.deps.store.getState();
    const bounds = this.deps.bounds();
    if (!state.lighting.enabled || !bounds || this.engine.failed) {
      this.engine.setEnabled(false);
      return;
    }
    this.engine.setEnabled(true);
    const playerView = this.deps.playerView();
    this.engine.setMode(playerView ? 'player' : 'gm');

    const cellSize = state.grid.size;
    if (this.walls?.from !== state.walls) this.walls = { from: state.walls, drawn: Object.values(state.walls).map(toSegment) };
    if (this.lights?.from !== state.lights || this.lights.cellSize !== cellSize) {
      this.lights = { from: state.lights, cellSize, list: Object.values(state.lights).map((light) => toEngineLight(light, cellSize)) };
    }
    // Las paredes se sellan en sus uniones para que la luz no se cuele; mismo arreglo mientras no cambien.
    const walls = sealedWalls(this.walls.drawn, worldTexel(bounds));

    const unlimited = Math.hypot(bounds.width, bounds.height);
    // Mientras no se diga otra cosa, ven los tokens que representan una ficha.
    const visionTokens = Object.values(state.tokens).filter((token) => token.vision ?? !!token.characterSheetId);
    const sources: SightSource[] = visionTokens
      .filter((token) => this.deps.seesFor(token))
      .map((token) => ({ tokenId: token.id, origin: this.held.get(token.id) ?? { x: token.x, y: token.y }, range: unlimited, senses: [] }));
    this.sightCache.useWalls(walls);
    this.sightCache.retain(new Set(sources.map((source) => source.tokenId)));
    // Un jugador sin token que vea no ve nada mientras la escena tenga alguno; sin ninguno, se ve todo.
    const sight = computeSight(sources, walls, this.sightCache, playerView ? visionTokens.length > 0 : sources.length > 0);

    this.engine.update({
      bounds,
      albedo: this.deps.albedo(),
      walls,
      lights: this.lights.list,
      sight,
      sightRadius: cellSize * 0.5,
      cellSize,
      ambient: state.lighting.ambient,
      // Todavía no se guarda lo ya explorado: lo que no se ve ahora, no se muestra.
      exploredMemory: false,
    });
  }

  /** El motor necesita la cámara del cuadro que se está por dibujar. */
  private onLayerRender(): void {
    const { viewport } = this.deps;
    const worldToScreen = new Matrix(viewport.scale.x, 0, 0, viewport.scale.y, viewport.x, viewport.y);
    this.engine.setView(worldToScreen.invert(), viewport.scale.x);
    this.engine.setGrid(this.deps.grid());
  }
}
