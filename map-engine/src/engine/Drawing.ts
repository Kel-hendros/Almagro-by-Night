import type { Container, FederatedPointerEvent } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import type { GridSystem } from '../atlas/grid/GridSystem';
import { MAP_LAYER_Z } from '../atlas/pixi/mapLayerOrder';
import { AnnotationsRenderer } from '../atlas/pixi/annotations/AnnotationsRenderer';
import type { AnnotationSelectionHost } from '../atlas/pixi/SelectionManager';
import { isHandled, markHandled, resetHandled } from '../atlas/pixi/utils/handledEvents';
import { isPrimaryPress } from '../atlas/pixi/utils/pointerButtons';
import type { AtlasStore } from './atlasStore';

export interface DrawingDeps {
  viewport: Viewport;
  /** Nuestra escena como el estado de Atlas: de ahí leen y ahí escriben los dibujos y textos. */
  atlas: AtlasStore;
  grid: GridSystem;
  /** El tamaño del mapa: una celda pintada termina en su borde. */
  bounds(): { width: number; height: number } | null;
  /** Si quien mira puede editar la escena: solo él dibuja, elige y cambia dibujos. */
  canEdit(): boolean;
  /** Quien mira lo hace como jugador: no ve lo que el narrador dibujó solo para él. */
  playerView(): boolean;
  /** El token que hay en un punto del mapa, o ninguno. */
  tokenAt(x: number, y: number): string | null;
  requestRender(): void;
}

interface Point { x: number; y: number }

/** El puntero cayó sobre un token. */
function onToken(event: FederatedPointerEvent): boolean {
  for (let node: Container | null | undefined = event.target as Container | null; node; node = node.parent) {
    if (node.label === 'tokenContainer') return true;
  }
  return false;
}

/**
 * Los dibujos y textos del mapa y el lápiz que los hace: el director de Atlas (`AnnotationsRenderer`),
 * traído entero. Él dibuja lo que hay en la escena, escucha los gestos del lápiz y escribe lo que
 * hacen; acá se le da lo que en Atlas le da `PixiRendererOrchestrator`, y se le reparte el puntero
 * para elegir, mover y cambiar lo dibujado, como hace `MAP_POINTER_ROWS` de Atlas (que no se puede
 * traer: arrastra toda su aplicación):
 *
 * - Las manijas de lo elegido toman el clic con cualquier herramienta que las muestre.
 * - Un dibujo o un texto toma el clic con Mover y con el lápiz; un token lo toma antes.
 * - Lo elegido junto con un token sigue al arrastre del token.
 *
 * En Atlas las capas se ordenan por su `zIndex`; acá van en el orden en que se agregan, así que
 * cada una se pone donde su `zIndex` la pide (`place`).
 */
export class Drawing {
  private readonly annotations: AnnotationsRenderer;
  private readonly audienceListeners = new Set<() => void>();

  constructor(private readonly deps: DrawingDeps) {
    const { viewport, atlas } = deps;
    // Antes que nadie más escuche el puntero en el mapa (el recuadro que elige, los gestos del lápiz): un clic que acá se toma ya no es de ellos.
    viewport.on('pointerdown', this.onPress);
    this.annotations = new AnnotationsRenderer({
      viewport,
      store: atlas.store,
      grid: () => deps.grid.getOptions(),
      mapRect: () => {
        const bounds = deps.bounds();
        return bounds && { x: 0, y: 0, ...bounds };
      },
      audience: {
        showsPlayers: deps.playerView,
        onChange: (listener) => {
          this.audienceListeners.add(listener);
          return () => this.audienceListeners.delete(listener);
        },
      },
      requestRender: deps.requestRender,
    });
  }

  /**
   * Pone las capas donde las pide Atlas (`MAP_LAYER_Z`). El mapa ordena sus capas por `zIndex` y, a
   * igual número, por el orden en que están. Lo dibujado sobre el mapa va con el número de Atlas:
   * encima de la imagen, que toma el suyo, y debajo de la cuadrícula y los tokens. Lo demás va al
   * lado de capas que acá no tienen número, así que toma el de su vecina y se pone junto a ella: lo
   * dibujado arriba, sobre los tokens y debajo de la iluminación, que lo ilumina como al piso; y
   * las marcas del lápiz (manijas, la goma), sobre la iluminación y debajo de la niebla.
   */
  place(layers: { map: Container; lighting: Container; fog: Container }): void {
    const { viewport } = this.deps;
    const { layer, chrome } = this.annotations;
    layers.map.zIndex = MAP_LAYER_Z.mapImage;
    const before = (child: Container, next: Container): void => {
      child.zIndex = next.zIndex;
      viewport.removeChild(child);
      viewport.addChildAt(child, viewport.getChildIndex(next));
    };
    before(layer.layerOf('above', false), layers.lighting);
    before(layer.layerOf('above', true), layers.lighting);
    before(chrome, layers.fog);
  }

  /** Cambió quién mira o qué puede hacer. */
  refresh(): void {
    for (const listener of this.audienceListeners) listener();
  }

  /** Hay un gesto del lápiz en curso, o se está moviendo o cambiando algo dibujado. */
  get busy(): boolean {
    return this.annotations.drawing || this.annotations.reshaping;
  }

  /**
   * El cursor sobre una manija o sobre algo dibujado que un clic tomaría, que además lo marca;
   * null si no hay nada. `alt` dice si Alt está apretada.
   */
  cursorAt(point: Point, alt: boolean): string | null {
    if (!this.works()) return null;
    return this.annotations.pointer.cursorAt(point.x, point.y, () => this.deps.tokenAt(point.x, point.y) !== null, alt);
  }

  /** El puntero salió del mapa, o está sobre algo que toma el clic antes. */
  leave(): void {
    this.annotations.pointer.leave();
  }

  /** Si un clic derecho en el punto pide el menú de lo dibujado. */
  menuAt(point: Point): boolean {
    return this.works() && this.annotations.selecting.pointer.menuAt(point.x, point.y);
  }

  /** El clic derecho se soltó donde empezó: elige lo dibujado ahí y abre su menú. */
  openMenu(point: Point, up: FederatedPointerEvent): boolean {
    return this.annotations.selecting.pointer.openMenu(point.x, point.y, up);
  }

  /** Escape: deja lo que se estaba moviendo o cambiando. Devuelve si había algo. */
  handleEscape(): boolean {
    return this.annotations.selecting.handleEscape();
  }

  /** Suprimir sobre el punto de una línea lo saca. Devuelve si sacó uno. */
  handleDelete(): boolean {
    return this.annotations.selecting.handleDelete();
  }

  /** Lo que la selección del mapa le pregunta a lo dibujado (`setAnnotationHost` de Atlas): qué enmarcan ya sus manijas, y cómo gira con un grupo de tokens. */
  get selectionHost(): AnnotationSelectionHost {
    return {
      framedIds: () => this.annotations.selecting.framedIds,
      turnAlong: (ids) => this.annotations.selecting.turnAlong(ids),
    };
  }

  /** El mapa dejó de ser lo que se mira: lo que se estaba dibujando se suelta y lo que se estaba escribiendo queda escrito. */
  leaveMap(): void {
    this.annotations.leave();
  }

  destroy(): void {
    this.deps.viewport.off('pointerdown', this.onPress);
    this.annotations.destroy();
    this.audienceListeners.clear();
  }

  /** Lo dibujado se elige y se cambia en la vista del narrador. */
  private works(): boolean {
    return this.deps.canEdit() && !this.deps.playerView();
  }

  private readonly onPress = (event: FederatedPointerEvent): void => {
    // Pixi vuelve a usar sus eventos: lo que se tomó en el clic anterior se olvida primero.
    resetHandled(event);
    if (!isPrimaryPress(event) || !this.works()) return;
    const { x, y } = this.deps.viewport.toWorld(event.global);
    const { pointer } = this.annotations.selecting;
    if (pointer.gripDown(x, y, event)) {
      markHandled(event);
      return;
    }
    const state = this.deps.atlas.store.getState();
    if (state.activeTool !== 'move' && state.activeTool !== 'draw') return;
    if (onToken(event)) {
      // Lo dibujado que está elegido junto con el token sigue a su arrastre; con Mayús el token gira y nada se mueve.
      const token = this.deps.tokenAt(x, y);
      if (token && !event.shiftKey && state.selectedIds.includes(token)) pointer.dragAlong(event);
      return;
    }
    if (pointer.pointerDown(x, y, event)) markHandled(event);
  };
}

/** Un clic que lo dibujado ya tomó: las demás herramientas lo dejan pasar. */
export function takenByDrawing(event: FederatedPointerEvent): boolean {
  return isHandled(event);
}
