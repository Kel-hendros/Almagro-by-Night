import { CanvasSource, Circle, Container, Graphics, Text, Texture, type FederatedPointerEvent, type Ticker } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import type { GridSystem } from '../atlas/grid/GridSystem';
import type { ArtHold } from '../atlas/pixi/token-renderer/art/artHold';
import { SpriteFactory } from '../atlas/pixi/token-renderer/SpriteFactory';
import { HIDDEN_TOKEN_ALPHA } from '../atlas/pixi/playerSafeFrame';
import { HiddenTokenIcon } from '../atlas/pixi/token-renderer/HiddenTokenIcon';
import { nameplateStyle } from '../atlas/pixi/token-renderer/nameplateStyle';
import { NAMEPLATE_HEIGHT, NAMEPLATE_TEXT, tokenBounds, tokenUIScale } from '../atlas/pixi/token-renderer/tokenSizing';
import { canvasBadgeColors } from '../atlas/pixi/utils/canvasBadgeColors';
import { getTokenRingOuterDiameter } from '../atlas/pixi/token-renderer/tokenRingMetrics';
import type { TokenGroupContainer } from '../atlas/pixi/token-renderer/types';
import { loadAsset, unloadAsset } from '../atlas/pixi/utils/assetLifecycle';
import { textureCanvas } from '../atlas/pixi/utils/textureCanvas';
import type { TokenEntity } from '../atlas/types';
import type { MapToken, SceneStore } from './sceneStore';

/** Constante de tiempo con que un token ajeno se acerca a donde lo llevan: alisa los saltos de la red. */
const FOLLOW_TIME_CONSTANT_MS = 45;
/** Distancia (unidades de mundo) bajo la cual el token se da por llegado. */
const SETTLE_DISTANCE = 0.05;

export interface TokenLayerDeps {
  viewport: Viewport;
  ticker: Ticker;
  store: SceneStore;
  /** La grilla: de su celda sale el tamaño de los tokens. */
  grid: GridSystem;
  /** Algo cambió fuera de un cuadro (llegó una imagen): hay que volver a dibujar. */
  requestRender(): void;
  /** Dónde queda el centro de un token soltado en `point`: la celda de la grilla. */
  snap(point: { x: number; y: number }, tokenSize: number): { x: number; y: number };
  /** Si quien mira puede mover este token. */
  canMove(token: MapToken): boolean;
  /** El token se está arrastrando acá y va por `x`, `y`. */
  onDrag(id: string, x: number, y: number): void;
  /** El token se soltó acá y quedó en `x`, `y`. */
  onDrop(id: string, x: number, y: number): void;
  /**
   * La selección de Atlas (`selectedIds`), cuando quien mira puede elegir tokens: un clic elige,
   * Mayús o "Seleccionar más" (`more`) suma o saca, y arrastrar uno elegido lleva a todo el grupo.
   */
  selection?: TokenSelection;
}

export interface TokenSelection {
  ids(): readonly string[];
  set(ids: string[]): void;
  /** Si un clic suma a lo elegido en vez de reemplazarlo (`picksMore` de Atlas). */
  more(event: FederatedPointerEvent): boolean;
}

/** Un arrastre de tokens con el puntero, como lo lleva Atlas (`InteractionController`). */
interface Drag {
  /** El token apretado: es el que sigue el puntero. */
  id: string;
  grabX: number;
  grabY: number;
  /** Los que se llevan juntos, y dónde estaba cada uno al empezar. */
  starts: Map<string, { x: number; y: number }>;
  moved: boolean;
  /** Un clic en el lugar elige el token, o lo saca de lo elegido. */
  selectsOnRelease: boolean;
  deselectsOnRelease: boolean;
}

/** Cuánto (en píxeles de la pantalla) tiene que correrse el puntero para que el clic sea un arrastre. */
const DRAG_THRESHOLD_PX = 3;

interface TokenView {
  root: Container;
  drawn: MapToken;
  drawnGridSize: number;
  /** El token como lo arma Atlas: retrato en disco, vidrio y anillo. */
  group: TokenGroupContainer | null;
  /** Cada dibujo pisa al anterior: uno que termina tarde se descarta. */
  drawing: number;
  /** A dónde va el token cuando no está donde debe: lo que dice el estado, o un arrastre ajeno. */
  target: { x: number; y: number };
}

/** El nombre de un token debajo de él, como lo dibuja Atlas (`TokenUIRenderer`): un cartel redondeado contra su borde de abajo. */
function nameplate(name: string, spriteWidth: number): Container {
  const { background, stroke } = canvasBadgeColors();
  const plate = new Container({ label: 'nameplate', eventMode: 'none', interactiveChildren: false });
  const text = new Text({ text: name, style: nameplateStyle(stroke) });
  text.alpha = NAMEPLATE_TEXT.alpha;
  const width = Math.max(text.getLocalBounds().width * NAMEPLATE_TEXT.textScale + NAMEPLATE_TEXT.padding * 2, 40);
  const y = -NAMEPLATE_HEIGHT / 2;
  const badge = new Graphics()
    .roundRect(-width / 2, y - NAMEPLATE_HEIGHT / 2, width, NAMEPLATE_HEIGHT, NAMEPLATE_HEIGHT / 2)
    .fill({ color: background, alpha: 1 })
    .roundRect(-width / 2, y - NAMEPLATE_HEIGHT / 2, width, NAMEPLATE_HEIGHT, NAMEPLATE_HEIGHT / 2)
    .stroke({ width: 0.5, color: stroke, alpha: 0.4 });
  text.anchor.set(0.5, 0.5);
  text.position.set(0, y);
  text.scale.set(NAMEPLATE_TEXT.textScale);
  plate.addChild(badge, text);
  plate.position.set(0, spriteWidth / 2);
  plate.scale.set(tokenUIScale(spriteWidth));
  return plate;
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0]!.toUpperCase()).join('');
}

const hexColor = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

/** Lado, en píxeles, del arte que se dibuja para un token sin retrato. */
const INITIALS_ART_SIZE = 256;

/** El arte de un token sin retrato: sus iniciales sobre su color. */
function initialsArt(name: string, color: number): Texture {
  const drawn = textureCanvas(INITIALS_ART_SIZE, INITIALS_ART_SIZE);
  if (!drawn) return Texture.WHITE;
  const { canvas, context } = drawn;
  context.fillStyle = hexColor(color);
  context.fillRect(0, 0, INITIALS_ART_SIZE, INITIALS_ART_SIZE);
  context.fillStyle = '#ffffff';
  context.font = `700 ${INITIALS_ART_SIZE * 0.4}px system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(initials(name), INITIALS_ART_SIZE / 2, INITIALS_ART_SIZE / 2);
  return new Texture({ source: new CanvasSource({ resource: canvas, autoGenerateMipmaps: true, scaleMode: 'linear' }) });
}

/** Atlas lleva la cuenta de quién usa cada imagen; acá cada textura vive lo que vive la capa. */
function heldArt(texture: Texture): ArtHold {
  return { texture: Promise.resolve(texture), seen: true, setSeen: () => {}, release: () => {} };
}

/** Dibuja los tokens de la escena y deja arrastrarlos. */
export class TokenLayer {
  /** Con el nombre que le da Atlas: las áreas medidas se ponen justo debajo (`placeUnderTokens`). */
  readonly container = new Container({ label: 'tokenContainer' });
  private readonly views = new Map<string, TokenView>();
  private readonly unsubscribe: () => void;
  private dragging: Drag | null = null;
  /** Tokens que otro está arrastrando: siguen su puntero y no la posición guardada. */
  private readonly remoteDrags = new Set<string>();
  private readonly factory: SpriteFactory;
  /** Retratos por dirección: la textura, o null si no se pudo cargar. */
  private readonly portraits = new Map<string, Texture | null>();
  private readonly portraitLoads = new Set<string>();
  private readonly initialsArts = new Map<string, Texture>();
  private destroyed = false;
  private hidden: ReadonlySet<string> = new Set();
  private readonly hiddenIcon = new HiddenTokenIcon();

  constructor(private readonly deps: TokenLayerDeps) {
    this.factory = new SpriteFactory(deps.grid);
    // El anillo es una imagen: hasta que carga, Atlas dibuja uno liso.
    this.factory.setTokenRingTextureReadyCallback(() => {
      for (const view of this.views.values()) {
        if (view.group) this.factory.createTokenRing(view.group, hexColor(view.drawn.color));
      }
      deps.requestRender();
    });
    this.sync();
    this.unsubscribe = deps.store.subscribe(() => this.sync());
    deps.ticker.add(this.follow);
  }

  /** Otro está arrastrando el token `id` y va por `x`, `y`. */
  showRemoteDrag(id: string, x: number, y: number): void {
    const view = this.views.get(id);
    if (!view || this.dragging?.starts.has(id)) return;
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

  /** Los tokens de `ids` no se muestran: quien mira no los ve. */
  setHidden(ids: ReadonlySet<string>): void {
    this.hidden = ids;
    for (const [id, view] of this.views) view.root.visible = !ids.has(id);
    this.deps.requestRender();
  }

  /** El dibujo de cada token, por id: lo que la selección de Atlas mira y enmarca. */
  containers(): Record<string, Container> {
    return Object.fromEntries([...this.views].map(([id, view]) => [id, view.root]));
  }

  /** El token dibujado en `x`, `y` (el de más arriba), o null. */
  hitTest(x: number, y: number): string | null {
    const cell = this.deps.store.getState().grid.size;
    const views = [...this.views.values()].sort((a, b) => this.container.getChildIndex(b.root) - this.container.getChildIndex(a.root));
    for (const view of views) {
      if (!view.root.visible) continue;
      const { radius } = tokenBounds({ x: view.root.x, y: view.root.y, size: view.drawn.size }, cell);
      if (Math.hypot(x - view.root.x, y - view.root.y) <= radius) return view.drawn.id;
    }
    return null;
  }

  /** Vuelve a leer `canMove` para cada token. */
  refreshPermissions(): void {
    for (const view of this.views.values()) view.root.cursor = this.deps.canMove(view.drawn) ? 'grab' : 'default';
  }

  destroy(): void {
    this.destroyed = true;
    this.unsubscribe();
    this.factory.setTokenRingTextureReadyCallback(undefined);
    this.deps.ticker.remove(this.follow);
    for (const view of this.views.values()) this.clearView(view);
    this.hiddenIcon.destroy();
    this.container.destroy({ children: true });
    this.views.clear();
    for (const texture of this.initialsArts.values()) texture.destroy(true);
    for (const [url, texture] of this.portraits) if (texture) void unloadAsset(url);
  }

  private sync(): void {
    const { tokens, grid } = this.deps.store.getState();
    const gridSize = grid.size;
    for (const [id, view] of this.views) {
      if (id in tokens) continue;
      this.clearView(view);
      view.root.destroy({ children: true });
      this.views.delete(id);
      this.remoteDrags.delete(id);
    }
    for (const token of Object.values(tokens)) {
      const view = this.views.get(token.id);
      if (!view) {
        const created = this.createView(token, gridSize);
        created.root.visible = !this.hidden.has(token.id);
        this.views.set(token.id, created);
        continue;
      }
      const sameLook = view.drawn.name === token.name && view.drawn.size === token.size
        && view.drawn.color === token.color && view.drawn.imageUrl === token.imageUrl && view.drawnGridSize === gridSize
        && !view.drawn.hidden === !token.hidden && !view.drawn.showNameplate === !token.showNameplate;
      if (!sameLook) this.draw(view, token, gridSize);
      view.drawn = token;
      if (!this.remoteDrags.has(token.id) && !this.dragging?.starts.has(token.id)) view.target = { x: token.x, y: token.y };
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
    const view: TokenView = { root, drawn: token, drawnGridSize: gridSize, target: { x: token.x, y: token.y }, group: null, drawing: 0 };
    this.draw(view, token, gridSize);
    this.container.addChild(root);
    return view;
  }

  private draw(view: TokenView, token: MapToken, gridSize: number): void {
    const drawing = ++view.drawing;
    view.drawnGridSize = gridSize;
    view.root.cursor = this.deps.canMove(token) ? 'grab' : 'default';
    const entity: TokenEntity = {
      kind: 'token', id: token.id, x: 0, y: 0, size: token.size, imagePath: token.imageUrl ?? '', ringColor: hexColor(token.color),
    };
    const texture = this.artOf(token);
    void this.factory.createTokenSprite(entity, texture, heldArt(texture)).then((group) => {
      if (this.destroyed || drawing !== view.drawing || view.root.destroyed) {
        this.factory.destroyTokenSprite(group);
        return;
      }
      this.clearView(view);
      view.group = group;
      view.root.addChild(group);
      // Un token oculto lo ve solo el narrador: a medias y con el ojo tachado, como en Atlas.
      group.alpha = token.hidden ? HIDDEN_TOKEN_ALPHA : 1;
      this.hiddenIcon.update(group, !!token.hidden);
      if (token.showNameplate && token.name.trim()) view.root.addChild(nameplate(token.name.trim(), group.tokenSize));
      // El grupo de Atlas no atiende al puntero: el token se agarra de todo su círculo, anillo incluido.
      view.root.hitArea = new Circle(0, 0, getTokenRingOuterDiameter(group.tokenSize, group.strokeWidth) / 2);
      this.deps.requestRender();
    });
  }

  private clearView(view: TokenView): void {
    view.root.getChildByLabel('nameplate')?.destroy({ children: true });
    if (!view.group) return;
    this.factory.destroyTokenSprite(view.group);
    view.group = null;
  }

  /** El retrato del token si ya cargó; si no, sus iniciales, y el retrato se pide. */
  private artOf(token: MapToken): Texture {
    const url = token.imageUrl;
    const portrait = url ? this.portraits.get(url) : null;
    if (portrait) return portrait;
    if (url && !this.portraits.has(url) && !this.portraitLoads.has(url)) this.loadPortrait(url);
    const key = `${token.color}|${initials(token.name)}`;
    let art = this.initialsArts.get(key);
    if (!art) {
      art = initialsArt(token.name, token.color);
      this.initialsArts.set(key, art);
    }
    return art;
  }

  private loadPortrait(url: string): void {
    this.portraitLoads.add(url);
    loadAsset<Texture>({ src: url, parser: 'texture', data: { autoGenerateMipmaps: true, scaleMode: 'linear' } })
      .then((texture) => (texture instanceof Texture ? texture : null), () => null)
      .then((texture) => {
        this.portraitLoads.delete(url);
        if (this.destroyed) {
          if (texture) void unloadAsset(url);
          return;
        }
        this.portraits.set(url, texture);
        if (!texture) return;
        const gridSize = this.deps.store.getState().grid.size;
        for (const view of this.views.values()) {
          if (view.drawn.imageUrl === url) this.draw(view, view.drawn, gridSize);
        }
      });
  }

  private startDrag(id: string, event: FederatedPointerEvent): void {
    const view = this.views.get(id);
    if (!view || event.button !== 0 || !this.deps.canMove(view.drawn)) return;
    // El mapa no se desplaza mientras se lleva un token.
    event.stopPropagation();
    this.deps.viewport.plugins.pause('drag');
    const world = this.deps.viewport.toWorld(event.global);
    // Qué se lleva y qué pasa con lo elegido, como en Atlas (`prepareInteraction`).
    const selection = this.deps.selection;
    const selected = selection?.ids() ?? [];
    const isSelected = selected.includes(id);
    const more = !!selection?.more(event);
    const leaves = more && isSelected;
    let ids: string[];
    let selectsOnRelease = false;
    if (leaves) ids = [...selected];
    else if (more) {
      ids = [...selected, id];
      selection?.set(ids);
    } else if (isSelected && selected.length > 1) ids = [...selected];
    else {
      ids = [id];
      selectsOnRelease = !!selection && !isSelected;
    }
    const starts = new Map<string, { x: number; y: number }>();
    for (const each of ids) {
      const other = this.views.get(each);
      if (other && this.deps.canMove(other.drawn)) starts.set(each, { x: other.root.x, y: other.root.y });
    }
    this.dragging = {
      id, grabX: world.x - view.root.x, grabY: world.y - view.root.y, starts, moved: false, selectsOnRelease, deselectsOnRelease: leaves,
    };
    for (const each of starts.keys()) this.remoteDrags.delete(each);
    view.root.cursor = 'grabbing';
    // Los que se llevan van por encima de los demás.
    for (const each of starts.keys()) this.container.addChild(this.views.get(each)!.root);
  }

  private moveDrag(id: string, event: FederatedPointerEvent): void {
    const drag = this.dragging;
    if (drag?.id !== id) return;
    const view = this.views.get(id);
    const start = drag.starts.get(id);
    if (!view || !start) return;
    const world = this.deps.viewport.toWorld(event.global);
    const x = world.x - drag.grabX;
    const y = world.y - drag.grabY;
    if (!drag.moved) {
      const scale = this.deps.viewport.scale.x || 1;
      if (Math.hypot(x - start.x, y - start.y) * scale < DRAG_THRESHOLD_PX) return;
      drag.moved = true;
    }
    const dx = x - start.x;
    const dy = y - start.y;
    for (const [each, from] of drag.starts) {
      const other = this.views.get(each);
      if (!other) continue;
      other.root.position.set(from.x + dx, from.y + dy);
      other.target = { x: from.x + dx, y: from.y + dy };
      this.deps.onDrag(each, from.x + dx, from.y + dy);
    }
  }

  private endDrag(id: string): void {
    const drag = this.dragging;
    if (drag?.id !== id) return;
    this.dragging = null;
    this.deps.viewport.plugins.resume('drag');
    const view = this.views.get(id);
    if (view) view.root.cursor = this.deps.canMove(view.drawn) ? 'grab' : 'default';
    if (!drag.moved) {
      // Un clic: elige el token, o lo saca de lo elegido (Atlas, al soltar).
      const selection = this.deps.selection;
      if (drag.selectsOnRelease) selection?.set([id]);
      else if (drag.deselectsOnRelease) selection?.set(selection.ids().filter((each) => each !== id));
      for (const [each, from] of drag.starts) {
        const other = this.views.get(each);
        if (other) other.target = { ...from };
      }
      return;
    }
    for (const each of drag.starts.keys()) {
      const other = this.views.get(each);
      if (!other) continue;
      const snapped = this.deps.snap({ x: other.root.x, y: other.root.y }, other.drawn.size);
      other.target = snapped;
      this.deps.store.getState().moveToken(each, snapped.x, snapped.y);
      this.deps.onDrop(each, snapped.x, snapped.y);
    }
  }

  /** Cada cuadro, los tokens que no están en su lugar se acercan a él. */
  private readonly follow = (ticker: Ticker): void => {
    const share = 1 - Math.exp(-ticker.deltaMS / FOLLOW_TIME_CONSTANT_MS);
    for (const [id, view] of this.views) {
      if (this.dragging?.moved && this.dragging.starts.has(id)) continue;
      const dx = view.target.x - view.root.x;
      const dy = view.target.y - view.root.y;
      if (dx === 0 && dy === 0) continue;
      if (Math.hypot(dx, dy) < SETTLE_DISTANCE) view.root.position.set(view.target.x, view.target.y);
      else view.root.position.set(view.root.x + dx * share, view.root.y + dy * share);
    }
  };
}
