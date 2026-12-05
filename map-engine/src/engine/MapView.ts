import { Application } from 'pixi.js';
import { Viewport } from 'pixi-viewport';
import { GridSystem } from '../atlas/grid/GridSystem';
import { RenderScheduler } from '../atlas/pixi/RenderScheduler';
import { SmoothDecelerate } from '../atlas/pixi/SmoothDecelerate';
import { SmoothWheelZoom } from '../atlas/pixi/SmoothWheelZoom';
import { fitMapRect, refitZoomRange } from '../atlas/pixi/fitMapRect';
import { MAX_ZOOM, MIN_ZOOM } from '../atlas/pixi/zoomRange';
import { installBrowserHost } from './host';
import { MapImage } from './MapImage';
import { createSceneStore, squareGrid, type MapToken, type SceneStore } from './sceneStore';
import { TokenLayer } from './TokenLayer';

/** Celdas por lado del mundo vacío de una escena sin imagen. */
const EMPTY_WORLD_CELLS = { columns: 30, rows: 20 };

export interface MapViewOptions {
  /** El elemento que la vista llena; su tamaño es el de la vista. */
  container: HTMLElement;
  /** Lado de una celda, en píxeles de la imagen del mapa. */
  gridSize?: number;
  /** Con mouse la rueda hace zoom; con trackpad dos dedos desplazan y el pellizco hace zoom. */
  navigation?: 'mouse' | 'trackpad';
  /** Si quien mira puede mover este token. Sin esto, todos. */
  canMove?(token: MapToken): boolean;
  onTokenDrag?(id: string, x: number, y: number): void;
  onTokenDrop?(id: string, x: number, y: number): void;
}

/** La vista de un mapa de encuentro: fondo, grilla y tokens sobre un lienzo WebGL. */
export class MapView {
  readonly store: SceneStore;
  private readonly resizeObserver: ResizeObserver;

  private constructor(
    private readonly app: Application,
    private readonly scheduler: RenderScheduler,
    private readonly viewport: Viewport,
    private readonly map: MapImage,
    private readonly grid: GridSystem,
    private readonly tokens: TokenLayer,
    store: SceneStore,
    container: HTMLElement,
  ) {
    this.store = store;
    this.resizeObserver = new ResizeObserver(() => this.resize(container.clientWidth, container.clientHeight));
    this.resizeObserver.observe(container);
  }

  static async create(options: MapViewOptions): Promise<MapView> {
    installBrowserHost();
    const { container } = options;
    const gridSize = options.gridSize ?? 70;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const app = new Application();
    await app.init({
      preference: 'webgl',
      width,
      height,
      backgroundColor: 0x0e0d10,
      antialias: true,
      autoDensity: true,
      resolution: window.devicePixelRatio || 1,
      powerPreference: 'high-performance',
      accessibilityOptions: { activateOnTab: false },
    });
    container.appendChild(app.canvas);
    app.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    // Desde acá el lienzo se redibuja solo cuando algo cambió, no en cada cuadro.
    const scheduler = new RenderScheduler(app);

    const viewport = new Viewport({
      screenWidth: width,
      screenHeight: height,
      events: app.renderer.events,
      ticker: app.ticker,
    });
    viewport.enableRenderGroup();
    app.stage.addChild(viewport);
    viewport.drag({ mouseButtons: 'all' }).pinch();
    viewport.clampZoom({ minScale: MIN_ZOOM, maxScale: MAX_ZOOM });
    viewport.plugins.add('decelerate', new SmoothDecelerate(viewport));
    viewport.plugins.add('wheel', new SmoothWheelZoom(
      viewport,
      options.navigation === 'trackpad' ? { wheelZoom: false, trackpadPinch: true } : { wheelZoom: true, trackpadPinch: false },
    ));

    const map = new MapImage();
    viewport.addChild(map.layer);
    map.showEmpty(EMPTY_WORLD_CELLS.columns * gridSize, EMPTY_WORLD_CELLS.rows * gridSize);
    const grid = new GridSystem(app, viewport, map, { size: gridSize });

    const store = createSceneStore(squareGrid(gridSize));
    const tokens = new TokenLayer({
      viewport,
      ticker: app.ticker,
      store,
      snap: (point, tokenSize) => grid.snapTokenCenter(point.x, point.y, tokenSize),
      canMove: options.canMove ?? (() => true),
      onDrag: options.onTokenDrag ?? (() => undefined),
      onDrop: options.onTokenDrop ?? (() => undefined),
    });
    viewport.addChild(tokens.container);
    store.subscribe((state, previous) => {
      if (state.grid !== previous.grid) grid.updateOptions(state.grid);
    });

    const view = new MapView(app, scheduler, viewport, map, grid, tokens, store, container);
    view.fit();
    return view;
  }

  /** Muestra la imagen de `url` como fondo, o el mundo vacío si no hay, y encuadra el mapa entero. */
  async setBackground(url: string | null): Promise<void> {
    if (url) await this.map.showImage(url);
    else {
      const { size } = this.store.getState().grid;
      this.map.showEmpty(EMPTY_WORLD_CELLS.columns * size, EMPTY_WORLD_CELLS.rows * size);
    }
    this.fit();
  }

  /** Vuelve a leer quién puede mover cada token (cambió el rol de quien mira). */
  refreshPermissions(): void {
    this.tokens.refreshPermissions();
  }

  /** Encuadra el mapa entero. */
  fit(): void {
    if (this.map.worldRect) fitMapRect(this.viewport, this.map.worldRect);
  }

  /** Dónde queda, ajustado a la grilla, un token de `tokenSize` puesto en el centro de lo que se ve. */
  snappedCenter(tokenSize = 1): { x: number; y: number } {
    const { x, y } = this.viewport.center;
    return this.grid.snapTokenCenter(x, y, tokenSize);
  }

  /** Otro está arrastrando el token `id` y va por `x`, `y`. */
  showRemoteDrag(id: string, x: number, y: number): void {
    this.tokens.showRemoteDrag(id, x, y);
  }

  /** El arrastre ajeno de `id` terminó. */
  endRemoteDrag(id: string): void {
    this.tokens.endRemoteDrag(id);
  }

  destroy(): void {
    this.resizeObserver.disconnect();
    this.tokens.destroy();
    this.grid.destroy();
    this.map.destroy();
    this.scheduler.destroy();
    this.app.destroy({ removeView: true }, { children: true });
  }

  private resize(width: number, height: number): void {
    if (width < 1 || height < 1) return;
    this.app.renderer.resize(width, height);
    this.viewport.resize(width, height);
    refitZoomRange(this.viewport);
    this.scheduler.requestRender();
  }
}
