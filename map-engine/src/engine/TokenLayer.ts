import { circleBox } from './portraitFrames';
import { CanvasSource, Circle, Container, Sprite, Graphics, Text, Texture, type FederatedPointerEvent, type Ticker } from 'pixi.js';
import { AnimatedPortrait, ARM, ARM_SHEET } from './animatedPortrait';
import { flightShadow, TokenFlight } from './tokenFlight';
import { blockingWalls, containsPoint, decorBox, decorHitArea, holdDecor, isDecor } from './decor';
import type { Viewport } from 'pixi-viewport';
import type { MapSize } from '../atlas/online/movement/movementWalls';
import { dragPosition, dropPosition, movementLimits } from './tokenMovement';
import type { GridSystem } from '../atlas/grid/GridSystem';
import type { MeasurementSettings } from '../atlas/grid/measurementFormat';
import { heightChipText } from '../atlas/measure/tokenHeight';
import { HeightChip } from '../atlas/pixi/token-renderer/HeightChip';
import { facingMark } from '../atlas/pixi/tokenPlacement/facingMark';
import { facingTowards, handCentre } from '../atlas/pixi/tokenPlacement/placementLayout';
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
import type { MapToken, SceneStore, TokenPosition } from './sceneStore';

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
  canEdit(): boolean;
  /** Si en ese punto hay un POI que respondería al clic (se dibuja sobre las fichas). */
  pinAt?(x: number, y: number): boolean;
  snapOnDrop(): boolean;
  bounds(): MapSize | null;
  /** Si quien mira puede mover este token. */
  canMove(token: MapToken): boolean;
  /** El token se está arrastrando acá y va por `x`, `y`. */
  limitDrag?(id: string, point: { x: number; y: number }): { at: { x: number; y: number }; drop: { x: number; y: number } } | undefined;
  onDrag(id: string, x: number, y: number): void;
  /** El token se soltó acá y quedó en `x`, `y`. */
  onDrop(id: string, x: number, y: number): void;
  onCancelDrag(id: string): void;
  /**
   * La regla que mide el arrastre de un token (`DragRuler` de Atlas): empieza donde estaba el que
   * se agarró, sigue adonde se lo lleva y se va al soltarlo.
   */
  ruler?: { begin(tokenId: string, origin: { x: number; y: number }): void; update(position: { x: number; y: number }): void; end(): void };
  /**
   * La selección de Atlas (`selectedIds`), cuando quien mira puede elegir tokens: un clic elige,
   * Mayús o "Seleccionar más" (`more`) suma o saca, y arrastrar uno elegido lleva a todo el grupo.
   */
  selection?: TokenSelection;
  /** Algún token se dibuja ahora en otro lugar o con otro tamaño: lo que lo enmarca (lo elegido) tiene que seguirlo. */
  onShownChange?(): void;
  /** Cómo mide distancias la escena: con eso se escribe la altura de un token. */
  measurement(): MeasurementSettings;
  /** Girar tokens con Mayús y arrastrar: lo tiene quien edita la escena. */
  turning?: TokenTurning;
}

export interface TokenTurning {
  allowed(): boolean;
  /** Si el giro es libre o de a 15° (el imán de la selección; `alt` hace lo contrario). */
  free(alt: boolean): boolean;
  /** El color de la marca que muestra hacia dónde miran. */
  accent(): number;
  /** El giro terminó: esos tokens quedaron mirando hacia `rotation` (grados). */
  done(ids: string[], rotation: number): void;
}

/** Un giro en curso (`TokenTurnDrag` de Atlas): todos miran hacia el puntero desde el medio del grupo, y ninguno se mueve. */
interface Turn {
  centre: { x: number; y: number };
  /** Hacia dónde miraba cada uno antes. */
  before: Map<string, number | undefined>;
  marks: Graphics[];
  facing: number | null;
}

export interface TokenSelection {
  ids(): readonly string[];
  set(ids: string[]): void;
  /** Si un clic suma a lo elegido en vez de reemplazarlo (`picksMore` de Atlas). */
  more(event: { shiftKey: boolean }): boolean;
}

/** Un arrastre de tokens con el puntero, como lo lleva Atlas (`InteractionController`). */
interface Drag {
  /** El token apretado: es el que sigue el puntero. */
  id: string;
  /** Pixi escucha el documento incluso con el puntero capturado en la otra cámara. */
  projected: boolean;
  grabX: number;
  grabY: number;
  /** Los que se llevan juntos, y dónde estaba cada uno al empezar. */
  starts: Map<string, { x: number; y: number }>;
  moved: boolean;
  limitedDrop?: { x: number; y: number } | undefined;
  /** Un clic en el lugar elige el token, o lo saca de lo elegido. */
  selectsOnRelease: boolean;
  deselectsOnRelease: boolean;
  /** Se apretó con Mayús: arrastrar gira los tokens en vez de moverlos. */
  turns: boolean;
  turn?: Turn;
}

/** Cuánto (en píxeles de la pantalla) tiene que correrse el puntero para que el clic sea un arrastre. */
const DRAG_THRESHOLD_PX = 3;

interface TokenView {
  root: Container;
  /** Posición del pie durante arrastres y ajustes. El retrato puede estar por encima. */
  ground: { x: number; y: number };
  flight?: TokenFlight;
  drawn: MapToken;
  drawnGridSize: number;
  /** El token como lo arma Atlas: retrato en disco, vidrio y anillo. */
  group: TokenGroupContainer | null;
  /** Cada dibujo pisa al anterior: uno que termina tarde se descarta. */
  drawing: number;
  /** A dónde va el token cuando no está donde debe: lo que dice el estado, o un arrastre ajeno. */
  target: { x: number; y: number };
  /** El cartel de su altura, si no está en el piso. */
  chip?: HeightChip;
  animation?: AnimatedPortrait;
  cropped?: Texture;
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

/** Una ficha que se percibe sin verse: gris, para no decir de quién es. */
const SENSED_RING = '#9a9a9a';
const SENSED_FILL = '#4a4a4a';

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
  readonly container = new Container({ label: 'tokenContainer', sortableChildren: true });
  private readonly views = new Map<string, TokenView>();
  private readonly unsubscribe: () => void;
  private dragging: Drag | null = null;
  /** Tokens que otro está arrastrando: siguen su puntero y no la posición guardada. */
  private readonly remoteDrags = new Set<string>();
  private readonly factory: SpriteFactory;
  /** Retratos por dirección: la textura, o null si no se pudo cargar. */
  private readonly portraits = new Map<string, Texture | null>();
  private medallions = false;

  /** El medallón 3D reemplaza el retrato plano. Atlas conserva los eventos y carteles. */
  useMedallions(on: boolean): void {
    this.medallions = on;
    for (const view of this.views.values()) this.syncPortrait(view);
    this.deps.requestRender();
  }

  private syncPortrait(view: TokenView): void {
    const group = view.group;
    if (!group) return;
    for (const part of group.children) {
      if (['tokenRing','tokenRingShadow','glassOverlay','tokenArtDisc','tokenSprite'].includes(part.label)) {
        part.renderable = !this.medallions;
      }
    }
    const radius = getTokenRingOuterDiameter(group.tokenSize, group.strokeWidth) / 2;
    view.root.hitArea = new Circle(0, 0, radius);
    const plate = view.root.getChildByLabel('nameplate');
    if (plate) plate.y = this.medallions ? radius + NAMEPLATE_HEIGHT * plate.scale.y : group.tokenSize / 2;
    this.placeChip(view);
  }

  private readonly portraitLoads = new Set<string>();
  private readonly initialsArts = new Map<string, Texture>();
  private destroyed = false;
  private hidden: ReadonlySet<string> = new Set();
  private sensed: ReadonlySet<string> = new Set();
  private plainArt?: Texture;
  private readonly hiddenIcon = new HiddenTokenIcon();
  /** El zoom con que se pusieron los carteles de altura: tienen un tamaño fijo en la pantalla. */
  private chipZoom = 0;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private elapsed = 0;
  private flying: ReadonlySet<string> = new Set();
  private shadowTexture?: Texture;

  setFlyingTokens(ids: ReadonlySet<string>): void {
    this.flying = ids;
  }

  constructor(private readonly deps: TokenLayerDeps) {
    this.factory = new SpriteFactory(deps.grid);
    // El anillo es una imagen: hasta que carga, Atlas dibuja uno liso.
    this.factory.setTokenRingTextureReadyCallback(() => {
      for (const view of this.views.values()) {
        if (view.group) {
          this.factory.createTokenRing(view.group, hexColor(view.drawn.color));
          if (this.medallions) this.syncPortrait(view);
        }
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
    holdDecor(this.deps.store, id, view.target);
  }

  /** El arrastre ajeno de `id` terminó: el token vuelve a seguir la posición guardada. */
  endRemoteDrag(id: string): void {
    this.remoteDrags.delete(id);
    if (this.dragging?.starts.has(id)) return;
    const view = this.views.get(id);
    const token = this.deps.store.getState().tokens[id];
    holdDecor(this.deps.store, id, null);
    if (view && token) view.target = { x: token.x, y: token.y };
  }

  /** Si los tokens responden al puntero; no mientras el narrador edita la escena. */
  setInteractive(on: boolean): void {
    this.container.eventMode = on ? 'passive' : 'none';
  }

  /**
   * Los tokens de `ids` se perciben sin verse (por tacto): se dibujan como una ficha lisa, sin
   * imagen, iniciales, color propio, nombre ni cartel de altura.
   */
  setSensed(ids: ReadonlySet<string>): void {
    const before = this.sensed;
    this.sensed = ids;
    for (const [id, view] of this.views) {
      if (before.has(id) !== ids.has(id)) this.draw(view, view.drawn, view.drawnGridSize);
    }
    this.deps.requestRender();
  }

  isSensed(id: string): boolean {
    return this.sensed.has(id);
  }

  /** Los tokens de `ids` no se muestran: quien mira no los ve. */
  setHidden(ids: ReadonlySet<string>): void {
    this.hidden = ids;
    for (const [id, view] of this.views) {
      view.root.visible = !ids.has(id);
      if (view.flight) view.flight.shadow.visible = view.root.visible;
    }
    this.deps.requestRender();
  }

  /** Misma posición y anillo que se ven al arrastrar, sujetos a la visión de esta cámara. */
  visibleToken(id: string): { x: number; y: number; radius: number; lift: number } | null {
    const view = this.views.get(id);
    if (!view?.root.visible || !view.group || isDecor(view.drawn)) return null;
    const { x, y } = view.root;
    const radius = getTokenRingOuterDiameter(view.group.tokenSize, view.group.strokeWidth) / 2;
    return { x, y, radius: radius, lift: view.flight?.lift ?? 0 };
  }

  /** El dibujo de cada token, por id: lo que la selección de Atlas mira y enmarca. */
  containers(): Record<string, Container> {
    return Object.fromEntries([...this.views].filter(([, view]) => !isDecor(view.drawn)).map(([id, view]) => [id, view.root]));
  }

  /** El token dibujado en `x`, `y` (el de más arriba), o null. */
  hitTest(x: number, y: number): string | null {
    const cell = this.deps.store.getState().grid.size;
    const views = [...this.views.values()].sort((a, b) => this.container.getChildIndex(b.root) - this.container.getChildIndex(a.root));
    for (const view of views) {
      if (!view.root.visible || isDecor(view.drawn)) continue;
      const { radius } = tokenBounds({ x: view.root.x, y: view.root.y, size: view.drawn.size }, cell);
      if (Math.hypot(x - view.root.x, y - view.root.y) <= radius) return view.drawn.id;
    }
    return null;
  }

  decorAt(x: number, y: number): string | null {
    const cell = this.deps.store.getState().grid.size;
    const views = [...this.views.values()].reverse().sort((a,b) => b.root.zIndex - a.root.zIndex);
    for (const { drawn, root } of views) {
      if (root.visible && isDecor(drawn) && containsPoint(drawn, cell, x, y, root)) return drawn.id;
    }
    return null;
  }

  private permissions(view: TokenView, token: MapToken): void {
    const movable = this.deps.canMove(token);
    // Si se desvincula el seguidor durante un arrastre, no enviar el destino.
    const drag = this.dragging;
    if (!movable && drag?.id === token.id && !this.deps.canEdit()) {
      this.dragging = null;
      this.deps.viewport.plugins.resume('drag');
      this.deps.ruler?.end();
      view.target = { x: token.x, y: token.y };
      this.place(view, token.x, token.y);
      if (drag.moved) {
        this.deps.onDrag(token.id, token.x, token.y);
        this.deps.onCancelDrag(token.id);
        this.deps.onShownChange?.();
      }
      this.deps.requestRender();
    }
    view.root.cursor = movable ? 'grab' : 'default';
    view.root.eventMode = isDecor(token) && !movable ? 'none' : 'static';
  }

  /** Vuelve a leer `canMove` para cada token. */
  refreshPermissions(): void {
    for (const view of this.views.values()) this.permissions(view, view.drawn);
  }

  destroy(): void {
    this.destroyed = true;
    this.unsubscribe();
    this.factory.setTokenRingTextureReadyCallback(undefined);
    this.deps.ticker.remove(this.follow);
    for (const view of this.views.values()) this.clearView(view);
    this.hiddenIcon.destroy();
    if (this.shadowTexture && this.shadowTexture !== Texture.EMPTY) this.shadowTexture.destroy(true);
    this.container.destroy({ children: true });
    this.views.clear();
    for (const texture of this.initialsArts.values()) texture.destroy(true);
    this.plainArt?.destroy(true);
    for (const [url, texture] of this.portraits) if (texture) void unloadAsset(url === ARM ? ARM_SHEET : url);
  }

  private sync(): void {
    const { tokens, grid } = this.deps.store.getState();
    const gridSize = grid.size;
    for (const [id, view] of this.views) {
      if (id in tokens) continue;
      this.clearView(view);
      view.flight?.shadow.destroy();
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
      const oldFrame = view.drawn.portraitFrames?.circle, nextFrame = token.portraitFrames?.circle;
      const sameLook = view.drawn.resource === token.resource && view.drawn.name === token.name && view.drawn.size === token.size
        && oldFrame?.x === nextFrame?.x && oldFrame?.y === nextFrame?.y && oldFrame?.zoom === nextFrame?.zoom
        && view.drawn.color === token.color && view.drawn.imageUrl === token.imageUrl && view.drawnGridSize === gridSize
        && !view.drawn.hidden === !token.hidden && !view.drawn.showNameplate === !token.showNameplate;
      if (!sameLook) this.draw(view, token, gridSize);
      else if (view.drawn.rotation !== token.rotation || view.drawn.elevation !== token.elevation) this.dress(view, token);
      // Un cambio de luz, de atributos o de otra ficha no confirma ni cancela
      // el recorrido propuesto. Al rechazarlo, endRemoteDrag restaura el origen.
      const moved = view.drawn.x !== token.x || view.drawn.y !== token.y;
      view.drawn = token;
      if (moved && !this.remoteDrags.has(token.id) && !this.dragging?.starts.has(token.id)) view.target = { x: token.x, y: token.y };
    }
  }

  private createView(token: MapToken, gridSize: number): TokenView {
    const root = new Container();
    root.position.set(token.x, token.y);
    root.on('pointerdown', (event) => this.startDrag(token.id, event));
    root.on('globalpointermove', (event) => this.moveDrag(token.id, event));
    const release = () => { if (!this.dragging?.projected) this.endDrag(token.id); };
    root.on('pointerup', release);
    root.on('pointerupoutside', release);
    const view: TokenView = { root, drawn: token, drawnGridSize: gridSize, ground: { x: token.x, y: token.y }, target: { x: token.x, y: token.y }, group: null, drawing: 0 };
    this.draw(view, token, gridSize);
    this.container.addChild(root);
    return view;
  }

  private draw(view: TokenView, token: MapToken, gridSize: number): void {
    const drawing = ++view.drawing;
    view.drawnGridSize = gridSize;
    this.permissions(view, token);
    if (isDecor(token)) {
      this.clearView(view);
      const { width, height, angle } = decorBox(token, gridSize);
      const sprite = new Sprite(this.artOf(token));
      sprite.label = 'decor-art';
      sprite.anchor.set(0.5);
      sprite.width = width;
      sprite.height = height;
      sprite.alpha = token.hidden ? HIDDEN_TOKEN_ALPHA : 1;
      sprite.eventMode = 'none';
      view.root.addChild(sprite);
      view.root.hitArea = decorHitArea(token, gridSize);
      view.root.rotation = angle;
      // Mantener las piezas sobre sus muebles aun si se recarga la mesa en otro orden.
      view.root.zIndex = -1 + Math.atan(token.resource.layer ?? 0) / Math.PI;
      this.deps.requestRender();
      return;
    }
    const entity: TokenEntity = {
      showRing: !(token.resource?.kind === 'archetype' && token.resource.summonType === 'tentacle'),
      kind: 'token', id: token.id, x: 0, y: 0, size: token.size, imagePath: token.imageUrl ?? '', ringColor: hexColor(token.color),
    };
    const plain = this.sensed.has(token.id);
    if (plain) entity.ringColor = SENSED_RING;
    const art = plain ? this.plain() : this.artOf(token);
    const animation = !plain && token.imageUrl === ARM && this.portraits.get(ARM) === art
      ? new AnimatedPortrait(art, token.id) : null;
    let cropped: Texture | undefined;
    const frame = token.portraitFrames?.circle;
    if (!plain && !animation && frame && token.imageUrl && this.portraits.get(token.imageUrl) === art) {
      const { x, y, width: side } = circleBox(art.width, art.height, frame);
      const size = Math.min(768, Math.ceil(side));
      const target = textureCanvas(size, size);
      if (target) {
        target.context.drawImage(art.source.resource, x-side/2, y-side/2, side, side, 0, 0, size, size);
        cropped = new Texture({ source: new CanvasSource({ resource: target.canvas, autoGenerateMipmaps: true }) });
      }
    }
    const texture = animation?.texture ?? cropped ?? art;
    void this.factory.createTokenSprite(entity, texture, heldArt(texture)).then((group) => {
      if (this.destroyed || drawing !== view.drawing || view.root.destroyed) {
        this.factory.destroyTokenSprite(group);
        animation?.texture.destroy(false);
        cropped?.destroy(true);
        return;
      }
      this.clearView(view);
      view.group = group;
      if (animation) view.animation = animation;
      if (cropped) view.cropped = cropped;
      view.root.addChild(group);
      // Un token oculto lo ve solo el narrador: a medias y con el ojo tachado, como en Atlas.
      group.alpha = token.hidden ? HIDDEN_TOKEN_ALPHA : 1;
      this.hiddenIcon.update(group, !!token.hidden);
      if (!plain && token.showNameplate && token.name.trim()) view.root.addChild(nameplate(token.name.trim(), group.tokenSize));
      // El grupo de Atlas no atiende al puntero: el token se agarra de todo su círculo, anillo incluido.
      this.syncPortrait(view);
      this.dress(view, view.drawn);
      this.deps.onShownChange?.();
    });
  }

  /** Lo que cambia sin dibujar el token de nuevo: hacia dónde está girado y el cartel de su altura. */
  private dress(view: TokenView, token: MapToken): void {
    if (isDecor(token)) {
      view.root.rotation = decorBox(token, view.drawnGridSize).angle;
      this.deps.requestRender();
      return;
    }
    const { group } = view;
    if (!group) return;
    // Gira el arte y el anillo, no el token: su nombre y su cartel quedan derechos (`updateTokenRotation` de Atlas).
    this.factory.updateTokenRotation(group, token.rotation ?? 0);
    const text = this.sensed.has(token.id) ? '' : heightChipText(token, this.deps.measurement());
    if (text) {
      view.chip ??= new HeightChip();
      if (!view.chip.view.parent) view.root.addChild(view.chip.view);
      view.chip.write(text);
      view.chip.view.visible = true;
      this.placeChip(view);
    } else if (view.chip) {
      view.chip.write('');
      view.chip.view.visible = false;
    }
    this.deps.requestRender();
  }

  /** El cartel de la altura va sobre el anillo, del mismo tamaño en la pantalla con cualquier zoom. */
  private placeChip(view: TokenView): void {
    if (!view.chip || !view.group) return;
    const zoom = this.deps.viewport.scale.x || 1;
    view.chip.place(getTokenRingOuterDiameter(view.group.tokenSize, view.group.strokeWidth) / 2, 1 / zoom, 0);
  }

  private clearView(view: TokenView): void {
    view.root.getChildByLabel('decor-art')?.destroy();
    view.root.getChildByLabel('nameplate')?.destroy({ children: true });
    view.chip?.destroy();
    delete view.chip;
    if (!view.group) return;
    this.factory.destroyTokenSprite(view.group);
    view.group = null;
    view.animation?.texture.destroy(false);
    delete view.animation;
    view.cropped?.destroy(true);
    delete view.cropped;
  }

  /** El arte de una ficha que solo se percibe: un disco liso. */
  private plain(): Texture {
    if (!this.plainArt) {
      const drawn = textureCanvas(8, 8);
      if (!drawn) return Texture.WHITE;
      drawn.context.fillStyle = SENSED_FILL;
      drawn.context.fillRect(0, 0, 8, 8);
      this.plainArt = new Texture({ source: new CanvasSource({ resource: drawn.canvas }) });
    }
    return this.plainArt;
  }

  /** El retrato del token si ya cargó; si no, sus iniciales, y el retrato se pide. */
  private artOf(token: MapToken): Texture {
    const url = token.imageUrl;
    const portrait = url ? this.portraits.get(url) : null;
    if (portrait) return portrait;
    if (url && !this.portraits.has(url)) {
      if (!this.portraitLoads.has(url)) this.loadPortrait(url);
      if (isDecor(token)) return Texture.EMPTY;
    }
    // El número del arquetipo tiene su propia insignia en la mesa.
    const name = token.resource?.kind === 'archetype' ? token.name.replace(/\s+[1-9]\d{0,2}$/, '') : token.name;
    const key = token.color + '|' + initials(name);
    let art = this.initialsArts.get(key);
    if (!art) {
      art = initialsArt(name, token.color);
      this.initialsArts.set(key, art);
    }
    return art;
  }

  private loadPortrait(url: string): void {
    this.portraitLoads.add(url);
    const src = url === ARM ? ARM_SHEET : url;
    loadAsset<Texture>({ src, parser: 'texture', data: { autoGenerateMipmaps: true, scaleMode: 'linear' } })
      .then((texture) => (texture instanceof Texture ? texture : null), () => null)
      .then((texture) => {
        this.portraitLoads.delete(url);
        if (this.destroyed) {
          if (texture) void unloadAsset(src);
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
    if (event.button !== 0 || this.dragging || !view || !this.deps.canMove(view.drawn)) return;
    // Un POI se dibuja encima de la ficha: si el clic cae en él, es para el POI.
    const at = this.deps.viewport.toWorld(event.global);
    if (this.deps.pinAt?.(at.x, at.y)) return;
    event.stopPropagation();
    this.beginDrag(id, view, this.deps.viewport.toWorld(event.global), event, false);
  }

  /** El arrastre en perspectiva parte de la base de la ficha, aunque se agarre por la cara. */
  grabProjected(id: string, event: PointerEvent) {
    const view = this.views.get(id);
    if (event.button !== 0 || this.dragging || !view?.root.visible || !this.deps.canMove(view.drawn)) return;
    const origin = this.deps.canEdit() ? view.ground : view.drawn;
    this.beginDrag(id, view, origin, event, true);
    return {
      move: (point: { x: number; y: number }, alt: boolean) => this.moveTo(id, point, alt),
      release: () => this.endDrag(id),
      cancel: () => this.cancelDrag(id),
    };
  }

  private beginDrag(id: string, view: TokenView, world: { x: number; y: number }, event: { shiftKey: boolean }, projected: boolean): void {
    this.deps.viewport.plugins.pause('drag');
    // Qué se lleva y qué pasa con lo elegido, como en Atlas (`prepareInteraction`).
    const decor = isDecor(view.drawn);
    if (decor) this.deps.selection?.set([]);
    const selection = decor ? undefined : this.deps.selection;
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
    const free = this.deps.canEdit();
    for (const each of ids) {
      const other = this.views.get(each);
      if (!other || !this.deps.canMove(other.drawn)) continue;
      // Si todavía se anima el ajuste anterior, el jugador parte de la posición de la escena.
      const origin = free ? other.ground : other.drawn;
      starts.set(each, { x: origin.x, y: origin.y });
    }
    const grabbed = starts.get(id)!;
    this.dragging = {
      id, projected, grabX: world.x - grabbed.x, grabY: world.y - grabbed.y, starts, moved: false, selectsOnRelease, deselectsOnRelease: leaves,
      // Con Mayús, arrastrar gira lo que se lleva en vez de moverlo (`turnsOnDrag` de Atlas).
      turns: event.shiftKey && !!this.deps.turning?.allowed(),
    };
    for (const each of starts.keys()) this.remoteDrags.delete(each);
    view.root.cursor = 'grabbing';
    // Los que se llevan van por encima de los demás.
    for (const each of starts.keys()) if (each !== id) this.container.addChild(this.views.get(each)!.root);
    if (!decor) this.container.addChild(view.root);
  }

  private moveDrag(id: string, event: FederatedPointerEvent): void {
    if (this.dragging?.id === id && !this.dragging.projected) this.moveTo(id, this.deps.viewport.toWorld(event.global), event.altKey);
  }

  private moveTo(id: string, world: { x: number; y: number }, alt: boolean): void {
    const drag = this.dragging;
    if (drag?.id !== id) return;
    const view = this.views.get(id);
    const start = drag.starts.get(id);
    if (!view || !start) return;
    const x = world.x - drag.grabX;
    const y = world.y - drag.grabY;
    const first = !drag.moved;
    if (first) {
      const scale = this.deps.viewport.scale.x || 1;
      // Sala ya aplicó el umbral en píxeles de su cámara. El zoom cenital no interviene.
      if (!drag.projected && Math.hypot(x - start.x, y - start.y) * scale < DRAG_THRESHOLD_PX) return;
      drag.moved = true;
      if (drag.turns) this.beginTurn(drag);
      else if (!isDecor(view.drawn)) this.deps.ruler?.begin(id, start);
    }
    if (drag.turn) {
      this.turnTo(drag.turn, world, alt);
      return;
    }
    const dx = x - start.x;
    const dy = y - start.y;
    for (const [each, from] of drag.starts) {
      const other = this.views.get(each);
      if (!other) continue;
      // La visión, la regla y el arrastre remoto reciben solo el punto alcanzado.
      const limits = this.movementLimits(other.drawn);
      const target = dragPosition(limits, first ? from : other.target, { x: from.x + dx, y: from.y + dy });
      const limited = !this.deps.canEdit() && each === drag.id ? this.deps.limitDrag?.(each, target) : undefined;
      if (each === drag.id) drag.limitedDrop = limited?.drop;
      const at = limited?.at ?? target;
      this.place(other, at.x, at.y);
      other.target = at;
      holdDecor(this.deps.store, each, at);
      this.deps.onDrag(each, at.x, at.y);
    }
    if (!isDecor(view.drawn)) this.deps.ruler?.update(view.target);
    this.deps.onShownChange?.();
  }

  private movementLimits(token: MapToken) {
    return movementLimits(this.deps.canEdit(), blockingWalls(this.deps.store.getState()), this.deps.bounds(), token);
  }

  private cancelDrag(id: string): void {
    const drag = this.dragging;
    if (drag?.id !== id) return;
    this.dragging = null;
    this.deps.viewport.plugins.resume('drag');
    this.deps.ruler?.end();
    if (drag.turn) {
      for (const mark of drag.turn.marks) mark.destroy();
      for (const [key, rotation] of drag.turn.before) this.deps.store.getState().patchToken(key, { rotation });
    }
    for (const key of drag.starts.keys()) {
      const view = this.views.get(key);
      if (!view) continue;
      const { x, y } = view.drawn;
      view.target = { x, y };
      this.place(view, x, y);
      this.permissions(view, view.drawn);
      if (drag.moved && !drag.turn) {
        this.deps.onDrag(key, x, y);
        this.deps.onCancelDrag(key);
      }
    }
    this.deps.onShownChange?.();
    this.deps.requestRender();
  }

  private endDrag(id: string): void {
    const drag = this.dragging;
    if (drag?.id !== id) return;
    this.dragging = null;
    this.deps.viewport.plugins.resume('drag');
    const view = this.views.get(id);
    if (!isDecor(view?.drawn)) this.deps.ruler?.end();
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
    if (drag.turns) {
      if (drag.turn) this.endTurn(drag.turn);
      return;
    }
    // moveToken dispara sync() de inmediato y restablece los destinos de los demás.
    // Primero resolver el ajuste de todo el grupo, luego publicar una sola vez.
    const positions: TokenPosition[] = [];
    for (const each of drag.starts.keys()) {
      const other = this.views.get(each);
      if (!other) continue;
      const limits = this.movementLimits(other.drawn);
      const snapped = each === drag.id && drag.limitedDrop ? drag.limitedDrop
        : isDecor(other.drawn) || !this.deps.snapOnDrop() ? other.target : dropPosition(limits, other.target, other.drawn.size, this.deps.grid);
      other.target = snapped;
      positions.push({ id: each, x: snapped.x, y: snapped.y });
    }
    // El arrastre limitado es una propuesta de exploración. El retrato puede
    // anticipar el destino, pero la escena solo cambia al confirmar los metros.
    if (!drag.limitedDrop) this.deps.store.getState().moveTokens(positions);
    for (const { id, x, y } of positions) {
      holdDecor(this.deps.store, id, null);
      this.deps.onDrop(id, x, y);
    }
  }

  private beginTurn(drag: Drag): void {
    const { tokens } = this.deps.store.getState();
    const colour = this.deps.turning!.accent();
    const marks: Graphics[] = [];
    for (const [id, at] of drag.starts) {
      const mark = facingMark((this.views.get(id)?.group?.tokenSize ?? this.deps.store.getState().grid.size) / 2, colour);
      mark.position.set(at.x, at.y);
      mark.visible = false;
      this.container.addChild(mark);
      marks.push(mark);
    }
    drag.turn = {
      centre: handCentre([...drag.starts.values()].map((home) => ({ home, size: 1 }))),
      before: new Map([...drag.starts.keys()].map((id) => [id, tokens[id]?.rotation])),
      marks,
      facing: null,
    };
  }

  /** El puntero está en `world`: todos miran hacia ahí, y lo que ven y alumbran los sigue. */
  private turnTo(turn: Turn, world: { x: number; y: number }, alt: boolean): void {
    const facing = facingTowards(turn.centre, world, this.deps.turning!.free(alt));
    if (facing === turn.facing) return;
    turn.facing = facing;
    for (const mark of turn.marks) {
      mark.rotation = (facing * Math.PI) / 180;
      mark.visible = true;
    }
    for (const id of turn.before.keys()) this.deps.store.getState().patchToken(id, { rotation: facing });
    this.deps.requestRender();
  }

  private endTurn(turn: Turn): void {
    for (const mark of turn.marks) mark.destroy();
    this.deps.requestRender();
    if (turn.facing === null) return;
    // Vuelven a como estaban y el giro se hace de una vez: así, si no se puede guardar, quedan como antes.
    for (const [id, rotation] of turn.before) this.deps.store.getState().patchToken(id, { rotation });
    this.deps.turning!.done([...turn.before.keys()], turn.facing);
  }

  private place(view: TokenView, x: number, y: number): void {
    view.ground.x = x;
    view.ground.y = y;
    view.root.position.set(x, y - (view.flight?.lift ?? 0));
    if (view.flight && view.group) view.flight.shadow.position.set(x, y + view.group.tokenSize * 0.4);
  }

  private updateFlight(view: TokenView, flying: boolean, delta: number): boolean {
    const group = view.group;
    if (!group || !view.root.visible) return false;
    if (!view.flight) {
      view.flight = new TokenFlight(this.shadowTexture ??= flightShadow(), view.drawn.id);
      this.container.addChild(view.flight.shadow);
      view.root.zIndex = 1;
    }
    const before = view.flight.lift;
    const radius = getTokenRingOuterDiameter(group.tokenSize, group.strokeWidth) / 2;
    const { x, y } = view.ground;
    const viewport = this.deps.viewport;
    if (flying && (x + radius < viewport.left || x - radius > viewport.right ||
        y + radius < viewport.top || y - 2 * radius > viewport.bottom)) {
      view.flight.shadow.visible = false;
      return false;
    }
    view.flight.shadow.visible = true;
    view.flight.advance(flying, this.elapsed, delta, this.reducedMotion.matches, radius, group.alpha);
    if (!flying && view.flight.lift === 0) {
      view.flight.shadow.destroy();
      delete view.flight;
      view.root.zIndex = 0;
    }
    if (before === view.flight?.lift) return false;
    this.place(view, x, y);
    return true;
  }

  /** Cada cuadro, los tokens que no están en su lugar se acercan a él. */
  private readonly follow = (ticker: Ticker): void => {
    const zoom = this.deps.viewport.scale.x;
    if (zoom !== this.chipZoom) {
      this.chipZoom = zoom;
      for (const view of this.views.values()) this.placeChip(view);
    }
    const share = 1 - Math.exp(-ticker.deltaMS / FOLLOW_TIME_CONSTANT_MS);
    let moved = false, animated = false;
    if (!this.reducedMotion.matches) this.elapsed += ticker.deltaMS;
    for (const [id, view] of this.views) {
      if (view.root.visible && view.animation?.advance(this.elapsed)) animated = true;
      const flying = this.flying.has(id);
      if ((view.flight || flying) && this.updateFlight(view, flying, ticker.deltaMS)) {
        animated = true;
        if (this.deps.selection?.ids().includes(id)) moved = true;
      }
      if (this.dragging?.moved && this.dragging.starts.has(id)) continue;
      const dx = view.target.x - view.ground.x;
      const dy = view.target.y - view.ground.y;
      if (dx === 0 && dy === 0) continue;
      if (isDecor(view.drawn) || Math.hypot(dx, dy) < SETTLE_DISTANCE) this.place(view, view.target.x, view.target.y);
      else this.place(view, view.ground.x + dx * share, view.ground.y + dy * share);
      moved = true;
    }
    if (animated) this.deps.requestRender();
    if (moved) this.deps.onShownChange?.();
  };
}
