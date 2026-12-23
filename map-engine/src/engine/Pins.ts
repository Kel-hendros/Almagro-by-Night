import type { FederatedPointerEvent } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import type { FogCoverage } from '../atlas/fog/fogCoverage';
import { PinRenderer } from '../atlas/pixi/PinRenderer';
import { PIN_SCREEN, pinScreenDiameter } from '../atlas/pixi/pinSizing';
import { isHandled, markHandled } from '../atlas/pixi/utils/handledEvents';
import { isPrimaryPress, isSecondaryPress } from '../atlas/pixi/utils/pointerButtons';
import type { ViewAtlasState, ViewAtlasStore } from '../atlas/storeFactory';
import { isPinLabelKind, nextPinLabel } from '../atlas/tools/pinLabels';
import { MAX_PIN_NAME } from '../atlas/tools/pinNames';
import { shownToPlayers } from '../atlas/tools/pinSharing';
import { DEFAULT_PIN_ICON, PIN_ICON_GROUPS, PIN_ICON_PATHS, PIN_PALETTE, getPinIconDefinition, resolvePinIcon, type PinIconDefinition } from '../atlas/types/pinIcons';
import { EventEmitter } from '../atlas/utils/typedEmitter';
import type { AtlasStore, MapMenuEntry } from './atlasStore';
import type { MapPin, SceneStore } from './sceneStore';

/** Un ícono que una chincheta puede llevar: uno de los de Atlas, o una secuencia (1, 2, 3… o A, B, C…). */
export interface PinIconChoice {
  id: string;
  name: string;
  /** Su color (el de Atlas para ese ícono); una secuencia no tiene. */
  color: string | null;
  /** Su dibujo: el trazo de un SVG de 512×512. Una secuencia no tiene: muestra `sample`. */
  path: string | null;
  sample: string | null;
}

/** Lo que se escribe de una chincheta en su pantalla. */
export interface PinNoteValues {
  name: string;
  icon: string;
  /** La nota. Puede nombrar documentos de la crónica entre corchetes dobles: `[[Carta de Zarlanga]]`. */
  body: string;
  /** El nombre se ve debajo de la chincheta en el mapa. */
  showName: boolean;
  /** Los jugadores la ven en el mapa y pueden leer su nota. */
  shown: boolean;
  revealMeters: number | null;
  /** La ficha de Mundo que el POI ubica en el mapa, o ninguna. */
  docId: string | null;
  /** El jugador puede pedir llevarse el objeto de la ficha. */
  takeable: boolean;
}

/** La pantalla de una chincheta: su nota para leer, o la chincheta para editarla. La dibuja quien usa el motor. */
export interface PinNote extends PinNoteValues {
  mode: 'read' | 'edit';
  /** Cuál es, para quien abre los enlaces de su nota; null si todavía no está en el mapa. */
  id: string | null;
  /** La ficha de quien mira que está al lado del POI, o ninguna (el narrador no necesita una). */
  reacherTokenId: string | null;
  /** Quien mira puede editarla (el narrador). */
  canEdit: boolean;
  /** Todavía no está en el mapa: se pone al guardar. */
  isNew: boolean;
  /** El largo máximo del nombre. */
  maxName: number;
  iconGroups: { name: string; icons: PinIconChoice[] }[];
  /** Pasa de leerla a editarla. */
  edit(): void;
  save(values: PinNoteValues): void;
  remove(): void;
  close(): void;
}

export interface PinsDeps {
  viewport: Viewport;
  canvas: HTMLCanvasElement;
  /** Nuestra escena como el estado de Atlas: de ahí lee las chinchetas quien las dibuja, y ahí las mueve y las cambia. */
  atlas: AtlasStore;
  scene: SceneStore;
  /** El tamaño del mapa: las chinchetas son una parte de él. */
  bounds(): { width: number; height: number } | null;
  playerView(): boolean;
  canEdit(): boolean;
  pinActions?(id: string): MapMenuEntry[];
  /** Lo que la niebla tapa: un jugador no ve la chincheta que está debajo. */
  fogCoverage(): FogCoverage | null;
  /** La ficha de quien mira que está al lado del POI, sin nada que le corte el paso; o ninguna. */
  reachingToken(pin: MapPin): string | null;
  /** La pantalla de una chincheta a mostrar, o que ya no hay. */
  show(note: PinNote | null): void;
  requestRender(): void;
}

type Listener = (state: ViewAtlasState, previous: ViewAtlasState) => void;

/** Cuánto puede moverse el puntero, en píxeles de pantalla, para que un clic de jugador sobre una chincheta siga siendo un clic. */
const CLICK_SLACK = 5;

function iconChoice(icon: PinIconDefinition): PinIconChoice {
  return { id: icon.id, name: icon.name, color: icon.tone.dark, path: PIN_ICON_PATHS[icon.id], sample: null };
}

const ICON_GROUPS: PinNote['iconGroups'] = [
  ...PIN_ICON_GROUPS.map((group) => ({
    name: group.name,
    icons: group.places.map(iconChoice),
  })),
  {
    name: 'Secuencias',
    icons: PIN_PALETTE.flatMap((slot) => (slot.kind === 'label' ? [{ id: slot.id as string, name: slot.name, color: null, path: null, sample: slot.sample }] : [])),
  },
];

const offered = new Set(ICON_GROUPS.flatMap((group) => group.icons.map(({ id }) => id)));

// Un POI antiguo conserva su ícono en la nota y permite volver a elegirlo al editar.
function groupsFor(icon: string): PinNote['iconGroups'] {
  const id = resolvePinIcon(icon);
  if (offered.has(id) || isPinLabelKind(id)) return ICON_GROUPS;
  return [{ name: 'Ícono actual', icons: [iconChoice(getPinIconDefinition(id))] }, ...ICON_GROUPS];
}

/**
 * Las chinchetas del mapa. Las dibuja, las arrastra y les abre el menú la pieza de Atlas
 * (`PinRenderer`), traída entera; acá se le da lo que en Atlas le dan `PixiRendererOrchestrator`,
 * `MapPointer` y `NotePinTool`:
 *
 * - Lee nuestra escena como el estado de Atlas, con quién mira dicho de verdad (`isGMView`): al
 *   narrador le muestra todas; a un jugador, solo las reveladas a la vista y dentro del alcance.
 * - El clic sobre una chincheta lo toma antes que las demás herramientas.
 * - En Atlas la nota de una chincheta es un archivo de Obsidian y la abre `NotePinTool`. Acá la
 *   nota es de la chincheta: se pone, se lee y se edita en una pantalla que dibuja quien usa el motor.
 */
export class Pins {
  private readonly renderer: PinRenderer;
  private readonly events = new EventEmitter();
  private readonly listeners = new Set<Listener>();
  private readonly view: ViewAtlasStore;
  private shown: { from: ViewAtlasState; gm: boolean; state: ViewAtlasState } | null = null;
  private inSight: Record<string, MapPin> = {};
  private readonly unsubscribe: Array<() => void> = [];
  /** El ícono de la próxima chincheta: el de la última que se puso. */
  private nextIcon: string = DEFAULT_PIN_ICON;
  /** La chincheta cuya pantalla está abierta (null: una nueva), o undefined si no hay ninguna. */
  private open: string | null | undefined = undefined;
  /** El clic de un jugador sobre una chincheta, hasta que suelta. */
  private pressed: { id: string; x: number; y: number } | null = null;
  private overPin = false;

  constructor(private readonly deps: PinsDeps) {
    const { viewport, atlas } = deps;
    // Antes que quien dibuja las chinchetas y que las demás herramientas: el clic sobre una chincheta es de ella.
    viewport.on('pointerdown', this.onPress);
    viewport.on('pointerup', this.onRelease);
    viewport.on('pointermove', this.onMove);
    this.view = this.viewStore();
    this.renderer = new PinRenderer(viewport, this.events, this.view, false);
    this.renderer.setMapSize(deps.bounds);
    // El conjunto en alcance ya viene filtrado en wrap. Atlas comprueba la niebla al dibujar.
    this.renderer.setPlayerSight((points) => {
      const fog = deps.fogCoverage();
      return fog ? points.map((point) => !fog.covers(point)) : null;
    });
    this.events.on('canvas-click', (click: { worldX: number; worldY: number }) => {
      if (this.works()) this.edit(null, { x: click.worldX, y: click.worldY });
    });
    this.events.on('viewport-pointer-move', (move: { worldX: number; worldY: number }) => {
      if (!this.works()) return;
      this.events.emit('pin-preview-update', { x: move.worldX, y: move.worldY, icon: this.nextIcon });
      deps.requestRender();
    });
    this.unsubscribe.push(atlas.store.subscribe((state, previous) => {
      const before = this.wrap(previous, this.gm());
      this.shown = null;
      this.tell(this.view.getState(), before);
      if (state.activeTool !== previous.activeTool) this.toolChanged();
      if (state.objects.pins !== previous.objects.pins) {
        // La chincheta que se leía o editaba ya no está (otro la sacó, o dejó de revelarse).
        if (typeof this.open === 'string' && !state.objects.pins[this.open]) this.close();
        deps.requestRender();
      }
    }));
    window.addEventListener('atlas-pin-action', this.onAction);
  }

  /** Cambió quién mira o qué puede hacer: las chinchetas del narrador se muestran o se esconden. */
  refresh(): void {
    const before = this.shown?.state ?? this.view.getState();
    if (this.gm() !== before.isGMView) this.inSight = {};
    this.shown = null;
    const now = this.view.getState();
    if (now.isGMView !== before.isGMView) this.tell(now, before);
    this.toolChanged();
    this.deps.requestRender();
  }

  /** Solo la posición confirmada puede mostrar el ícono, su nombre o su nota. */
  updateSight(sees: (pin: MapPin) => boolean): void {
    const next: Record<string, MapPin> = {};
    let changed = false;
    for (const pin of Object.values(this.deps.scene.getState().pins)) {
      if (!shownToPlayers(pin) || !sees(pin)) continue;
      next[pin.id] = pin;
      if (this.inSight[pin.id] !== pin) changed = true;
    }
    if (changed || Object.keys(next).length !== Object.keys(this.inSight).length) {
      const before = this.view.getState();
      this.inSight = next;
      this.shown = null;
      this.tell(this.view.getState(), before);
    }
    if (typeof this.open === 'string' && !this.isVisible(this.open)) this.close();
  }

  isVisible(id: string): boolean {
    const pin = this.inSight[id];
    return !!pin && this.deps.scene.getState().pins[id] === pin && this.deps.fogCoverage()?.covers(pin) === false;
  }

  /** El mapa cambió de imagen o de tamaño: las chinchetas se miden de nuevo. */
  mapChanged(): void {
    this.events.emit('map-image-updated');
  }

  /** Escape cierra la pantalla de una chincheta. Devuelve si había una. */
  cancel(): boolean {
    if (this.open === undefined) return false;
    this.close();
    return true;
  }

  destroy(): void {
    for (const stop of this.unsubscribe) stop();
    window.removeEventListener('atlas-pin-action', this.onAction);
    this.deps.viewport.off('pointerdown', this.onPress);
    this.deps.viewport.off('pointerup', this.onRelease);
    this.deps.viewport.off('pointermove', this.onMove);
    this.renderer.destroy();
    this.listeners.clear();
  }

  /** Quien mira lo hace como narrador: ve todas las chinchetas, las mueve y las edita. */
  private gm(): boolean {
    return this.deps.canEdit() && !this.deps.playerView();
  }

  /** Con la herramienta de chinchetas, el narrador pone una donde hace clic. */
  private works(): boolean {
    return this.gm() && this.deps.atlas.store.getState().activeTool === 'note-pin';
  }

  private toolChanged(): void {
    if (this.works()) this.events.emit('pin-preview-show', { icon: this.nextIcon });
    else this.events.emit('pin-preview-hide');
    this.deps.requestRender();
  }

  private wrap(state: ViewAtlasState, gm: boolean): ViewAtlasState {
    if (!gm) return { ...state, isGMView: false, objects: { ...state.objects, pins: this.inSight } };
    return state.isGMView ? state : { ...state, isGMView: true };
  }

  private tell(state: ViewAtlasState, previous: ViewAtlasState): void {
    for (const listener of [...this.listeners]) listener(state, previous);
  }

  /** El estado de Atlas como lo lee quien dibuja las chinchetas: el nuestro, con quién mira dicho de verdad. */
  private viewStore(): ViewAtlasStore {
    const { atlas } = this.deps;
    const getState = (): ViewAtlasState => {
      const from = atlas.store.getState();
      const gm = this.gm();
      if (this.shown?.from !== from || this.shown.gm !== gm) this.shown = { from, gm, state: this.wrap(from, gm) };
      return this.shown.state;
    };
    // Como `subscribeWithSelector` de zustand: entero, o de una parte.
    const subscribe = (first: Listener | ((state: ViewAtlasState) => unknown), listener?: (slice: unknown, previous: unknown) => void, options?: { fireImmediately?: boolean; equalityFn?: (a: unknown, b: unknown) => boolean }): (() => void) => {
      if (!listener) {
        this.listeners.add(first as Listener);
        return () => this.listeners.delete(first as Listener);
      }
      const select = first as (state: ViewAtlasState) => unknown;
      const same = options?.equalityFn ?? Object.is;
      let slice = select(getState());
      const onChange: Listener = (state) => {
        const next = select(state);
        if (same(slice, next)) return;
        const previous = slice;
        slice = next;
        listener(next, previous);
      };
      this.listeners.add(onChange);
      if (options?.fireImmediately) listener(slice, slice);
      return () => this.listeners.delete(onChange);
    };
    return { ...atlas.store, getState, subscribe, pinActions: this.deps.pinActions, temporal: atlas.store.temporal } as unknown as ViewAtlasStore;
  }

  /** La chincheta revelada que un jugador tiene bajo el puntero, o ninguna. */
  /** El POI que respondería a un clic en ese punto para quien mira, o null. Va dibujado sobre las fichas: gana el clic. */
  pinAt(x: number, y: number): string | null {
    if (!this.gm()) return this.playerPinAt(x, y);
    const tool = this.deps.atlas.store.getState().activeTool;
    return tool === 'move' || tool === 'note-pin' ? this.renderer.hitTestPins(x, y) : null;
  }

  private playerPinAt(x: number, y: number): string | null {
    if (this.deps.atlas.store.getState().activeTool !== 'move') return null;
    const zoom = this.deps.viewport.scale.x > 0 ? this.deps.viewport.scale.x : 1;
    const reach = Math.max(pinScreenDiameter(zoom, this.deps.bounds()), PIN_SCREEN.min) / 2 / zoom;
    const fog = this.deps.fogCoverage();
    if (!fog) return null;
    let found: string | null = null;
    let nearest = reach * reach;
    for (const pin of Object.values(this.inSight)) {
      // Fuera de alcance el POI se ve, pero no responde: ni cursor ni clic.
      if (fog.covers(pin) || !this.deps.reachingToken(pin)) continue;
      const distance = (pin.x - x) ** 2 + (pin.y - y) ** 2;
      if (distance <= nearest) {
        nearest = distance;
        found = pin.id;
      }
    }
    return found;
  }

  private readonly onPress = (event: FederatedPointerEvent): void => {
    this.pressed = null;
    if (isHandled(event)) return;
    const { x, y } = this.deps.viewport.toWorld(event.global);
    if (!this.gm()) {
      // Un jugador lee la nota con un clic; si arrastra, mueve el mapa.
      const id = isPrimaryPress(event) ? this.playerPinAt(x, y) : null;
      if (id) this.pressed = { id, x: event.global.x, y: event.global.y };
      return;
    }
    const tool = this.deps.atlas.store.getState().activeTool;
    if (tool !== 'move' && tool !== 'note-pin') return;
    if (!isPrimaryPress(event) && !isSecondaryPress(event)) return;
    const id = this.renderer.hitTestPins(x, y);
    if (!id) return;
    markHandled(event);
    this.renderer.handleViewportPinPointerDown(id, event);
  };

  private readonly onRelease = (event: FederatedPointerEvent): void => {
    const pressed = this.pressed;
    this.pressed = null;
    if (!pressed || Math.hypot(event.global.x - pressed.x, event.global.y - pressed.y) > CLICK_SLACK) return;
    this.read(pressed.id);
  };

  private readonly onMove = (event: FederatedPointerEvent): void => {
    const { x, y } = this.deps.viewport.toWorld(event.global);
    const tool = this.deps.atlas.store.getState().activeTool;
    const over = this.gm() ? (tool === 'move' || tool === 'note-pin') && this.renderer.hitTestPins(x, y) !== null : this.playerPinAt(x, y) !== null;
    if (over) {
      this.deps.canvas.style.cursor = 'pointer';
      this.overPin = true;
    } else if (this.overPin) {
      this.overPin = false;
      this.deps.canvas.style.cursor = this.works() ? 'crosshair' : '';
    }
  };

  /** Lo que piden el clic sobre una chincheta y su menú (`dispatchPinAction` de Atlas). */
  private readonly onAction = (event: WindowEventMap['atlas-pin-action']): void => {
    const { action, pin, store } = event.detail;
    if (store !== this.view) return;
    if (action === 'open') this.read(pin.id);
    else if (action === 'edit') this.edit(pin.id);
  };

  private close(): void {
    if (this.open === undefined) return;
    this.open = undefined;
    this.deps.show(null);
  }

  private values(pin: MapPin | undefined): PinNoteValues {
    return {
      name: typeof pin?.name === 'string' ? pin.name : '',
      icon: pin ? resolvePinIcon(pin.icon) : this.nextIcon,
      body: pin?.body ?? '',
      showName: pin?.showName === true,
      shown: pin?.readable === true,
      revealMeters: pin ? pin.revealMeters ?? null : 10,
      docId: typeof pin?.docId === 'string' ? pin.docId : null,
      takeable: pin?.takeable === true && typeof pin.docId === 'string',
    };
  }

  private note(mode: PinNote['mode'], id: string | null, at?: { x: number; y: number }): PinNote {
    const pin = id === null ? undefined : this.deps.scene.getState().pins[id];
    const values = this.values(pin);
    return {
      ...values,
      mode,
      id,
      reacherTokenId: pin && !this.gm() ? this.deps.reachingToken(pin) : null,
      canEdit: this.gm(),
      isNew: id === null,
      maxName: MAX_PIN_NAME,
      iconGroups: groupsFor(values.icon),
      edit: () => {
        if (id !== null && this.gm()) this.edit(id);
      },
      save: (values) => {
        if (!this.gm()) return;
        this.save(id, values, at);
        this.close();
      },
      remove: () => {
        if (id !== null && this.gm()) this.deps.atlas.store.getState().removeObjects([id]);
        this.close();
      },
      close: () => this.close(),
    };
  }

  private read(id: string): void {
    const pin = this.deps.scene.getState().pins[id];
    if (!pin || (!this.gm() && (!this.isVisible(id) || !this.deps.reachingToken(pin)))) return;
    this.open = id;
    this.deps.show(this.note('read', id));
  }

  private edit(id: string | null, at?: { x: number; y: number }): void {
    if (!this.gm() || (id !== null && !this.deps.scene.getState().pins[id])) return;
    this.open = id;
    this.deps.show(this.note('edit', id, at));
  }

  private save(id: string | null, values: PinNoteValues, at?: { x: number; y: number }): void {
    const scene = this.deps.scene.getState();
    const before = id === null ? undefined : scene.pins[id];
    if (!before && !at) return;
    const name = values.name.trim().slice(0, MAX_PIN_NAME);
    const icon = resolvePinIcon(values.icon);
    // Una chincheta de secuencia lleva el número o la letra que sigue; la que ya tenía uno de esa secuencia lo conserva.
    const label = !isPinLabelKind(icon) ? undefined : before?.icon === icon && before.label ? before.label : nextPinLabel(scene.pins, icon);
    const { name: _name, label: _label, showName: _showName, readable: _readable, revealMeters: _meters, body: _body, docId: _doc, takeable: _take, ...kept } = before ?? { id: crypto.randomUUID(), kind: 'pin' as const, x: at!.x, y: at!.y, notePath: '' };
    scene.putPin({
      ...kept,
      icon,
      ...(name && { name }),
      ...(label && { label }),
      ...(values.showName && { showName: true as const }),
      ...(values.shown && { readable: true as const }),
      ...(values.revealMeters && values.revealMeters > 0 && Number.isFinite(values.revealMeters)
        ? { revealMeters: values.revealMeters } : {}),
      ...(values.body.trim() && { body: values.body }),
      ...(values.docId && { docId: values.docId }),
      ...(values.docId && values.takeable && { takeable: true as const }),
    });
    if (offered.has(icon)) this.nextIcon = icon;
    this.toolChanged();
  }
}
