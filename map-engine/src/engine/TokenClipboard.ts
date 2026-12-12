import { runHistoryTransaction } from '../atlas/stores/history';
import { showNotice } from '../atlas/ui/notice';
import { duplicateLights } from './duplicateLight';
import type { Viewport } from 'pixi-viewport';
import { readMapClipboard, writeMapClipboard } from '../atlas/clipboard/mapClipboard';
import { collectMapObjects, countMapObjects, type MapObjectContent, type Point } from '../atlas/clipboard/mapObjectContent';
import { duplicateStep, pasteOffset, placeMapObjects } from '../atlas/clipboard/mapObjectPlacement';
import type { AtlasStore } from './atlasStore';
import type { MapToken, SceneStore, TokenCopy } from './sceneStore';

/**
 * Lo copiado como lo lleva Atlas (dónde está cada token y qué imagen tiene) no dice todo lo que
 * un token tiene acá (su nombre, su color, su ficha): eso va al lado, por id.
 */
const copied = new WeakMap<MapObjectContent, ReadonlyMap<string, MapToken>>();

export interface TokenClipboardDeps {
  atlas: AtlasStore;
  store: SceneStore;
  viewport: Viewport;
  canvas: HTMLCanvasElement;
  bounds(): { width: number; height: number } | null;
  /** Si quien mira puede editar la escena: un jugador no copia ni pega. */
  canEdit(): boolean;
  /** Suma las copias a la escena, en su orden, y devuelve sus ids. */
  add(tokens: TokenCopy[]): Promise<string[]>;
  /** No se pudieron sumar las copias. */
  failed(error: unknown): void;
}

/**
 * Copiar, cortar, pegar y duplicar tokens y luces, con las piezas de Atlas (`clipboard/`): qué se copia,
 * dónde cae cada copia y cómo se corren para no quedar una encima de otra. Hace lo que
 * `mapClipboardActions.ts` y `useMapClipboardHotkeys.ts`, que leen el estado entero de Atlas.
 * Lo copiado queda en memoria y vale de una escena a otra.
 */
export class TokenClipboard {
  /** Por dónde anda el puntero sobre la ventana: ahí cae lo pegado si está sobre el mapa. */
  private pointer: Point | null = null;
  private destroyed = false;

  constructor(private readonly deps: TokenClipboardDeps) {
    window.addEventListener('pointermove', this.track, { passive: true });
  }

  destroy(): void {
    this.destroyed = true;
    window.removeEventListener('pointermove', this.track);
  }

  private readonly track = (event: PointerEvent): void => {
    this.pointer = { x: event.clientX, y: event.clientY };
  };

  /** Lo elegido que se puede copiar (`editableSelection` de Atlas). */
  private selection(): string[] {
    if (!this.deps.canEdit()) return [];
    const { tokens, lights } = this.deps.store.getState();
    const { activeTool, selectedIds } = this.deps.atlas.store.getState();
    if (activeTool !== 'move' && activeTool !== 'wall') return [];
    return selectedIds.filter((id) => lights[id] || (activeTool === 'move' && tokens[id]));
  }

  get hasSelection(): boolean {
    return this.selection().length > 0;
  }

  private contentOf(ids: readonly string[]): MapObjectContent | null {
    const content = collectMapObjects(this.deps.atlas.store.getState().objects, ids);
    if (countMapObjects(content) === 0) return null;
    const { tokens } = this.deps.store.getState();
    copied.set(content, new Map(content.tokens.flatMap((token) => (tokens[token.id] ? [[token.id, tokens[token.id]!] as const] : []))));
    return content;
  }

  /** Copia la selección o los elementos del menú contextual. */
  async copy(ids: readonly string[] = this.selection()): Promise<boolean> {
    const content = this.deps.canEdit() ? this.contentOf(ids) : null;
    if (!content) return false;
    await writeMapClipboard(content);
    return true;
  }

  /** Copia los elegidos y los saca de la escena. */
  async cut(): Promise<boolean> {
    const ids = this.selection();
    const content = this.contentOf(ids);
    if (!content) return false;
    this.deps.atlas.store.getState().removeObjects(ids);
    await writeMapClipboard(content);
    return true;
  }

  /** Pega lo copiado donde está el puntero si está sobre el mapa, y si no en el medio de lo que se ve. */
  async paste(): Promise<void> {
    if (!this.deps.canEdit()) return;
    const content = await readMapClipboard();
    const originals = content && copied.get(content);
    if (!content || !originals || this.destroyed || !this.deps.canEdit()) return;
    const { grid, objects } = this.deps.atlas.store.getState();
    await this.insert(placeMapObjects(content, pasteOffset(content, this.target(), grid), grid, objects), originals);
  }

  /** Duplica la selección o los elementos del menú contextual. */
  async duplicate(ids: readonly string[] = this.selection()): Promise<void> {
    const content = this.deps.canEdit() ? this.contentOf(ids) : null;
    if (!content) return;
    const { grid, objects } = this.deps.atlas.store.getState();
    if (!content.tokens.length && content.lights?.length) {
      const copies = duplicateLights(this.deps.store, ids, this.deps.bounds());
      if (!copies.length) showNotice('No hay espacio cerca para duplicar las luces.');
      else this.select(copies);
      return;
    }
    await this.insert(placeMapObjects(content, duplicateStep(grid), grid, objects), copied.get(content)!);
  }

  private select(ids: string[]): void {
    const state = this.deps.atlas.store.getState();
    state.closeLightPopover();
    state.setSelection(ids);
  }

  /** Suma las copias donde Atlas las puso y las deja elegidas. */
  private async insert(placed: MapObjectContent, originals: ReadonlyMap<string, MapToken>): Promise<void> {
    const copies = placed.tokens.flatMap((token): TokenCopy[] => {
      const original = originals.get(token.id);
      if (!original) return [];
      const { id: _id, ...rest } = original;
      return [{ ...rest, x: token.x, y: token.y }];
    });
    try {
      const ids = copies.length ? await this.deps.add(copies) : [];
      if (this.destroyed || !this.deps.canEdit()) return;
      const lights = placed.lights ?? [];
      if (lights.length) {
        const state = this.deps.atlas.store.getState();
        runHistoryTransaction(this.deps.store, () => {
          for (const light of lights) ids.push(state.addObject('lights', light));
        });
      }
      if (ids.length) this.select(ids);
    } catch (error) {
      this.deps.failed(error);
    }
  }

  /** Dónde se pega (`pasteTarget` de Atlas). */
  private target(): Point {
    const { viewport, canvas } = this.deps;
    const { pointer } = this;
    if (pointer && canvas.ownerDocument.elementFromPoint(pointer.x, pointer.y) === canvas) {
      const rect = canvas.getBoundingClientRect();
      const { x, y } = viewport.toWorld(pointer.x - rect.left, pointer.y - rect.top);
      return { x, y };
    }
    const { x, y } = viewport.toWorld(viewport.screenWidth / 2, viewport.screenHeight / 2);
    return { x, y };
  }
}
