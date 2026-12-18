import type { Viewport } from 'pixi-viewport';
import { unitLabelFor } from '../atlas/grid/measurementFormat';
import { t } from '../atlas/i18n';
import { lightEdits, type LightEdits } from '../atlas/pixi/lighting/lightEdits';
import { lightEditTargets } from '../atlas/lighting/lightSelection';
import { LIGHT_SCHEDULES, scheduleOf } from '../atlas/lighting/lightActivity';
import { areaRadius } from '../atlas/lighting/lightArea';
import { BEAM_SLIDER, DIRECTION_STEP, INNER_SLIDER, beamInner, beamOf, withBeam, withInner } from '../atlas/lighting/lightBeam';
import { editEmission, withEmissionValue } from '../atlas/lighting/lightEmissionForm';
import { LIGHT_GLYPH_PATHS, LIGHT_GLYPH_VIEW_BOX } from '../atlas/lighting/lightGlyphs';
import { readLight } from '../atlas/lighting/lightingObjects';
import { gameUnitsToWorld, unitScaleOf } from '../atlas/lighting/lightingUnits';
import { asCustomLight, emissionOf, lightPresetChips, lightPresetOf } from '../atlas/lighting/lightPresetChoice';
import { lightPresetName } from '../atlas/lighting/lightPresetNames';
import { formatRange, maxLightRange, rangeSliderScale, type RangeField } from '../atlas/lighting/lightRanges';
import { LIGHT_MARKER_RADIUS, lightMarkerLook, lightMarkerTheme } from '../atlas/pixi/lighting/lightMarker';
import { placeLightPopover, type PopoverChoice } from '../atlas/pixi/lighting/lightPopoverPlacement';
import { ringHandlePoints } from '../atlas/pixi/lighting/lightRingGeometry';
import { mapMarkerScale } from '../atlas/pixi/utils/mapMarkerScale';
import { beginHistoryTransaction, endHistoryTransaction } from '../atlas/stores/history';
import type { LightAnimation, LightEmission, LightSource } from '../atlas/types/lightingTypes';
import { coneAngle, type VisionCone } from '../atlas/vision/visionCone';
import type { AtlasStore } from './atlasStore';

/** La clase que lleva el elemento del panel: así lo reconoce `LightInteraction` de Atlas. */
export const LIGHT_PANEL_CLASS = 'atlas-light-popover';

/** Entre el borde de la marca, o el anillo de luz plena, y el panel: como en Atlas. */
const GAP = 12;

/** Una luz para elegir, con el dibujo de su marca (el trazo de un SVG de `glyphBox`). */
export interface LightPanelKind {
  label: string;
  glyph: string;
  pressed: boolean;
  pick(): void;
}

/** Un deslizador con su nombre y su valor dicho en palabras ("90°", "Todo"). */
export interface LightPanelSlider {
  id: string;
  label: string;
  display: string;
  disabled: boolean;
  value: number;
  min: number;
  max: number;
  step: number;
  set(value: number): void;
  /** Se soltó, o una tecla lo movió. */
  settled?(): void;
}

/** Un alcance que se escribe: vale al terminar de escribir. */
export interface LightPanelRange {
  label: string;
  text: string;
  typed(text: string): void;
}

/**
 * Un renglón del panel de una luz. Cada uno dice qué muestra y cómo se cambia; `id` es el mismo
 * mientras el renglón sea el mismo, así quien lo dibuja puede ponerlo al día sin armarlo de nuevo.
 * Los renglones seguidos con la misma `section` van juntos, separados de los demás por una línea;
 * los de la sección 0 van arriba, sueltos.
 */
export type LightPanelField = { id: string; section: number } & (
  /** Las luces predefinidas, y "A medida". La elegida es la marca de la luz en chico: `badge` de fondo y el dibujo de color `tint`. */
  | { type: 'kinds'; label: string; glyphBox: string; badge: string; tint: string; kinds: LightPanelKind[] }
  /** El color: unos comunes, o cualquier otro. */
  | { type: 'colour'; label: string; /** Sin esto, solo los comunes. */ customLabel?: string; value: string; swatches: readonly { value: string; label: string }[]; set(color: string): void }
  /** Los alcances: se escriben, o se arrastran en un deslizador con una punta por alcance, que no se cruzan. */
  | { type: 'ranges'; unit: string; ranges: LightPanelRange[]; values: number[]; labels: string[]; min: number; max: number; step: number; set(index: number, value: number): void }
  /** El haz y su núcleo, mitad y mitad, y debajo hacia dónde apunta. */
  | { type: 'beam'; sliders: LightPanelSlider[] }
  | ({ type: 'slider' } & LightPanelSlider)
  | { type: 'select'; label: string; value: string; options: readonly { value: string; label: string }[]; set(value: string): void }
  | { type: 'toggle'; label: string; value: boolean; /** No se puede cambiar, y `hint` dice por qué. */ disabled?: boolean; hint?: string | undefined; set(value: boolean): void }
  /** Un texto que vale al terminar de escribirlo (Enter, o salir del campo); vacío lo quita. */
  | { type: 'text'; label: string; value: string; placeholder: string; set(text: string | undefined): void }
  /** Una opción entre varias, en segmentos; con `value` que no es ninguna, ninguna va marcada. */
  | { type: 'segmented'; label: string; /** El nombre se muestra arriba de los segmentos. */ shown?: boolean; disabled?: boolean; value: string; options: readonly { value: string; label: string }[]; set(value: string): void }
  /** Un interruptor de los ajustes de la escena, con lo que hace ahora dicho debajo de su nombre (`SettingToggleRow` de Atlas). */
  | { type: 'setting'; label: string; hint?: string; value: boolean; disabled: boolean; set(value: boolean): void }
  /** Un color del selector del sistema, con su nombre; `clear` es un botón al lado que lo quita (`ColourRow` de Atlas). */
  | { type: 'picker'; label: string; value: string; disabled: boolean; set(color: string): void; clear?: { label: string; disabled: boolean; run(): void } }
  /** Un botón que hace algo con la escena. */
  | { type: 'button'; label: string; icon: string; disabled: boolean; run(): void }
  /** La luz ambiente de una zona: el deslizador, y al lado el color de esa luz, del selector del sistema. */
  | { type: 'ambient'; slider: LightPanelSlider; colourLabel: string; colour: string; setColour(color: string): void }
);

export interface LightPanelAction {
  label: string;
  /** De Lucide. */
  icon: string;
  destructive: boolean;
  /** No se puede usar, y `tip` dice por qué. */
  disabled?: boolean;
  tip?: string | undefined;
  run(): void;
}

/**
 * El panel de la luz que el narrador está configurando: lo que en Atlas es `LightPopover`.
 *
 * Quien lo dibuja le pone la clase `atlas-light-popover` (`LIGHT_PANEL_CLASS`) a su elemento: un
 * clic en cualquier otro lado cierra el panel (`LightInteraction` de Atlas), y por esa clase sabe
 * que un clic es en el panel.
 */
export interface LightPanel {
  /** La luz, o la zona de luz, que se configura. */
  lightId: string;
  /** El panel de una zona de luz (`atlas-light-popover--zone` de Atlas) en vez del de una luz. */
  /** `measure`: el de una medición conservada (`atlas-measure-popover`), que deja Suprimir al mapa. */
  variant?: 'zone' | 'measure';
  title: string;
  heading?: string;
  fields: LightPanelField[];
  actions: LightPanelAction[];
  /** Un arrastre de un control, o el selector de color abierto: todo lo que cambie entre medio es un solo paso de deshacer. */
  beginGesture(): void;
  endGesture(): void;
  /** Dónde va el panel, en la ventana, según su tamaño: al lado de la luz, sin tapar sus anillos (`placeLightPopover` de Atlas). */
  place(size: { width: number; height: number }): { x: number; y: number };
  close(): void;
}

export interface LightPanelDeps {
  viewport: Viewport;
  canvas: HTMLCanvasElement;
  atlas: AtlasStore;
  /** El panel a mostrar, o que ya no hay. Con el mismo panel de antes: la luz se movió en la pantalla. */
  show(panel: LightPanel | null): void;
}

/** Los colores comunes de una luz, como en Atlas (`lightPopoverFields`). */
const swatches = (): { value: string; label: string }[] => [
  { value: '#ffb347', label: t('light.colour.candle') },
  { value: '#ff9a3c', label: t('light.colour.torch') },
  { value: '#ffd28a', label: t('light.colour.lantern') },
  { value: '#fff1d6', label: t('light.colour.warm') },
  { value: '#8fb8ff', label: t('light.colour.arcane') },
  { value: '#7ee0a8', label: t('light.colour.fey') },
  { value: '#ff6b5e', label: t('light.colour.ember') },
];

const flickers = (): { value: LightAnimation; label: string }[] => [
  { value: 'none', label: t('light.flicker.steady') },
  { value: 'torch', label: t('light.flicker.torch') },
  { value: 'candle', label: t('light.flicker.candle') },
  { value: 'pulse', label: t('light.flicker.pulse') },
  { value: 'magic', label: t('light.flicker.shimmer') },
  { value: 'smoulder', label: t('light.flicker.smoulder') },
];

/** La luz con esa prioridad; la 0, que es la de todas, no se guarda (`withPriority` de Atlas). */
function withPriority(emission: LightEmission, priority: number): LightEmission {
  const { priority: _priority, ...rest } = emission;
  return priority === 0 ? rest : { ...rest, priority };
}

export interface EmissionFieldsOptions {
  atlas: AtlasStore;
  emission: LightEmission;
  update: LightEdits['emission'];
  /** Alumbra desde una superficie: no tiene haz ni tamaño de fuente. */
  surface?: boolean;
  /** Hacia dónde apunta el haz, donde se puede girar (una luz puesta en el mapa; la de un token sigue al token). */
  direction?: { degrees: number; set(degrees: number): void };
  /** Se soltó un deslizador del haz. */
  settled?(): void;
}

/**
 * Los renglones de lo que una luz emite (`LightEmissionFields` de Atlas): los mismos en el panel de
 * una luz y en la luz que lleva un token.
 */
export function emissionFields({ atlas, emission, update, surface = false, direction, settled }: EmissionFieldsOptions): LightPanelField[] {
  const settings = atlas.measurement();
  const unit = unitLabelFor(settings.unitType, settings.unitName);
  const maxRange = maxLightRange(unitScaleOf(settings, atlas.store.getState().grid));
  const presets = atlas.lightPresets();
  const current = lightPresetOf(emission, presets);
  const { chips, more } = lightPresetChips(presets);

  // La elegida es la marca de la luz en chico: el fondo de las marcas, con el dibujo del color de la luz.
  const theme = lightMarkerTheme();
  const look = lightMarkerLook({ id: '', kind: 'light', x: 0, y: 0, emission }, { hovered: false, selected: false, dragging: false }, theme);
  const css = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;
  const kinds: LightPanelField = {
    id: 'kinds',
    section: 0,
    type: 'kinds',
    label: t('light.kind'),
    glyphBox: LIGHT_GLYPH_VIEW_BOX,
    badge: css(theme.background),
    tint: css(look.glyphTint),
    kinds: [
      ...[...chips, ...more].map((preset) => ({ label: lightPresetName(preset), glyph: LIGHT_GLYPH_PATHS[preset.kind], pressed: preset === current, pick: () => update(emissionOf(preset), 'whole') })),
      { label: t('light.custom'), glyph: LIGHT_GLYPH_PATHS.custom, pressed: current === null, pick: () => update(asCustomLight(emission), ['kind', 'preset']) },
    ],
  };
  const slider = rangeSliderScale(settings.unitDistance, emission.dim);
  const range = (field: RangeField, label: string): LightPanelRange => ({
    label,
    text: formatRange(emission[field]),
    typed: (text) => update(editEmission(emission, field, text, maxRange), [field]),
  });
  const ranges = (section: number, fields: readonly RangeField[], labels: string[], names: string[]): LightPanelField => ({
    id: 'ranges',
    section,
    type: 'ranges',
    unit,
    ranges: fields.map((field, index) => range(field, labels[index]!)),
    values: fields.map((field) => emission[field]),
    labels: names,
    min: 0,
    max: Math.min(slider.max, maxRange),
    step: slider.step,
    set: (index, value) => update(withEmissionValue(emission, fields[index]!, value, maxRange), [fields[index]!]),
  });
  // Una fuente de oscuridad mágica tiene su tipo y un solo radio.
  if (emission.darkness) return [kinds, ranges(1, ['dim'], [t('light.radius')], [t('light.darknessRadius')])];

  const beam = surface ? BEAM_SLIDER.max : coneAngle(emission.angle) ?? BEAM_SLIDER.max;
  const narrow = beam < BEAM_SLIDER.max;
  const core = narrow ? beamInner(emission) ?? beam : beam;
  return [
    kinds,
    {
      id: 'colour', section: 1, type: 'colour', label: t('light.colourLabel'), customLabel: t('light.customColour'), value: emission.color, swatches: swatches(),
      set: (color) => update({ ...emission, color }, ['color']),
    },
    ranges(2, ['bright', 'dim'], [t('light.bright'), t('light.dim')], [t('light.brightRange'), t('light.dimRange')]),
    {
      id: 'beam',
      section: 2,
      type: 'beam',
      sliders: [
        {
          id: 'beam', label: t('light.beam'), value: beam, ...BEAM_SLIDER, display: surface ? '–' : narrow ? `${beam}°` : t('light.beamAll'), disabled: surface,
          set: (value) => update(withBeam(emission, value), ['angle']), ...(settled && { settled }),
        },
        {
          id: 'core', label: t('light.beamCore'), value: core, min: INNER_SLIDER.min, max: beam, step: INNER_SLIDER.step, display: narrow ? `${Math.round(core)}°` : '–', disabled: !narrow,
          set: (value) => update(withInner(emission, value), ['innerAngle']), ...(settled && { settled }),
        },
        ...(direction ? [{
          id: 'direction', label: t('light.direction'), value: direction.degrees, min: 0, max: 360 - DIRECTION_STEP, step: DIRECTION_STEP, display: narrow ? `${direction.degrees}°` : '–', disabled: !narrow,
          set: direction.set, ...(settled && { settled }),
        }] : []),
      ],
    },
    {
      id: 'intensity', section: 2, type: 'slider', label: t('light.intensity'), value: emission.intensity, min: 0, max: 2, step: 0.05, display: `${Math.round(emission.intensity * 100)} %`, disabled: false,
      set: (value) => update(editEmission(emission, 'intensity', String(value)), ['intensity']),
    },
    {
      id: 'softness', section: 2, type: 'slider', label: t('light.softness'), value: emission.sourceRadius ?? 1, min: 0, max: 5, step: 0.25, display: surface ? '–' : String(emission.sourceRadius ?? 1), disabled: surface,
      set: (value) => update(editEmission(emission, 'sourceRadius', String(value)), ['sourceRadius']),
    },
    {
      id: 'flicker', section: 2, type: 'select', label: t('light.flicker'), value: emission.animation, options: flickers(),
      set: (animation) => update({ ...emission, animation: animation as LightAnimation }, ['animation']),
    },
    {
      id: 'outshines', section: 2, type: 'toggle', label: t('light.outshines'), value: (emission.priority ?? 0) > 0,
      set: (on) => update(withPriority(emission, on ? 1 : 0), ['priority']),
    },
  ];
}

/**
 * El panel de la luz que se configura (`lightPopover` del estado de Atlas), para que lo dibuje
 * quien usa el motor. Hace lo que `LightPopover`, `LightEmissionFields` y
 * `useLightPopoverPosition` de Atlas, que son de React y no se pueden traer: qué renglones hay,
 * qué dice cada uno y qué cambia, con las mismas funciones de Atlas.
 */
export class LightPanelHost {
  private readonly unsubscribe: () => void;
  private shown: LightPanel | null = null;
  /** De qué se armó el panel que se muestra. */
  private from: { light: LightSource; grid: unknown; selectedIds: readonly string[] } | null = null;
  /** De qué lado de la luz está el panel, y el anillo y el haz que esquiva: los de cuando tomó su lugar. */
  private side: { lightId: string; choice: PopoverChoice | null; ring: number; beam: VisionCone | undefined } | null = null;

  constructor(private readonly deps: LightPanelDeps) {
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

  private light(): LightSource | null {
    const state = this.deps.atlas.store.getState();
    return (state.lightPopover !== null && readLight(state.objects.lights[state.lightPopover])) || null;
  }

  private sync(): void {
    const light = this.light();
    if (!light) {
      if (this.shown) this.deps.show(null);
      this.shown = null;
      this.from = null;
      this.side = null;
      return;
    }
    const { grid, selectedIds } = this.deps.atlas.store.getState();
    if (this.shown && this.from?.light === light && this.from.grid === grid && this.from.selectedIds === selectedIds) return;
    this.from = { light, grid, selectedIds };
    this.shown = this.panel(light);
    this.deps.show(this.shown);
  }

  private panel(light: LightSource): LightPanel {
    const { store } = this.deps.atlas;
    const edits = lightEdits(store, light.id);
    const count = lightEditTargets(store.getState(), light.id).length;
    return {
      lightId: light.id,
      title: t('light.popover'),
      ...(count > 1 && { heading: t('light.count', { count }) }),
      fields: this.fields(light, edits.emission, edits.set),
      actions: [
        { label: light.hidden ? t('light.turnOn') : t('light.turnOff'), icon: light.hidden ? 'lightbulb' : 'lightbulb-off', destructive: false, run: () => edits.set({ hidden: light.hidden ? undefined : true }) },
        { label: t('common.delete'), icon: 'trash-2', destructive: true, run: edits.remove },
      ],
      beginGesture: () => beginHistoryTransaction(store),
      endGesture: () => endHistoryTransaction(store),
      place: (size) => this.place(light.id, size),
      close: () => store.getState().closeLightPopover(),
    };
  }

  private fields(light: LightSource, update: LightEdits['emission'], patch: LightEdits['set']): LightPanelField[] {
    const schedule = scheduleOf(light);
    const shines = (section: number): LightPanelField => ({
      id: 'shines',
      section,
      type: 'select',
      label: t('light.shines'),
      value: schedule.value,
      // Un nivel que no es una hora del día se ofrece solo mientras la luz lo tenga.
      options: schedule.value === 'custom' ? [...LIGHT_SCHEDULES, schedule] : LIGHT_SCHEDULES,
      set: (value) => {
        const stop = LIGHT_SCHEDULES.find((option) => option.value === value);
        if (stop) patch({ activeBelowAmbient: stop.level });
      },
    });
    const fields = emissionFields({
      atlas: this.deps.atlas,
      emission: light.emission,
      update,
      surface: !!light.area,
      direction: { degrees: light.rotation ?? 0, set: (rotation) => patch({ rotation }) },
      settled: () => this.makeWay(light.id),
    });
    const elevation = light.elevation ?? 0;
    fields.splice(1, 0, {
      id: 'elevation', section: fields[0]!.section, type: 'slider', label: 'Elevación',
      value: elevation, display: elevation.toLocaleString('es-AR') + ' m', disabled: false,
      min: Math.min(-5, elevation), max: Math.max(10, elevation), step: .1,
      set: (value) => patch({ elevation: value || undefined }),
    });
    // Cuándo alumbra va al final; en una luz común, antes de "Eclipsa a otras".
    if (light.emission.darkness) return [...fields, shines(1)];
    return [...fields.slice(0, -1), shines(2), fields[fields.length - 1]!];
  }

  /** Se soltó el ancho o el giro del haz: si sus manijas quedaron debajo del panel, el panel se corre. */
  private makeWay(lightId: string): void {
    const light = this.light();
    if (this.side?.lightId === lightId && light) this.side.beam = beamOf(light);
    if (this.shown) this.deps.show(this.shown);
  }

  /** Como `useMapPopoverPosition` de Atlas, con la ventana como lugar donde cabe el panel. */
  private place(lightId: string, size: { width: number; height: number }): { x: number; y: number } {
    const light = this.light();
    const { viewport, canvas, atlas } = this.deps;
    if (!light || light.id !== lightId) return { x: 0, y: 0 };
    const zoom = viewport.scale.x;
    const scale = unitScaleOf(atlas.measurement(), atlas.store.getState().grid);
    const around = light.area ? areaRadius(light.area, light) : 0;
    const bright = around + gameUnitsToWorld(light.emission.bright, scale);
    const dim = around + gameUnitsToWorld(light.emission.dim, scale);
    if (this.side?.lightId !== lightId) this.side = { lightId, choice: null, ring: bright, beam: beamOf(light) };
    const side = this.side;
    const map = canvas.getBoundingClientRect();
    const at = viewport.toScreen(light.x, light.y);
    const anchor = { x: map.left + at.x, y: map.top + at.y * map.height / viewport.screenHeight };
    const handlesOf = (cone: VisionCone | undefined): { x: number; y: number }[] =>
      ringHandlePoints({ center: anchor, radius: { bright: bright * zoom, dim: dim * zoom }, ...(cone && { cone }) }, 1);
    const input = {
      anchor,
      markerClearance: LIGHT_MARKER_RADIUS * mapMarkerScale(zoom) * zoom + GAP,
      bright: bright * zoom,
      size,
      area: { width: window.innerWidth, height: window.innerHeight },
    };
    let placement = placeLightPopover({ ...input, handles: handlesOf(side.beam), ringClearance: side.ring * zoom + GAP, current: side.choice });
    if (side.choice && !placement.kept) {
      // Su lugar ya no sirve: va al mejor para el anillo y el haz como están ahora.
      side.ring = bright;
      side.beam = beamOf(light);
      placement = placeLightPopover({ ...input, handles: handlesOf(side.beam), ringClearance: side.ring * zoom + GAP, current: null });
    }
    side.choice = placement.choice;
    return { x: placement.x, y: placement.y };
  }
}
