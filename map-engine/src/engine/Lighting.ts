import { Matrix, type Application, type Container, type Texture } from 'pixi.js';
import type { ExploredEdit } from '../atlas/lighting/exploredEdits';
import { ExploredMemory } from '../atlas/pixi/lighting/ExploredMemory';
import { exploredShapes, type ExploredShapes } from '../atlas/vision/exploredShapes';
import { RevealedAreas } from './RevealedAreas';
import { ShroudBarriers } from './ShroudBarriers';
import { lightLevelAt } from '../atlas/vision/lightLevels';
import { LightReaches } from '../atlas/vision/lightReaches';
import { computeVisibility, pointInPolygon } from '../atlas/vision/visibility';
import { seenSpots, type SeenSpot } from '../atlas/vision/perception';
import { edgeReach, NO_LIT_SENSES, v20Rules, type LitSenses } from './v20Senses';
import { computeTokenPixelSize } from '../atlas/pixi/token-renderer/tokenSizing';
import type { Viewport } from 'pixi-viewport';
import type { UnlitGrid } from '../atlas/grid/gridLightingMark';
import { MIN_SOFTNESS, worldTexel } from '../atlas/lighting/lightingConstants';
import { LightingEngine } from '../atlas/pixi/lighting/engine/LightingEngine';
import type { EngineLight, EngineZone } from '../atlas/pixi/lighting/engine/types';
import { lightZoneList } from '../atlas/lighting/lightZones';
import { requestRender } from '../atlas/pixi/RenderScheduler';
import { frameTime } from '../atlas/pixi/utils/animationFrames';
import { cameraBox, grownBox } from '../atlas/pixi/utils/shownView';
import { activeLights, engineLight } from '../atlas/vision/lightSources';
import { sourcesInDarkness } from '../atlas/vision/magicalDarkness';
import { computeSight, sightSources, SightCache, SEES_ALL, type AmbientLight, type LightReach, type Sight } from '../atlas/vision/sight';
import { GM_SIGHT_POLICY, ownPolicy, sceneHasVision, type SightPolicy } from '../atlas/vision/tokenSightPolicy';
import type { TokenEntity } from '../atlas/types';
import { lightSourcesOf, tokensOf } from './atlasStore';
import type { MapPin, MapToken, SceneState, SceneStore } from './sceneStore';
import { playerOpenings } from './windowIcons';
import { doorsInSight, mapShownAt } from '../atlas/vision/doorSight';
import { blockingWalls, isDecor, lightingBarriers } from './decor';
import { eyes as eyeLevel, section } from './heights';
import { wallSegments } from './wallSegments';

/** El parpadeo de las luces se mira en lo que se ve más la mitad de su tamaño hacia cada lado, como en Atlas. */
const FLICKER_MARGIN = { share: 0.5 };
/** Radio de la llama de una luz, en celdas: de ahí sale lo blando del borde de sus sombras. */
const FLAME_CELLS = 0.2;
/** Mientras se arrastra un token, lo que ve se graba en la memoria como mucho cada tanto (ms), como en Atlas. */
const EXPLORED_STAMP_MS = 100;

export interface ShroudLight {
  id: string;
  casterId: string;
  exempt: boolean;
  x: number;
  y: number;
  diameter: number;
}

export interface LightingDeps {
  app: Application;
  viewport: Viewport;
  store: SceneStore;
  /** El tamaño del mapa en unidades de mundo, o null si todavía no hay. */
  bounds(): { width: number; height: number } | null;
  /** Los colores del mapa, de donde rebota la luz; null sin imagen. */
  albedo(): Texture | null;
  grid(): UnlitGrid | null;
  /** Lo que ve este token cuenta para quien mira: todos para el narrador, los propios para un jugador. */
  seesFor(token: MapToken): boolean;
  /** Quien mira ve el mapa como jugador: lo que sus tokens no ven queda oculto. */
  playerView(): boolean;
  /** La textura de lo explorado cambió (o dejó de haber). */
  onExploredTexture(texture: Texture | null): void;
  /** Puertas visibles ahora. Sin iluminación dinámica se decide por proximidad y niebla. */
  onDoors(ids: ReadonlySet<string> | null): void;
  /** Los tokens que quien mira no ve ahora: están en lo que no ve o en lo que solo recuerda. */
  onHidden(ids: ReadonlySet<string>): void;
  /** Los tokens que quien mira percibe sin verlos: se dibujan sin imagen ni letras. */
  onSensed(ids: ReadonlySet<string>): void;
  onSight?(visible: (point: { x: number; y: number }) => boolean, seesPin: (pin: MapPin) => boolean): void;
}

/** Si `point` está en lo que los tokens ven ahora mismo (`shapes`: lo que se grabaría en la memoria). */
function seenNow(point: { x: number; y: number }, shapes: ExploredShapes): boolean {
  if (shapes.clip && !shapes.clip.some((polygon) => pointInPolygon(point, polygon))) return false;
  return shapes.polygons.some((polygon) => pointInPolygon(point, polygon));
}

/** Los tokens donde están ahora: uno que se arrastra, por donde va. */
function placedTokens(tokens: SceneState['tokens'], held: ReadonlyMap<string, { x: number; y: number }>): MapToken[] {
  return Object.values(tokens).map((token) => {
    const at = held.get(token.id);
    return at ? { ...token, ...at } : token;
  });
}

/**
 * Las luces de la escena que alumbran ahora, como las pide el motor: las arma Atlas (`activeLights`,
 * `engineLight`), así una luz apagada no alumbra y una con haz alumbra para donde apunta. La luz
 * ambiente que decide si una luz se prende es la de la zona de luz donde está, o la de la escena.
 * Las que llevan los tokens van con ellos. Una luz sin tamaño de llama propio tiene la de siempre.
 */
function engineLights(scene: SceneState, tokens: Record<string, TokenEntity>, grid: SceneState['grid'], ambient: AmbientLight): EngineLight[] {
  const { lights } = scene;
  const { size: cellSize, metersPerCell: unitDistance } = grid;
  const scale = { unitDistance, cellSize };
  return activeLights(lightSourcesOf(lights, unitDistance), tokens, ambient).map((light) => {
    const made = engineLight(light, scale);
    const token = light.key.startsWith('token:') ? scene.tokens[light.key.slice(6)] : undefined;
    made.elevation = token ? eyeLevel(token) : lights[light.key.slice(6)]?.elevation ?? 0;
    return light.emission.sourceRadius === undefined ? { ...made, flame: Math.max(FLAME_CELLS * cellSize, made.dim * MIN_SOFTNESS) } : made;
  });
}

/** La luz ambiente de la escena como la leen las reglas: con sus zonas cuando tiene (`withZones` de Atlas). */
function ambientWithZones(ambient: number, zones: AmbientLight['zones'] & object): AmbientLight {
  return zones.length > 0 ? { ambient, zones } : { ambient };
}

/** Listas estables para no invalidar los cálculos de Atlas en escenas sin iluminación dinámica. */
const NO_WALLS = [] as const;
const NO_ZONES: readonly EngineZone[] = [];

/**
 * Las zonas de luz como las dibuja el motor, como las arma Atlas (`SceneModelBuilder`): con un
 * borde suave de media celda más allá del contorno.
 */
function engineZones(zones: SceneState['lightZones'], cellSize: number): readonly EngineZone[] {
  const list = lightZoneList(zones).map(({ polygon, ambient, ambientColor }) => ({ polygon, ambient, ...(ambientColor && { ambientColor }), soft: cellSize / 2 }));
  return list.length > 0 ? list : NO_ZONES;
}

/**
 * Luces, sombras y visión de una escena, con el motor de iluminación de Atlas.
 *
 * Acá solo se arma lo que el motor pide (paredes, luces y qué ve cada token) a partir del estado
 * de la escena, y se le avisa de la cámara en cada cuadro. El motor dibuja su capa encima del
 * mapa y los tokens: ilumina lo que hay debajo y, para un jugador, tapa lo que sus tokens no ven.
 *
 * Lo que los tokens ven se va grabando en la memoria de lo explorado (`ExploredMemory` de Atlas):
 * lo ya visto queda a la vista, apagado, aunque ningún token lo vea ahora. Los tokens ajenos que
 * están en lo que solo se recuerda no se le muestran a un jugador.
 */
export class Lighting {
  private readonly engine: LightingEngine;
  private readonly sightCache = new SightCache();
  private readonly reaches = new LightReaches();
  private readonly shroudBarriers = new ShroudBarriers();
  private readonly memory: ExploredMemory;
  private readonly revealed: RevealedAreas;
  private manualOnly = false;
  private hidden: ReadonlySet<string> = new Set();
  private readonly unsubscribe: () => void;
  private confirmedSight = false;
  /** Posiciones transitorias que participan de la visión fuera de exploración. */
  private readonly held = new Map<string, { x: number; y: number }>();
  private lights: { from: SceneState['lights']; tokens: Record<string, TokenEntity>; grid: SceneState['grid']; ambient: AmbientLight; list: EngineLight[] } | null = null;
  /** Los tokens como los lee Atlas, con los que se arrastran por donde van; el mismo objeto mientras no cambien. */
  private placed: { from: SceneState['tokens']; held: string; tokens: Record<string, TokenEntity> } | null = null;
  /**
   * Con qué tokens ve quien mira como jugador (`ownPolicy` de Atlas): los suyos que ven y no están
   * ocultos. El mismo objeto siempre: Atlas guarda cuentas por política.
   */
  /** Las huellas de las fichas propias que quedaron a oscuras; la misma lista mientras no cambien. */
  private sensed: ReadonlySet<string> = new Set();
  private lit: LitSenses = NO_LIT_SENSES;
  private litKey = '';
  private spots: { key: string; walls: unknown; list: SeenSpot[] } | null = null;
  private readonly playerPolicy: SightPolicy = ownPolicy((token) => this.mine(token), (token) => this.mine(token));
  /** La luz ambiente como la leen las reglas: la de la escena, con sus zonas si tiene; el mismo objeto mientras no cambien. */
  private ambient: { level: number; zones: SceneState['lightZones']; light: AmbientLight } | null = null;
  private zones: { from: SceneState['lightZones']; cellSize: number; list: readonly EngineZone[] } | null = null;
  private dirty = true;
  private spatial = false;

  /** En cenital Atlas compone las herramientas sobre Three. La visión sigue calculándose. */
  useSpatialMap(on: boolean): void {
    this.spatial = on;
    this.engine.setEnabled(false);
    this.refresh();
  }
  // La vista espacial usa el mismo corte que la niebla, incluso durante el arrastre.
  // No usar onSight para esto: dispara descubrimientos al confirmar la posición.
  projection: { player: boolean; openings: ReturnType<typeof playerOpenings>; visible: (point: { x: number; y: number }) => boolean;
    lights: readonly EngineLight[]; level: (point: { x: number; y: number }) => string } | null = null;
  private shrouds: readonly ShroudLight[] = [];

  // Las fuentes del encuentro usan el motor de Atlas sin entrar en el historial
  // de luces permanentes ni en el editor del narrador.
  /** Los sentidos que cada ficha tiene encendidos por un poder, mientras dure (`[id de ficha, ids de sentido]`). */
  setSenses(lit: ReadonlyArray<readonly [string, readonly string[]]>): void {
    const key = lit.map(([id, senses]) => `${id}=${senses.join(',')}`).sort().join('|');
    if (key === this.litKey) return;
    this.litKey = key;
    this.lit = lit.length ? new Map(lit) : NO_LIT_SENSES;
    this.dirty = true;
  }

  setShrouds(lights: readonly ShroudLight[]): void {
    if (lights.length === this.shrouds.length && lights.every((light, i) => {
      const old = this.shrouds[i]!;
      return light.id === old.id && light.x === old.x && light.y === old.y &&
        light.diameter === old.diameter && light.casterId === old.casterId && light.exempt === old.exempt;
    })) return;
    this.shrouds = lights;
    this.dirty = true;
  }

  constructor(private readonly deps: LightingDeps) {
    this.engine = new LightingEngine(deps.app.renderer);
    this.revealed = new RevealedAreas(deps.app.renderer, texture => {
      this.engine.setExplored(texture);
      requestRender(deps.app);
    });
    this.memory = new ExploredMemory({
      renderer: deps.app.renderer,
      store: deps.store,
      onTexture: (texture) => {
        this.revealed.setPersonal(texture);
        deps.onExploredTexture(texture);
      },
      onTravel: () => undefined,
      onChange: () => { this.revealed.changed(); requestRender(deps.app); },
      guard: (work) => work(),
      stampEveryMs: EXPLORED_STAMP_MS,
    });
    const { layer } = this.engine;
    layer.onRender = (): void => this.onLayerRender();
    deps.viewport.addChild(layer);
    this.unsubscribe = deps.store.subscribe(() => { this.dirty = true; });
    deps.app.ticker.add(this.tick);
  }

  /** La capa donde se dibuja la iluminación: lo que va debajo o encima de ella se pone contra esta. */
  get layer(): Container {
    return this.engine.layer;
  }

  /** El motor no puede iluminar en este equipo: el mapa se ve sin luces. */
  get failed(): boolean {
    return this.engine.failed;
  }

  /** Algo que no está en el estado cambió (el fondo, quién mira): la escena se arma de nuevo. */
  refresh(): void {
    this.dirty = true;
  }

  /** En exploración, tanto los ojos como la luz y la memoria parten de la posición
   * guardada. Un arrastre recibido de otra pantalla tampoco revela el recorrido. */
  setConfirmedSight(enabled: boolean): void {
    if (enabled === this.confirmedSight) return;
    this.confirmedSight = enabled;
    this.held.clear();
    this.refresh();
  }

  /** El token `id` se arrastra por `point`; null cuando se soltó. */
  hold(id: string, point: { x: number; y: number } | null): void {
    if (this.confirmedSight) return;
    if (point) this.held.set(id, point);
    else if (!this.held.delete(id)) return;
    this.dirty = true;
  }

  /** La mesa del narrador solo publica trazos explícitos, incluso en previsualización. */
  setSceneMemory(narrator: boolean, manual: string | null): void {
    this.manualOnly = narrator;
    void this.revealed.setOverlay(narrator ? null : manual);
    this.refresh();
  }

  /** En la mesa, la base son los trazos manuales. La memoria ajena solo se superpone al dibujar. */
  setPreviewMemory(mask: string | null): void {
    if (this.manualOnly) void this.revealed.setOverlay(mask);
  }

  /** Edita la memoria a mano: un trazo que revela u olvida, o el mapa entero. Devuelve si cambió algo. */
  editExplored(edit: ExploredEdit): boolean {
    return this.deps.store.getState().lighting.enabled && this.memory.edit(edit);
  }

  /** Olvida todo lo explorado. */
  resetExplored(): void {
    // Un reinicio de la mesa invalida también las pinceladas pendientes y su historial.
    this.memory.cancelSaves();
    this.memory.beforeMapUnload();
    this.memory.take(null, true);
    void this.revealed.setOverlay(null);
    this.refresh();
  }

  /** Toma una memoria guardada en otra pantalla: la reemplaza (`replace`) o se suma a lo visto acá. */
  takeExplored(mask: string | null, replace: boolean): void {
    this.memory.take(mask, replace);
  }

  /** La escena se cierra: lo explorado que esperaba su turno para guardarse sale ahora. */
  flushExplored(): void {
    this.memory.beforeMapUnload();
  }

  destroy(): void {
    this.unsubscribe();
    this.deps.app.ticker.remove(this.tick);
    this.memory.destroy();
    this.revealed.destroy();
    this.engine.destroy();
  }

  private readonly tick = (): void => {
    if (this.dirty) {
      this.dirty = false;
      this.update();
      requestRender(this.deps.app);
    }
    // Lo que un arrastre vio y esperaba su turno entra en la memoria.
    if (this.memory.stampDue(this.held.size > 0 ? performance.now() : undefined)) this.revealed.changed();
    this.revealed.update();
    if (!this.engine.layer.visible || !this.engine.busy()) return;
    const camera = cameraBox(this.deps.viewport);
    const view = camera ? grownBox(camera, FLICKER_MARGIN) : undefined;
    if (this.engine.animate(frameTime(this.deps.app.ticker), view)) requestRender(this.deps.app);
  };

  private update(): void {
    const state = this.deps.store.getState();
    const bounds = this.deps.bounds();
    const dynamic = state.lighting.enabled;
    const hasDarkness = this.shrouds.some(light => !light.exempt);
    if ((!dynamic && !hasDarkness) || !bounds || this.engine.failed) {
      this.projection = { player: this.deps.playerView(), visible: () => !dynamic && !hasDarkness,
        openings: this.spatial && this.deps.playerView() && !dynamic && !hasDarkness ? playerOpenings(state.walls) : [],
        lights: [], level: () => 'bright' };
      this.engine.setEnabled(false);
      // Ocultar un token es una decisión del narrador, incluso en escenas sin iluminación.
      const hidden = new Set<string>();
      if (this.deps.playerView()) {
        for (const token of Object.values(state.tokens)) if (token.hidden) hidden.add(token.id);
      }
      if (this.deps.playerView()) this.deps.onDoors(state.lighting.enabled ? new Set() : null);
      this.hide(hidden);
      this.sense(new Set());
      if (this.deps.playerView()) {
        const clear = !dynamic && !hasDarkness;
        this.deps.onSight?.(() => clear, clear ? this.pinSight(state) : () => false);
      }
      return;
    }
    this.engine.setEnabled(!this.spatial);
    const playerView = this.deps.playerView();
    this.engine.setMode(playerView ? 'player' : 'gm');

    const cellSize = state.grid.size;
    const level = dynamic ? state.lighting.ambient : 1;
    if (this.ambient?.level !== level || this.ambient.zones !== state.lightZones) {
      this.ambient = { level, zones: state.lightZones, light: ambientWithZones(level, lightZoneList(state.lightZones)) };
    }
    const ambient = dynamic ? this.ambient.light : { ambient: 1 };
    if (this.zones?.from !== state.lightZones || this.zones.cellSize !== cellSize) {
      this.zones = { from: state.lightZones, cellSize, list: engineZones(state.lightZones, cellSize) };
    }
    const tokens = this.placedTokens(state.tokens);
    if (this.lights?.from !== state.lights || this.lights.tokens !== tokens || this.lights.grid !== state.grid || this.lights.ambient !== ambient) {
      this.lights = { from: state.lights, tokens, grid: state.grid, ambient, list: engineLights(state, tokens, state.grid, ambient) };
    }
    // Las paredes se sellan en sus uniones para que la luz no se cuele; mismo arreglo mientras no cambien.
    const barriers = blockingWalls(state);
    const segments = wallSegments(barriers);
    const base = dynamic ? lightingBarriers(barriers, worldTexel(bounds)) : NO_WALLS;

    // Quién ve y cómo lo dice Atlas (`sightSources`): cada token con su alcance, su ángulo y sus sentidos.
    // El narrador ve con todos, también con los ocultos; un jugador, con los suyos.
    const scale = { unitDistance: state.grid.metersPerCell, cellSize };
    const placed = dynamic ? this.lights.list : [];
    const shadow = this.shrouds.length ? this.shroudBarriers.resolve(this.shrouds, placed, scale, base) : null;
    const walls = shadow?.walls ?? base;
    const emitters = shadow?.emitters ?? placed;
    const ordinary = this.reaches.sync(emitters, walls);
    const lights = shadow ? [...emitters, ...shadow.darkness] : placed;
    const reaches = shadow ? [...ordinary, ...shadow.areas] : ordinary;
    const policy = playerView ? this.playerPolicy : GM_SIGHT_POLICY;
    // Los sentidos son los de V20; toda ficha que ve tiene además tacto.
    const rules = v20Rules(cellSize, state.grid.metersPerCell, this.lit);
    const eyes = sightSources(tokens, scale, bounds, rules, policy);
    // Cada origen aporta su propia visión. Un seguidor con ojos propios no hereda
    // la inmunidad del invocador, aunque los controle el mismo jugador.
    this.sightCache.useWalls(walls);
    this.sightCache.retain(new Set(eyes.map(source => source.tokenId)));
    let sight: Sight;
    if (!dynamic && (!hasDarkness || !eyes.length)) {
      sight = SEES_ALL;
    } else if (!eyes.length || (!shadow && !walls.some(w => w.wallHeight !== undefined || w.elevation !== undefined))) {
      sight = computeSight(sourcesInDarkness(eyes, ambient, reaches), walls, this.sightCache, sceneHasVision(tokens));
    } else {
      const regions = eyes.flatMap(eye => {
        const areas = shadow?.all.filter((_, i) => this.shrouds[i]!.casterId !== eye.tokenId) ?? [];
        const sources = sourcesInDarkness([eye], ambient, shadow ? [...ordinary, ...areas] : ordinary);
        const slice = section(shadow?.wallsFor(areas) ?? walls, eyeLevel(state.tokens[eye.tokenId]!));
        return computeSight(sources, slice, this.sightCache).regions;
      });
      sight = { all: false, regions };
    }

    // Como en Atlas (`seenSpots`): quien mira siempre ve sus fichas, también paradas a oscuras.
    // Se muestra solo la huella de la ficha, cortada por las paredes, con la luz que haya ahí.
    const found: SeenSpot[] = playerView && !sight.all ? seenSpots(sight, ambient, reaches, tokens, cellSize, walls, { policy }) : [];

    const doors = playerView ? doorsInSight(segments, sight, ambient, reaches) : undefined;
    if (doors) this.deps.onDoors(doors);
    // Una ventana no es una puerta que se pueda pedir abrir. Solo se marca
    // cuando su centro está a la vista con la luz y los sentidos actuales.
    const openings = doors && this.spatial
      ? playerOpenings(state.walls, doors, mapShownAt(sight, ambient, reaches)) : [];
    if (dynamic) this.memory.sync(bounds, state.exploredMask);
    const explored = exploredShapes(sight, ambient, reaches);
    if (dynamic && explored && !this.manualOnly && playerView && state.lighting.exploredMemory !== false) {
      this.memory.record(explored, this.held.size > 0 ? performance.now() : undefined);
      this.revealed.changed();
    }
    // Usar la misma visión actual para los retratos y los puntos de interés.
    // La máscara de lo recordado nunca dispara un descubrimiento.
    const visible = (point: { x: number; y: number }): boolean => {
      if (this.shrouds.length && lightLevelAt(point, ambient, reaches) === 'magical-dark' &&
          !explored?.except?.unless.some(p => pointInPolygon(point, p))) return false;
      return sight.all || !!(explored && seenNow(point, explored));
    };
    const hidden = new Set<string>();
    const sensed = new Set<string>();
    if (playerView) {
      // Desviación de Atlas a propósito: Atlas mira el centro de la otra ficha, así que el tamaño de
      // una criatura cambiaba cuándo se la percibía. El tacto va de borde a borde: alcanza con que el
      // borde más cercano de la otra ficha esté a su alcance y sin pared en el medio. A esa ficha se
      // le muestra la huella entera (como `seenSpots`), no solo la parte que entra en el disco.
      const radiusOf = (token: MapToken): number => computeTokenPixelSize(cellSize, token.size || 1) / 2;
      const reachOf = (token: MapToken): number => edgeReach(token.vision, this.lit.get(token.id)) / state.grid.metersPerCell * cellSize;
      const all = placedTokens(state.tokens, this.held);
      const mine = sight.all ? [] : all.filter(t => !t.hidden && !isDecor(t) && this.deps.seesFor(t) && eyes.some(eye => eye.tokenId === t.id));
      const touched = (token: MapToken): boolean => {
        const radius = radiusOf(token);
        return mine.some(eye => {
          const dx = eye.x - token.x, dy = eye.y - token.y;
          const far = Math.hypot(dx, dy);
          if (far === 0 || far - radius - radiusOf(eye) > reachOf(eye)) return false;
          const step = Math.min(radius, far) / far;
          return visible({ x: token.x + dx * step, y: token.y + dy * step });
        });
      };
      // Una ficha que se toca y que ningún sentido preciso ve se percibe, no se ve: se dibuja sin
      // imagen ni letras (lo que Atlas hace con un sentido impreciso, `precise: false`).
      let precise: ExploredShapes | null | undefined;
      const seen = (token: MapToken): boolean => {
        if (precise === undefined) precise = exploredShapes({ all: false, regions: sight.all ? [] : sight.regions.filter(region => region.sense.precise) }, ambient, reaches);
        return !!precise && seenNow(token, precise);
      };
      for (const token of all) {
        if (token.hidden) { hidden.add(token.id); continue; }
        if (isDecor(token) || this.deps.seesFor(token)) continue;
        if (touched(token)) { if (!seen(token)) sensed.add(token.id); found.push({ x: token.x, y: token.y, radius: radiusOf(token), polygon: computeVisibility(token, radiusOf(token), walls, undefined, 'sight') }); }
        else if (!visible(token)) hidden.add(token.id);
      }
    }
    this.hide(hidden);
    this.sense(sensed);
    // La misma lista mientras no cambien las huellas, para no rehacer el dibujo.
    const spotsKey = found.map(spot => `${spot.x},${spot.y},${spot.radius}`).join('|');
    if (this.spots?.key !== spotsKey || this.spots.walls !== walls) this.spots = { key: spotsKey, walls, list: found };
    const spots = this.spots.list;
    if (playerView && !this.held.size) this.deps.onSight?.(visible, this.pinSight(state, sight, ambient, reaches));

    this.projection = { player: playerView, openings, visible, lights, level: point => lightLevelAt(point, ambient, reaches) };
    this.engine.update({
      bounds,
      albedo: this.deps.albedo(),
      walls,
      lights,
      sight,
      spots,
      sightRadius: cellSize * 0.5,
      cellSize,
      ambient: level,
      zones: dynamic ? this.zones.list : NO_ZONES,
      ...(dynamic && state.lighting.ambientColor !== undefined && { ambientColor: state.lighting.ambientColor }),
      exploredMemory: dynamic && state.lighting.exploredMemory !== false,
    });
  }

  /** La distancia y la línea de visión deben corresponder al mismo personaje o
   * seguidor. Un aliado cercano detrás de un muro no presta su alcance a otro. */
  private pinSight(
    state: SceneState,
    sight: Sight = SEES_ALL,
    ambient: AmbientLight = { ambient: 1 },
    reaches: readonly LightReach[] = [],
  ): (pin: MapPin) => boolean {
    const pixelsPerMeter = state.grid.size / state.grid.metersPerCell;
    const visible = mapShownAt(sight, ambient, reaches);
    const observers = Object.values(state.tokens).filter(t => !t.hidden && !isDecor(t) && this.deps.seesFor(t));
    const byToken = new Map<string, typeof visible>();
    return pin => {
      if (!pin.revealMeters) return visible(pin);
      const radius = pin.revealMeters * pixelsPerMeter;
      return observers.some(token => {
        if (Math.hypot(token.x - pin.x, token.y - pin.y) > radius) return false;
        if (sight.all) return visible(pin);
        let sees = byToken.get(token.id);
        if (!sees) {
          const regions = sight.regions.filter(region => region.tokenId === token.id);
          sees = mapShownAt({ all: false, regions }, ambient, reaches);
          byToken.set(token.id, sees);
        }
        return sees(pin);
      });
    };
  }

  /** El token de Atlas `token` es de quien mira. */
  private mine(token: TokenEntity): boolean {
    const own = this.deps.store.getState().tokens[token.id];
    return !!own && this.deps.seesFor(own);
  }

  /** Los tokens como los lee Atlas, con los que se arrastran puestos por donde van. */
  private placedTokens(tokens: SceneState['tokens']): Record<string, TokenEntity> {
    if (this.held.size === 0) return tokensOf(tokens);
    const held = [...this.held].map(([id, at]) => `${id}:${at.x},${at.y}`).join('|');
    if (this.placed?.from !== tokens || this.placed.held !== held) {
      const record = { ...tokensOf(tokens) };
      for (const [id, at] of this.held) if (record[id]) record[id] = { ...record[id]!, ...at };
      this.placed = { from: tokens, held, tokens: record };
    }
    return this.placed.tokens;
  }

  private sense(ids: ReadonlySet<string>): void {
    if (ids.size === this.sensed.size && [...ids].every((id) => this.sensed.has(id))) return;
    this.sensed = ids;
    this.deps.onSensed(ids);
  }

  private hide(ids: ReadonlySet<string>): void {
    if (ids.size === this.hidden.size && [...ids].every((id) => this.hidden.has(id))) return;
    this.hidden = ids;
    this.deps.onHidden(ids);
  }

  /** El motor necesita la cámara del cuadro que se está por dibujar. */
  private onLayerRender(): void {
    const { viewport } = this.deps;
    const worldToScreen = new Matrix(viewport.scale.x, 0, 0, viewport.scale.y, viewport.x, viewport.y);
    this.engine.setView(worldToScreen.invert(), viewport.scale.x);
    this.engine.setGrid(this.deps.grid());
  }
}
