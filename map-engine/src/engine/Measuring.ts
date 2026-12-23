import { FederatedPointerEvent } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import type { GridSystem } from '../atlas/grid/GridSystem';
import { levelObjects } from '../atlas/levels/levelObjects';
import { measureList } from '../atlas/measure/keptMeasures';
import { followerMoves } from '../atlas/measure/measureFollowers';
import type { KeptMeasure, MeasureMode as AtlasMeasureMode, MeasureToolOptions } from '../atlas/measure/measureTypes';
import { MeasureRenderer, type MeasureStore } from '../atlas/pixi/measure/MeasureRenderer';
import type { MeasurePlayersView } from '../atlas/pixi/measurePartsVisibility';
import { isHandled, markHandled } from '../atlas/pixi/utils/handledEvents';
import { isPrimaryPress } from '../atlas/pixi/utils/pointerButtons';
import type { ViewAtlasState } from '../atlas/storeFactory';
import { measureDistance, legDistances } from '../atlas/pixi/measure/measureDistances';
import { playersSeeMeasure, tokenFootprints } from '../atlas/vision/measureOrigin';
import type { AtlasStore } from './atlasStore';

/** Qué hace la regla con un clic: mide con una forma, o muestra los alcances alrededor de un token o un punto. */
export type MeasureMode = AtlasMeasureMode;

export interface MeasuringDeps {
  viewport: Viewport;
  canvas: HTMLCanvasElement;
  /** Nuestra escena como el estado de Atlas: de ahí lee la regla y ahí escribe lo que conserva. */
  atlas: AtlasStore;
  grid: GridSystem;
  /** El tamaño del mapa: las áreas se cortan en las mismas paredes selladas que la luz. */
  bounds(): { width: number; height: number } | null;
  /** Quien mira lo hace como jugador: no ve las marcas que son solo del narrador. */
  playerView(): boolean;
  /** Si quien mira puede editar la escena: solo él mueve, cambia y borra lo conservado. */
  canEdit(): boolean;
  /** El token que hay en un punto del mapa, o ninguno. */
  tokenAt(x: number, y: number): string | null;
  requestRender(): void;
}

type Listener = (state: ViewAtlasState, previous: ViewAtlasState) => void;

/**
 * La regla: el director de la herramienta de medir de Atlas (`MeasureRenderer`), traído entero. Él
 * escucha el puntero y las teclas, dibuja lo que se mide y lo que se conserva, con sus manijas, la
 * consulta de alcance y los anillos de Alcances; acá se le da lo que en Atlas le da
 * `PixiRendererOrchestrator`:
 *
 * - Lee y escribe nuestra escena como el estado de Atlas (`atlasStore`). Un token que se arrastra
 *   todavía no está en la escena donde va: se le dice por dónde va (`hold`), y su aura lo sigue.
 * - Las distancias son en metros reales: una diagonal mide lo que mide, no una celda.
 * - Las manijas de lo conservado toman el clic antes que la regla y que las demás herramientas.
 * - Qué ve un jugador de lo medido lo dice quién mira (`playersView` de Atlas).
 */
export class Measuring {
  private readonly renderer: MeasureRenderer;
  private readonly listeners = new Set<Listener>();
  /** Los tokens que se arrastran, por donde van: su aura va con ellos. */
  private readonly held = new Map<string, { x: number; y: number }>();
  /** El estado como lo lee la regla, y de cuál se armó. */
  private shown: { from: ViewAtlasState; state: ViewAtlasState } | null = null;
  /** Los tokens que quien mira no ve: lo que se mide desde ellos tampoco se muestra. */
  private hiddenTokens: ReadonlySet<string> = new Set();
  private readonly audienceListeners = new Set<() => void>();
  private overHandle = false;
  private readonly unsubscribe: () => void;

  constructor(private readonly deps: MeasuringDeps) {
    const { viewport, atlas } = deps;
    // Antes que la regla escuche el puntero: un clic que una manija toma ya no empieza una medición.
    viewport.on('pointerdown', this.onPress);
    viewport.on('pointermove', this.onMove);
    const store: MeasureStore & { temporal?: unknown } = {
      getState: () => this.state(),
      subscribe: (listener) => {
        this.listeners.add(listener as Listener);
        return () => this.listeners.delete(listener as Listener);
      },
      // Mover una medición es un paso de deshacer del historial de la escena.
      temporal: atlas.store.temporal,
    };
    this.renderer = new MeasureRenderer(viewport, store, deps.grid);
    this.renderer.measurementSettingsProvider = () => ({ ...atlas.measurement(), diagonalRule: 'euclidean' });
    this.renderer.mapBounds = deps.bounds;
    this.renderer.rangeSources = { tokenAt: deps.tokenAt, movement: atlas.movement };
    this.renderer.playersView = this.playersView();
    this.unsubscribe = atlas.store.subscribe((state, previous) => {
      const before = this.wrap(previous);
      this.shown = null;
      this.tell(this.state(), before);
      if (state.measurePopover !== previous.measurePopover) this.refresh();
      // Sin la herramienta, o con otro modo, los anillos y lo que se medía se van: se dibuja de nuevo.
      if (state.grid !== previous.grid || state.objects.measures !== previous.objects.measures || state.measureTool !== previous.measureTool || state.measurePopover !== previous.measurePopover
        || state.activeTool !== previous.activeTool) deps.requestRender();
    });
  }

  /** Lo que eligió la regla: con qué mide, si conserva, si lo ven los jugadores, y con qué color y efecto. */
  get tool(): MeasureToolOptions {
    return this.deps.atlas.store.getState().measureTool;
  }

  setTool(changes: Partial<MeasureToolOptions>): void {
    this.deps.atlas.store.getState().setMeasureTool(changes);
  }

  /** Lo que se conserva en el mapa, auras incluidas. */
  get kept(): readonly KeptMeasure[] {
    return measureList(this.deps.atlas.store.getState().objects.measures);
  }

  /** Saca todo lo que se conserva en el mapa, en un paso de deshacer. */
  clear(): void {
    if (!this.works()) return;
    this.deps.atlas.store.getState().clearMeasures();
  }

  /** Los tokens que hay dentro de un área conservada. */
  tokensIn(id: string): readonly string[] {
    return this.renderer.tokensIn(id);
  }

  /** Escape: deja la medición que se movía, cierra el panel de una conservada o saca los anillos de Alcances. Devuelve si había algo. */
  cancel(): boolean {
    return this.renderer.handles.handleEscape() || this.renderer.ranges.handleEscape();
  }

  /** Suprimir sobre la manija de una medición conservada, o con su panel abierto, la saca. Devuelve si sacó una. */
  handleDelete(): boolean {
    return this.works() && this.renderer.handles.handleDelete();
  }

  /** Cambió quién mira: lo que es solo del narrador se muestra o se esconde. */
  refresh(): void {
    this.shown = null;
    for (const listener of this.audienceListeners) listener();
    this.deps.requestRender();
  }

  /** El token `id` se arrastra y va por `at`, o (`null`) ya se soltó: su aura lo sigue. */
  hold(id: string, at: { x: number; y: number } | null): void {
    const before = this.state();
    if (at) this.held.set(id, at);
    else if (!this.held.delete(id)) return;
    this.shown = null;
    this.tell(this.state(), before);
    this.deps.requestRender();
  }

  /** Quien mira no ve estos tokens: tampoco lo que se mide desde ellos, ni sus auras. */
  setHiddenTokens(ids: ReadonlySet<string>): void {
    this.hiddenTokens = ids;
    this.refresh();
  }

  /** El mapa se encuadró sin pasar por la rueda: lo medido se dibuja con ese zoom. */
  zoomed(): void {
    this.renderer.rulesChanged();
  }

  /** El mapa dejó de ser lo que se mira: lo que se medía se suelta. */
  leave(): void {
    this.renderer.leave();
  }

  destroy(): void {
    this.unsubscribe();
    this.deps.viewport.off('pointerdown', this.onPress);
    this.deps.viewport.off('pointermove', this.onMove);
    this.renderer.destroy();
    this.listeners.clear();
    this.audienceListeners.clear();
  }

  /** La cámara resuelve el suelo. Atlas conserva el gesto, el ajuste y la edición. */
  projectPointer(event: PointerEvent, point: { x: number; y: number }): void {
    const { viewport, canvas } = this.deps;
    const e = new FederatedPointerEvent(viewport.options.events.rootBoundary);
    const box = canvas.getBoundingClientRect();
    e.global.set(event.clientX - box.left, event.clientY - box.top);
    Object.assign(e, { nativeEvent: event, type: event.type, pointerId: event.pointerId,
      pointerType: event.pointerType, button: event.button, altKey: event.altKey, shiftKey: event.shiftKey });
    this.renderer.input.projected(e, point);
    this.deps.requestRender();
  }

  /** La misma fuente de medidas, visibilidad y distancias que el plano. */
  spatialRulers() {
    const source = this.renderer.measurements.get();
    const live = source.live;
    // La fuente compartida descarta las medidas privadas del narrador.
    const kept = measureList(levelObjects(this.state()).measures);
    if (!live && !kept.length) return [];
    const seen = this.renderer.playersView?.seenOnCanvas();
    const rulers = kept.filter(m => m.shape === 'ruler' && (!seen || playersSeeMeasure(m, seen)));
    const all = live?.shape === 'ruler' && !(seen && live.hidden) ? [...rulers, live] : rulers;
    if (!all.length) return [];
    const grid = this.deps.grid.getOptions();
    const settings = this.renderer.measurementSettingsProvider!();
    return all.map(m => ({
      points: m.points, color: m.color, text: measureDistance(grid, m, settings),
      legs: legDistances(grid, m.points, settings),
    }));
  }

  cancelProjected(): void {
    this.renderer.input.cancel();
  }

  /** Lo conservado se mueve, se cambia y se borra en la vista del narrador. */
  private works(): boolean {
    return this.deps.canEdit() && !this.deps.playerView();
  }

  private tell(state: ViewAtlasState, previous: ViewAtlasState): void {
    for (const listener of this.listeners) listener(state, previous);
  }

  private state(): ViewAtlasState {
    const from = this.deps.atlas.store.getState();
    if (this.shown?.from !== from) this.shown = { from, state: this.wrap(from) };
    return this.shown.state;
  }

  /** El estado con los tokens que se arrastran por donde van, y con ellos lo que los sigue. */
  private wrap(state: ViewAtlasState): ViewAtlasState {
    // La regla momentánea de Atlas solo mide distancias. No consulta los
    // alcances de tokens ni hereda Conservar de la vista del narrador.
    if (!this.works() && state.activeTool === 'measure') {
      state = { ...state, heldRulerFrom: 'move', addMeasure: () => null,
        measureTool: { ...state.measureTool, players: true, keep: false } };
    }
    if (this.held.size === 0) return state;
    const tokens = { ...state.objects.tokens };
    for (const [id, at] of this.held) if (tokens[id]) tokens[id] = { ...tokens[id]!, ...at };
    // Lo que sigue a uno de esos tokens va con él, como quedará escrito cuando se suelte (`followTokensWithMeasures`).
    const moves = followerMoves(state.objects.measures, tokens);
    if (moves.length === 0) return { ...state, objects: { ...state.objects, tokens } };
    const measures = { ...state.objects.measures };
    for (const { id, points, anchor } of moves) measures[id] = { ...measures[id]!, points, anchor };
    return { ...state, objects: { ...state.objects, tokens, measures } };
  }

  /** Cómo ven los jugadores los tokens desde los que se mide (`MeasurePlayersView` de Atlas). */
  private playersView(): MeasurePlayersView {
    const visible = (id: string): boolean => !this.state().objects.tokens[id]?.isHidden;
    return {
      selectedAura: () => this.works() ? this.state().measurePopover : null,
      footprints: () => {
        // Una regla privada nunca desaparece al partir sobre un PNJ oculto.
        if (!this.works()) return [];
        const state = this.state();
        return tokenFootprints(state.objects.tokens, {}, this.deps.grid.getOptions().size, state.tokenSettings.tokenRingSize);
      },
      seenAtStart: () => visible,
      seenOnCanvas: () => (this.deps.playerView() ? (id) => !this.hiddenTokens.has(id) && visible(id) : null),
      onChange: (listener) => {
        this.audienceListeners.add(listener);
        return () => this.audienceListeners.delete(listener);
      },
    };
  }

  private readonly onPress = (event: FederatedPointerEvent): void => {
    if (!isPrimaryPress(event) || isHandled(event) || !this.works()) return;
    const { x, y } = this.deps.viewport.toWorld(event.global);
    if (this.renderer.pointer.pointerDown(x, y, event)) markHandled(event);
  };

  private readonly onMove = (event: FederatedPointerEvent): void => {
    if (!this.works()) return;
    const { x, y } = this.deps.viewport.toWorld(event.global);
    const cursor = this.renderer.pointer.cursorAt(x, y);
    if (cursor !== null) {
      this.deps.canvas.style.cursor = cursor;
      this.overHandle = true;
      this.deps.requestRender();
    } else if (this.overHandle) {
      this.overHandle = false;
      this.deps.canvas.style.cursor = this.deps.atlas.store.getState().activeTool === 'measure' ? 'crosshair' : '';
      this.deps.requestRender();
    }
  };
}
