import { Container, Graphics, Text, type FederatedPointerEvent, type Ticker } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import { computeTokenStrokeWidth, tokenDiameterInCells } from '../atlas/pixi/token-renderer/tokenSizing';
import type { MapToken, SceneStore } from './sceneStore';

/** Constante de tiempo con que un token ajeno se acerca a donde lo llevan: alisa los saltos de la red. */
const FOLLOW_TIME_CONSTANT_MS = 45;
/** Distancia (unidades de mundo) bajo la cual el token se da por llegado. */
const SETTLE_DISTANCE = 0.05;

export interface TokenLayerDeps {
  viewport: Viewport;
  ticker: Ticker;
  store: SceneStore;
  /** Dónde queda el centro de un token soltado en `point`: la celda de la grilla. */
  snap(point: { x: number; y: number }, tokenSize: number): { x: number; y: number };
  /** Si quien mira puede mover este token. */
  canMove(token: MapToken): boolean;
  /** El token se está arrastrando acá y va por `x`, `y`. */
  onDrag(id: string, x: number, y: number): void;
  /** El token se soltó acá y quedó en `x`, `y`. */
  onDrop(id: string, x: number, y: number): void;
}

interface TokenView {
  root: Container;
  drawn: MapToken;
  drawnGridSize: number;
  /** A dónde va el token cuando no está donde debe: lo que dice el estado, o un arrastre ajeno. */
  target: { x: number; y: number };
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0]!.toUpperCase()).join('');
}

/** Dibuja los tokens de la escena y deja arrastrarlos. */
export class TokenLayer {
  readonly container = new Container();
  private readonly views = new Map<string, TokenView>();
  private readonly unsubscribe: () => void;
  private dragging: { id: string; grabX: number; grabY: number } | null = null;
  /** Tokens que otro está arrastrando: siguen su puntero y no la posición guardada. */
  private readonly remoteDrags = new Set<string>();

  constructor(private readonly deps: TokenLayerDeps) {
    this.sync();
    this.unsubscribe = deps.store.subscribe(() => this.sync());
    deps.ticker.add(this.follow);
  }

  /** Otro está arrastrando el token `id` y va por `x`, `y`. */
  showRemoteDrag(id: string, x: number, y: number): void {
    const view = this.views.get(id);
    if (!view || this.dragging?.id === id) return;
    this.remoteDrags.add(id);
    view.target = { x, y };
  }

  /** El arrastre ajeno de `id` terminó: el token vuelve a seguir la posición guardada. */
  endRemoteDrag(id: string): void {
    this.remoteDrags.delete(id);
    const view = this.views.get(id);
    const token = this.deps.store.getState().tokens[id];
    if (view && token) view.target = { x: token.x, y: token.y };
  }

  /** Si los tokens responden al puntero; no mientras el narrador edita la escena. */
  setInteractive(on: boolean): void {
    this.container.eventMode = on ? 'passive' : 'none';
  }

  /** Vuelve a leer `canMove` para cada token. */
  refreshPermissions(): void {
    for (const view of this.views.values()) view.root.cursor = this.deps.canMove(view.drawn) ? 'grab' : 'default';
  }

  destroy(): void {
    this.unsubscribe();
    this.deps.ticker.remove(this.follow);
    this.container.destroy({ children: true });
    this.views.clear();
  }

  private sync(): void {
    const { tokens, grid } = this.deps.store.getState();
    const gridSize = grid.size;
    for (const [id, view] of this.views) {
      if (id in tokens) continue;
      view.root.destroy({ children: true });
      this.views.delete(id);
      this.remoteDrags.delete(id);
    }
    for (const token of Object.values(tokens)) {
      const view = this.views.get(token.id);
      if (!view) {
        this.views.set(token.id, this.createView(token, gridSize));
        continue;
      }
      const sameLook = view.drawn.name === token.name && view.drawn.size === token.size
        && view.drawn.color === token.color && view.drawnGridSize === gridSize;
      if (!sameLook) this.draw(view, token, gridSize);
      view.drawn = token;
      if (!this.remoteDrags.has(token.id) && this.dragging?.id !== token.id) view.target = { x: token.x, y: token.y };
    }
  }

  private createView(token: MapToken, gridSize: number): TokenView {
    const root = new Container();
    root.position.set(token.x, token.y);
    root.eventMode = 'static';
    root.on('pointerdown', (event) => this.startDrag(token.id, event));
    root.on('globalpointermove', (event) => this.moveDrag(token.id, event));
    root.on('pointerup', () => this.endDrag(token.id));
    root.on('pointerupoutside', () => this.endDrag(token.id));
    const view: TokenView = { root, drawn: token, drawnGridSize: gridSize, target: { x: token.x, y: token.y } };
    this.draw(view, token, gridSize);
    this.container.addChild(root);
    return view;
  }

  private draw(view: TokenView, token: MapToken, gridSize: number): void {
    for (const child of view.root.removeChildren()) child.destroy();
    const stroke = computeTokenStrokeWidth(gridSize);
    const radius = (gridSize * tokenDiameterInCells(token.size)) / 2 - stroke;
    const disc = new Graphics()
      .circle(0, 0, radius)
      .fill(token.color)
      .stroke({ width: stroke, color: 0x000000, alpha: 0.65 });
    const label = new Text({
      text: initials(token.name),
      style: { fontFamily: 'system-ui, sans-serif', fontSize: radius * 0.8, fontWeight: '700', fill: 0xffffff },
      // El texto se rasteriza una vez: con margen para que no se pixele al acercar.
      resolution: 3,
    });
    label.anchor.set(0.5);
    view.root.addChild(disc, label);
    view.root.cursor = this.deps.canMove(token) ? 'grab' : 'default';
    view.drawnGridSize = gridSize;
  }

  private startDrag(id: string, event: FederatedPointerEvent): void {
    const view = this.views.get(id);
    if (!view || event.button !== 0 || !this.deps.canMove(view.drawn)) return;
    // El mapa no se desplaza mientras se lleva un token.
    event.stopPropagation();
    this.deps.viewport.plugins.pause('drag');
    const world = this.deps.viewport.toWorld(event.global);
    this.dragging = { id, grabX: world.x - view.root.x, grabY: world.y - view.root.y };
    this.remoteDrags.delete(id);
    view.root.cursor = 'grabbing';
    // El que se lleva va por encima de los demás.
    this.container.addChild(view.root);
  }

  private moveDrag(id: string, event: FederatedPointerEvent): void {
    if (this.dragging?.id !== id) return;
    const view = this.views.get(id);
    if (!view) return;
    const world = this.deps.viewport.toWorld(event.global);
    const x = world.x - this.dragging.grabX;
    const y = world.y - this.dragging.grabY;
    view.root.position.set(x, y);
    view.target = { x, y };
    this.deps.onDrag(id, x, y);
  }

  private endDrag(id: string): void {
    if (this.dragging?.id !== id) return;
    this.dragging = null;
    this.deps.viewport.plugins.resume('drag');
    const view = this.views.get(id);
    if (!view) return;
    view.root.cursor = this.deps.canMove(view.drawn) ? 'grab' : 'default';
    const snapped = this.deps.snap({ x: view.root.x, y: view.root.y }, view.drawn.size);
    view.target = snapped;
    this.deps.store.getState().moveToken(id, snapped.x, snapped.y);
    this.deps.onDrop(id, snapped.x, snapped.y);
  }

  /** Cada cuadro, los tokens que no están en su lugar se acercan a él. */
  private readonly follow = (ticker: Ticker): void => {
    const share = 1 - Math.exp(-ticker.deltaMS / FOLLOW_TIME_CONSTANT_MS);
    for (const [id, view] of this.views) {
      if (this.dragging?.id === id) continue;
      const dx = view.target.x - view.root.x;
      const dy = view.target.y - view.root.y;
      if (dx === 0 && dy === 0) continue;
      if (Math.hypot(dx, dy) < SETTLE_DISTANCE) view.root.position.set(view.target.x, view.target.y);
      else view.root.position.set(view.root.x + dx * share, view.root.y + dy * share);
    }
  };
}
