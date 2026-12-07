import type { Viewport } from 'pixi-viewport';
import type { GridSystem } from '../atlas/grid/GridSystem';
import { resolveMeasurementSettings, type MeasurementSettings } from '../atlas/grid/measurementFormat';
import type { AreaMap } from '../atlas/measure/areaOnMap';
import { isAura, measureList } from '../atlas/measure/keptMeasures';
import type { AreaToken } from '../atlas/measure/measureTokens';
import { DEFAULT_MEASURE_TOOL, type KeptMeasure, type MeasureShapeKind, type MeasureToolOptions } from '../atlas/measure/measureTypes';
import type { MeasureLook } from '../atlas/pixi/measure/DrawnMeasure';
import { LiveMeasuring, type LiveMeasuringState } from '../atlas/pixi/measure/LiveMeasuring';
import { MeasuredScene } from '../atlas/pixi/measure/MeasuredScene';
import { MeasureInput } from '../atlas/pixi/measure/MeasureInput';
import { MeasureLayer } from '../atlas/pixi/measure/MeasureLayer';
import { MeasurePartsVisibility } from '../atlas/pixi/measurePartsVisibility';
import { cssColorToHexNumber } from '../atlas/pixi/utils/colorUtils';
import type { GridState } from '../atlas/types/gridTypes';
import { atlasGrid } from './atlasStore';
import type { SceneState, SceneStore } from './sceneStore';
import { segmentsOf } from './wallSegments';

/** El color de una medición cuando el tema no dice otro. */
const FALLBACK_ACCENT = '#00ffff';

/** Si la tecla se está escribiendo en un campo de texto: es de ese campo. */
function isTextEntryTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement);
}

/** Con qué mide la regla: en línea (con esquinas) o un área (círculo, cono, cuadrado, línea ancha). */
export type MeasureMode = MeasureShapeKind;

export interface MeasuringDeps {
  viewport: Viewport;
  store: SceneStore;
  grid: GridSystem;
  /** El tamaño del mapa: las áreas se cortan en las mismas paredes selladas que la luz. */
  bounds(): { width: number; height: number } | null;
  /** Quien mira lo hace como jugador: no ve las marcas que son solo del narrador. */
  playerView(): boolean;
  requestRender(): void;
}

/** Lo que las piezas de Atlas leen de una escena, armado desde la nuestra. */
type AtlasScene = Parameters<MeasuredScene['follow']>[0];

const tokenRecords = new WeakMap<SceneState['tokens'], Record<string, AreaToken>>();

/** Los tokens de la escena como los leen las áreas de Atlas; el mismo objeto mientras no cambien. */
function areaTokens(tokens: SceneState['tokens']): Record<string, AreaToken> {
  let record = tokenRecords.get(tokens);
  if (!record) {
    record = Object.fromEntries(Object.values(tokens).map((token) => [token.id, { id: token.id, x: token.x, y: token.y, size: token.size } as AreaToken]));
    tokenRecords.set(tokens, record);
  }
  return record;
}

/**
 * La regla y las formas de medir, con las piezas de la herramienta de medición de Atlas: su
 * entrada (`MeasureInput`), la medición en curso (`LiveMeasuring`) y su dibujo (`MeasureLayer`).
 * Hace lo que `pixi/measure/MeasureRenderer.ts` de Atlas, que no se puede traer porque lee su propio estado.
 *
 * - Regla: arrastrar mide de un punto a otro; con clics, punto a punto (Espacio suma una esquina,
 *   Enter termina, Retroceso quita la última, Escape la deja).
 * - Círculo, cono, cuadrado y línea: arrastrar desde el origen. Las áreas se cortan en las paredes.
 * - Los puntos caen en la cuadrícula; con Alt, donde está el puntero.
 * - Una medición suelta se queda un momento y se desvanece.
 *
 * De las mediciones que quedan en el mapa se dibujan las que la escena tiene: hoy, las auras de los
 * tokens, cada una alrededor del suyo. Todavía sin conservar las que se miden con la regla, sin
 * mostrar las que están en curso a las otras pantallas y sin el modo Alcances.
 */
export class Measuring {
  private readonly layer: MeasureLayer;
  private readonly parts: MeasurePartsVisibility;
  private readonly live: LiveMeasuring;
  private readonly input: MeasureInput;
  private readonly scene: MeasuredScene;
  private tool: MeasureToolOptions = DEFAULT_MEASURE_TOOL;
  private accent = cssColorToHexNumber(FALLBACK_ACCENT);
  private drawnZoom = 1;
  /** La escena como la leen las piezas de Atlas, y de qué se armó. */
  private atlas: { from: SceneState; held: number; scene: AtlasScene & { grid: GridState } } | null = null;
  /** Los tokens que se arrastran, por donde van: su aura va con ellos. */
  private readonly held = new Map<string, { x: number; y: number }>();
  private heldVersion = 0;
  /** Los tokens que quien mira no ve: sus auras tampoco se muestran. */
  private hiddenTokens: ReadonlySet<string> = new Set();
  /** Las mediciones que se muestran, y de qué salieron. */
  private kept: { from: SceneState['measures']; hidden: ReadonlySet<string>; list: readonly KeptMeasure[] } | null = null;
  private readonly unsubscribe: () => void;

  constructor(private readonly deps: MeasuringDeps) {
    const { viewport } = deps;
    const atlasStore = { getState: () => this.liveState() };
    this.scene = new MeasuredScene({ getState: () => this.atlasScene() });
    this.scene.bounds = deps.bounds;
    this.layer = new MeasureLayer(viewport, () => this.look(), {
      kept: (parts, audience) => this.parts.keep(parts, audience),
      forgotten: (parts) => this.parts.forget(parts),
      marked: (parts) => this.parts.marked(parts),
    });
    this.parts = new MeasurePartsVisibility(this.layer.liveParts, () => null, []);
    this.live = new LiveMeasuring({
      store: atlasStore,
      grid: deps.grid,
      layer: this.layer,
      parts: this.parts,
      measuring: () => this.input.measuring,
      changed: (live) => {
        if (live) this.drawnZoom = viewport.scale.x;
        deps.requestRender();
      },
      // Todavía no se conservan mediciones.
      full: () => undefined,
    });
    this.input = new MeasureInput(viewport, this.live, {
      typed: (event) => isTextEntryTarget(event.target),
      areMaps: () => true,
    });
    viewport.on('zoomed', this.onZoom);
    this.scene.follow(this.atlasScene());
    this.unsubscribe = deps.store.subscribe(() => this.follow());
    this.showKept();
    this.refresh();
  }

  /** Hay una medición a medio hacer. */
  get busy(): boolean {
    return this.input.measuring;
  }

  /** La regla toma el puntero, o lo deja y suelta lo que se medía. */
  setActive(on: boolean): void {
    if (on) this.accent = this.themeAccent();
    else this.live.clear();
    this.input.setEnabled(on);
  }

  /** Con qué forma se mide. Cambiarla deja lo que se estaba midiendo. */
  setMode(mode: MeasureMode): void {
    if (mode === this.tool.mode) return;
    this.input.cancel();
    this.live.clear();
    this.tool = { ...this.tool, mode };
  }

  /** Escape: deja la medición en curso. Devuelve si había una. */
  cancel(): boolean {
    if (!this.input.measuring) return false;
    this.input.cancel();
    return true;
  }

  /** Cambió quién mira: las marcas que son solo del narrador se muestran o se esconden. */
  refresh(): void {
    this.layer.gmMarks.visible = !this.deps.playerView();
    this.showKept();
    this.deps.requestRender();
  }

  /** El token `id` se arrastra y va por `at`, o (`null`) ya se soltó: su aura lo sigue. */
  hold(id: string, at: { x: number; y: number } | null): void {
    if (at) this.held.set(id, at);
    else if (!this.held.delete(id)) return;
    this.heldVersion++;
    this.scene.follow(this.atlasScene());
    if (this.layer.aurasMoved()) this.deps.requestRender();
  }

  /** Quien mira no ve estos tokens: tampoco sus auras. */
  setHiddenTokens(ids: ReadonlySet<string>): void {
    this.hiddenTokens = ids;
    this.showKept();
  }

  /** Las mediciones de la escena que se muestran: todas, menos las auras de tokens que quien mira no ve. */
  private showKept(): void {
    const { measures } = this.deps.store.getState();
    if (this.kept?.from !== measures || this.kept.hidden !== this.hiddenTokens) {
      const all = measureList(measures);
      const hidden = this.hiddenTokens;
      const list = hidden.size > 0 && all.some((measure) => isAura(measure) && hidden.has(measure.follows))
        ? all.filter((measure) => !(isAura(measure) && hidden.has(measure.follows)))
        : all;
      this.kept = { from: measures, hidden, list };
    }
    this.layer.setKept(this.kept.list);
    this.deps.requestRender();
  }

  destroy(): void {
    this.unsubscribe();
    this.deps.viewport.off('zoomed', this.onZoom);
    this.live.destroy();
    this.input.destroy();
    this.layer.destroy();
  }

  /** Las formas y sus etiquetas mantienen su tamaño en pantalla: con otro zoom se dibujan de nuevo. */
  /** El mapa se encuadró sin pasar por la rueda: se dibuja con ese zoom. */
  zoomed(): void {
    this.onZoom();
  }

  private readonly onZoom = (): void => {
    if (this.deps.viewport.scale.x === this.drawnZoom) return;
    this.drawnZoom = this.deps.viewport.scale.x;
    this.layer.redraw();
  };

  /** Otras paredes cortan las áreas de nuevo; otros tokens se cuentan de nuevo; otra cuadrícula mide distinto. */
  private follow(): void {
    const before = this.atlas?.scene.grid;
    const scene = this.atlasScene();
    const changed = this.scene.follow(scene);
    if (changed.walls) this.layer.wallsChanged();
    if (changed.tokens) {
      this.layer.tokensChanged();
      this.layer.aurasMoved();
    }
    if (this.deps.store.getState().measures !== this.kept?.from) this.showKept();
    if (scene.grid !== before) this.layer.redraw();
  }

  /** El color de acento del tema de la aplicación. */
  private themeAccent(): number {
    const color = getComputedStyle(document.body).getPropertyValue('--theme-accent').trim();
    return cssColorToHexNumber(color || FALLBACK_ACCENT);
  }

  /** La escena como la leen las piezas de Atlas: sus paredes, sus tokens y su cuadrícula, que mide en metros. */
  private atlasScene(): AtlasScene & { grid: GridState } {
    const state = this.deps.store.getState();
    const known = this.atlas;
    if (known && known.held === this.heldVersion && known.from.walls === state.walls && known.from.tokens === state.tokens && known.from.grid === state.grid
      && known.from.measures === state.measures) return known.scene;
    const grid = atlasGrid(state.grid);
    let tokens = areaTokens(state.tokens);
    if (this.held.size > 0) {
      tokens = { ...tokens };
      for (const [id, at] of this.held) if (tokens[id]) tokens[id] = { ...tokens[id]!, ...at };
    }
    const scene = {
      grid,
      objects: { walls: segmentsOf(state.walls), tokens, measures: state.measures },
    } as unknown as AtlasScene & { grid: GridState };
    this.atlas = { from: state, held: this.heldVersion, scene };
    return scene;
  }

  /** Lo que lee la medición en curso. */
  private liveState(): LiveMeasuringState {
    return {
      grid: this.atlasScene().grid,
      measureTool: this.tool,
      lighting: this.deps.store.getState().lighting,
      addMeasure: () => null,
    };
  }

  private settings(): MeasurementSettings {
    // Las distancias son en metros reales: una diagonal mide lo que mide, no una celda.
    return { ...resolveMeasurementSettings(undefined, this.atlasScene().grid), diagonalRule: 'euclidean' };
  }

  private look(): MeasureLook {
    const scene = this.atlasScene();
    const grid = this.deps.grid.getOptions();
    const settings = this.settings();
    const measured = this.scene;
    let map: AreaMap | null = null;
    return {
      zoom: this.deps.viewport.scale.x,
      grid,
      settings,
      accent: this.accent,
      get map(): AreaMap {
        return (map ??= measured.areaMap(scene, grid, settings));
      },
      tokens: () => measured.tokens(),
      ringScale: 1,
    };
  }
}
