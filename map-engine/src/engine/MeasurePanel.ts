import type { Viewport } from 'pixi-viewport';
import { formatDistance, rangeBandName } from '../atlas/grid/measurementFormat';
import { t } from '../atlas/i18n';
import { auraCells, auraDirection, auraPoints } from '../atlas/measure/auraArea';
import { rimSpots } from '../atlas/measure/handleSpots';
import { isAura, isFollower, keptMeasure, measureList } from '../atlas/measure/keptMeasures';
import { anchorOf, tokenAtStart } from '../atlas/measure/measureFollowers';
import { lengthInCells } from '../atlas/measure/measureGrid';
import { MAX_LINE_WIDTH, type KeptMeasure, type MeasureChanges } from '../atlas/measure/measureTypes';
import { placeLightPopover, type PopoverChoice } from '../atlas/pixi/lighting/lightPopoverPlacement';
import { ringHandlePoints } from '../atlas/pixi/lighting/lightRingGeometry';
import { MEASURE_HANDLE_RADIUS, measureHandlePoint } from '../atlas/pixi/measure/measureHandle';
import { mapMarkerScale } from '../atlas/pixi/utils/mapMarkerScale';
import { beginHistoryTransaction, endHistoryTransaction } from '../atlas/stores/history';
import type { ViewAtlasState } from '../atlas/storeFactory';
import type { AtlasStore } from './atlasStore';
import type { LightPanel, LightPanelField } from './LightPanel';

/** Entre el borde de la manija de la medición y el panel: como en Atlas. */
const GAP = 12;

/** Cómo se dibuja la muestra del color del tema. Una medición de ese color no guarda ninguno (`measureToolChoices.ts` de Atlas). */
export const MEASURE_ACCENT_SWATCH = 'var(--interactive-accent)';

/** Los colores que puede tomar una medición (`MEASURE_COLOR_SWATCHES` de Atlas): el del tema, y los del mapa sin el negro. */
export const measureSwatches = (): { value: string; label: string }[] => [
  { value: MEASURE_ACCENT_SWATCH, label: t('color.default') },
  { value: '#ffffff', label: t('color.white') },
  { value: '#e93147', label: t('color.red') },
  { value: '#ec7500', label: t('color.orange') },
  { value: '#e0ac00', label: t('color.yellow') },
  { value: '#08b94e', label: t('color.green') },
  { value: '#086ddd', label: t('color.blue') },
  { value: '#7852ee', label: t('color.purple') },
];

export interface MeasurePanelDeps {
  viewport: Viewport;
  canvas: HTMLCanvasElement;
  atlas: AtlasStore;
  /** Los tokens que hay dentro de un área conservada (`tokensInMeasure` de Atlas). */
  tokensIn(id: string): readonly string[];
  /** El panel a mostrar, o que ya no hay. Con el mismo panel de antes: la medición se movió en la pantalla. */
  show(panel: LightPanel | null): void;
}

/**
 * El panel de la medición conservada que el narrador edita (`measurePopover` del estado de Atlas),
 * al lado de su manija, para que lo dibuje quien usa el motor. Hace lo que `MeasurePopover` de
 * Atlas, que es de React y no se puede traer: su color, si la ven los jugadores, si un área se
 * detiene en los muros, si sigue al token sobre el que empieza, el ancho de una línea, y lo que se
 * hace con ella: seleccionar los tokens de un área, y eliminarla. Cada control escribe enseguida.
 */
export class MeasurePanelHost {
  private readonly unsubscribe: () => void;
  private shown: LightPanel | null = null;
  /** De qué se armó el panel que se muestra. */
  private from: { measure: KeptMeasure; tokens: unknown; grid: unknown } | null = null;
  private side: { id: string; choice: PopoverChoice | null } | null = null;

  constructor(private readonly deps: MeasurePanelDeps) {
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

  private measure(state: ViewAtlasState): KeptMeasure | null {
    return state.measurePopover === null ? null : keptMeasure(state, state.measurePopover);
  }

  private sync(): void {
    const state = this.deps.atlas.store.getState();
    const measure = this.measure(state);
    if (!measure) {
      if (this.shown) this.deps.show(null);
      this.shown = null;
      this.from = null;
      this.side = null;
      return;
    }
    const from = { measure, tokens: state.objects.tokens, grid: state.grid };
    if (this.shown && this.from && this.from.measure === measure && this.from.tokens === from.tokens && this.from.grid === from.grid) return;
    this.from = from;
    this.shown = this.panel(measure, state);
    this.deps.show(this.shown);
  }

  private panel(measure: KeptMeasure, state: ViewAtlasState): LightPanel {
    const { store } = this.deps.atlas;
    const update = (changes: MeasureChanges): void => store.getState().patchObject('measures', measure.id, changes);
    const area = measure.shape !== 'ruler';
    const fields: LightPanelField[] = [
      {
        id: 'colour', section: 0, type: 'colour', label: t('toolbar.colour'), value: measure.color ?? MEASURE_ACCENT_SWATCH, swatches: measureSwatches(),
        set: (swatch) => update({ color: swatch === MEASURE_ACCENT_SWATCH ? undefined : swatch }),
      },
      { id: 'players', section: 1, type: 'toggle', label: t('toolbar.measurePlayers'), value: measure.hidden !== true, set: (players) => update({ hidden: players ? undefined : true }) },
    ];
    if (area) fields.push({ id: 'walls', section: 1, type: 'toggle', label: t('measure.stopsAtWalls'), value: measure.walls !== false, set: (stops) => update({ walls: stops ? undefined : false }) });
    fields.push(this.follows(measure, state));
    if (measure.shape === 'line') fields.push(this.width(measure, state));

    const inside = area ? this.deps.tokensIn(measure.id) : [];
    return {
      lightId: measure.id,
      variant: 'measure',
      title: t('measure.popover'),
      fields,
      actions: [
        ...(area
          ? [{
              label: t('measure.selectTokens'), icon: 'mouse-pointer-click', destructive: false, disabled: inside.length === 0, tip: inside.length === 0 ? t('measure.noTokens') : undefined,
              run: () => {
                store.getState().setSelection([...this.deps.tokensIn(measure.id)]);
                store.getState().closeMeasurePopover();
              },
            }]
          : []),
        { label: t('common.delete'), icon: 'trash-2', destructive: true, run: () => store.getState().removeObjects([measure.id]) },
      ],
      beginGesture: () => beginHistoryTransaction(store),
      endGesture: () => endHistoryTransaction(store),
      place: (size) => this.place(measure.id, size),
      close: () => store.getState().closeMeasurePopover(),
    };
  }

  /** Si sigue a un token (`FollowsToken` de Atlas): prendido, va con el token sobre el que empieza; un aura que se suelta queda como el círculo que muestra. */
  private follows(measure: KeptMeasure, state: ViewAtlasState): LightPanelField {
    const { store } = this.deps.atlas;
    const follows = isAura(measure) || isFollower(measure);
    const start = measure.points[0];
    const under = start && state.grid ? tokenAtStart(start, Object.values(state.objects.tokens), state.grid)?.id ?? null : null;
    const unavailable = follows || under !== null ? undefined : t('measure.noTokenUnder');
    return {
      id: 'follows', section: 1, type: 'toggle', label: t('measure.followsToken'), value: follows, disabled: unavailable !== undefined, hint: unavailable,
      set: (on) => {
        const now = store.getState();
        if (on) {
          const token = under === null ? undefined : now.objects.tokens[under];
          if (token && !follows) now.patchObject('measures', measure.id, { follows: token.id, anchor: anchorOf(token) });
          return;
        }
        if (!isAura(measure)) {
          now.patchObject('measures', measure.id, { follows: undefined, anchor: undefined });
          return;
        }
        const token = now.objects.tokens[measure.follows];
        const { grid } = now;
        const points = token && grid ? auraPoints(token, auraCells(measure.aura, this.deps.atlas.measurement().unitDistance), grid, auraDirection(measure)) : undefined;
        now.patchObject('measures', measure.id, { follows: undefined, aura: undefined, ...(points && { points }) });
      },
    };
  }

  /** El ancho de una línea, en celdas enteras (`LineWidth` de Atlas). La regla hace igual de ancha la próxima. */
  private width(measure: KeptMeasure, state: ViewAtlasState): LightPanelField {
    const { store } = this.deps.atlas;
    const size = state.grid?.size ?? 0;
    const cells = size > 0 ? Math.min(MAX_LINE_WIDTH, Math.max(1, Math.round(lengthInCells(measure.width ?? size, size)))) : 1;
    const settings = this.deps.atlas.measurement();
    return {
      id: 'width', section: 1, type: 'slider', label: t('measure.width'), display: settings.mode === 'abstract' ? rangeBandName(cells, []) : formatDistance(cells, settings),
      disabled: size <= 0, value: cells, min: 1, max: MAX_LINE_WIDTH, step: 1,
      set: (next) => {
        store.getState().patchObject('measures', measure.id, { width: next * size });
        store.getState().setMeasureTool({ lineWidth: next });
      },
    };
  }

  /** Al lado de su marca: en el borde del token sobre el que está, o en su origen (`MeasurePopover` de Atlas). */
  private place(id: string, size: { width: number; height: number }): { x: number; y: number } {
    const state = this.deps.atlas.store.getState();
    const measure = keptMeasure(state, id);
    if (!measure) return { x: 0, y: 0 };
    if (this.side?.id !== id) this.side = { id, choice: null };
    const side = this.side;
    const { viewport, canvas } = this.deps;
    const spot = (state.grid && rimSpots(measureList(state.objects.measures), state.objects.tokens, state.grid).get(id)) ?? measureHandlePoint(measure);
    const zoom = viewport.scale.x;
    const map = canvas.getBoundingClientRect();
    const at = viewport.toScreen(spot.x, spot.y);
    const anchor = { x: map.left + at.x, y: map.top + at.y * map.height / viewport.screenHeight };
    const input = {
      anchor,
      markerClearance: MEASURE_HANDLE_RADIUS * mapMarkerScale(zoom) * zoom + GAP,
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
