import type { Viewport } from 'pixi-viewport';
import { t } from '../atlas/i18n';
import { DEFAULT_AMBIENT_COLOR } from '../atlas/lighting/sceneLightingOptions';
import { TIMES_OF_DAY } from '../atlas/lighting/timesOfDay';
import { AREA_HANDLE_RADIUS } from '../atlas/pixi/areas/areaGeometry';
import { placeLightPopover, type PopoverChoice } from '../atlas/pixi/lighting/lightPopoverPlacement';
import { ringHandlePoints } from '../atlas/pixi/lighting/lightRingGeometry';
import { beginHistoryTransaction, endHistoryTransaction } from '../atlas/stores/history';
import type { LightZone, LightZoneChanges } from '../atlas/types/lightingTypes';
import { areaHandlePoint } from '../atlas/vision/polygonArea';
import type { AtlasStore } from './atlasStore';
import type { LightPanel } from './LightPanel';

/** Entre el borde de la manija de la zona y el panel: como en Atlas. */
const GAP = 12;

export interface LightZonePanelDeps {
  viewport: Viewport;
  canvas: HTMLCanvasElement;
  atlas: AtlasStore;
  /** El panel a mostrar, o que ya no hay. Con el mismo panel de antes: la zona se movió en la pantalla. */
  show(panel: LightPanel | null): void;
}

/**
 * El panel de la zona de luz que el narrador edita (`lightZonePopover` del estado de Atlas), al
 * lado de la manija de la zona, para que lo dibuje quien usa el motor. Hace lo que
 * `LightZonePopover` y `useZonePopoverPosition` de Atlas, que son de React y no se pueden traer:
 * su nombre, su luz ambiente por hora del día o a mano, el color de esa luz, y Eliminar. Cada
 * control escribe enseguida, y un arrastre es un solo paso de deshacer.
 */
export class LightZonePanelHost {
  private readonly unsubscribe: () => void;
  private shown: LightPanel | null = null;
  /** La zona de la que se armó el panel que se muestra. */
  private from: LightZone | null = null;
  /** De qué lado de la manija está el panel: el de cuando tomó su lugar. */
  private side: { zoneId: string; choice: PopoverChoice | null } | null = null;

  constructor(private readonly deps: LightZonePanelDeps) {
    this.unsubscribe = deps.atlas.store.subscribe(() => this.sync());
    deps.viewport.on('moved', this.onMoved);
    deps.viewport.on('zoomed', this.onMoved);
    this.sync();
  }

  destroy(): void {
    this.unsubscribe();
    this.deps.viewport.off('moved', this.onMoved);
    this.deps.viewport.off('zoomed', this.onMoved);
    if (this.shown) this.deps.show(null);
    this.shown = null;
  }

  private readonly onMoved = (): void => {
    if (this.shown) this.deps.show(this.shown);
  };

  private zone(): LightZone | null {
    const state = this.deps.atlas.store.getState();
    return (state.lightZonePopover !== null && state.objects.lightZones?.[state.lightZonePopover]) || null;
  }

  private sync(): void {
    const zone = this.zone();
    if (!zone) {
      if (this.shown) this.deps.show(null);
      this.shown = null;
      this.from = null;
      this.side = null;
      return;
    }
    if (this.shown && this.from === zone) return;
    this.from = zone;
    this.shown = this.panel(zone);
    this.deps.show(this.shown);
  }

  private panel(zone: LightZone): LightPanel {
    const { store } = this.deps.atlas;
    const update = (changes: LightZoneChanges): void => store.getState().patchObject('lightZones', zone.id, changes);
    const time = TIMES_OF_DAY.find((stop) => stop.ambient === zone.ambient)?.value ?? 'custom';
    const percent = Math.round(zone.ambient * 100);
    return {
      lightId: zone.id,
      variant: 'zone',
      title: t('light.zone'),
      fields: [
        {
          id: 'name', section: 0, type: 'text', label: t('light.zoneName'), value: zone.name ?? '', placeholder: t('light.zoneNamePlaceholder'),
          set: (name) => update({ name }),
        },
        {
          id: 'time', section: 1, type: 'segmented', label: t('light.zoneTime'), value: time, options: TIMES_OF_DAY,
          set: (value) => {
            const stop = TIMES_OF_DAY.find((candidate) => candidate.value === value);
            if (stop) update({ ambient: stop.ambient });
          },
        },
        {
          id: 'ambient',
          section: 1,
          type: 'ambient',
          slider: {
            id: 'ambient', label: t('sceneLight.ambient'), display: `${percent} %`, disabled: false, value: percent, min: 0, max: 100, step: 1,
            set: (value) => update({ ambient: value / 100 }),
          },
          colourLabel: t('sceneLight.ambientColour'),
          colour: zone.ambientColor ?? DEFAULT_AMBIENT_COLOR,
          setColour: (ambientColor) => update({ ambientColor }),
        },
      ],
      actions: [{ label: t('common.delete'), icon: 'trash-2', destructive: true, run: () => store.getState().removeObjects([zone.id]) }],
      beginGesture: () => beginHistoryTransaction(store),
      endGesture: () => endHistoryTransaction(store),
      place: (size) => this.place(zone.id, size),
      close: () => store.getState().closeLightZonePopover(),
    };
  }

  /** Como `useZonePopoverPosition` de Atlas: al lado de la manija, sin anillos que esquivar; con la ventana como lugar donde cabe. */
  private place(zoneId: string, size: { width: number; height: number }): { x: number; y: number } {
    const zone = this.zone();
    if (!zone || zone.id !== zoneId) return { x: 0, y: 0 };
    if (this.side?.zoneId !== zoneId) this.side = { zoneId, choice: null };
    const side = this.side;
    const { viewport, canvas } = this.deps;
    const handle = areaHandlePoint(zone.polygon);
    const map = canvas.getBoundingClientRect();
    const at = viewport.toScreen(handle.x, handle.y);
    const anchor = { x: map.left + at.x, y: map.top + at.y * map.height / viewport.screenHeight };
    const input = {
      anchor,
      markerClearance: AREA_HANDLE_RADIUS + GAP,
      bright: 0,
      size,
      area: { width: window.innerWidth, height: window.innerHeight },
      handles: ringHandlePoints({ center: anchor, radius: { bright: 0, dim: 0 } }, 1),
      ringClearance: GAP,
    };
    let placement = placeLightPopover({ ...input, current: side.choice });
    if (side.choice && !placement.kept) placement = placeLightPopover({ ...input, current: null });
    side.choice = placement.choice;
    return { x: placement.x, y: placement.y };
  }
}
