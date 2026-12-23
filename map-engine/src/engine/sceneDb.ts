import { readFrames, type PortraitFrames } from './portraitFrames';
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { GridType } from '../atlas/grid/GridSystem';
import { runUntracked } from '../atlas/stores/history';
import { readSceneLighting } from '../atlas/lighting/sceneLightingOptions';
import { readSceneWeather, type SceneWeather } from '../atlas/lighting/sceneWeather';
import { readRemoteLaser, type LaserState } from './Laser';
import { doorRequests, type DoorPrompt } from './doorRequests';
import type { MapView } from './MapView';
import { fogLookForFile, readFogLook, type FogLook } from '../atlas/fog/fogLook';
import { DEFAULT_GRID_ALPHA } from './sceneStore';
import type { DrawingStroke, FogOperation, KeptMeasure, LightEmission, LightZone, MapLight, MapPin, MapToken, MapWall, SceneGrid, SceneLight, SheetSpeed, TextElement, TokenChanges, TokenVision } from './sceneStore';
import { readMeasure } from '../atlas/measure/keptMeasures';
import { sceneAssetUrl } from './sceneAssets';
import { dragPositions, tokenDragSender } from './tokenDragSync';

/** Sin noticias de un arrastre ajeno por este tiempo, el token vuelve a su lugar guardado. */
const REMOTE_DRAG_TIMEOUT_MS = 2500;
/** Cada cuánto, como mucho, se guardan los cambios de paredes, luces e iluminación. */
const SAVE_INTERVAL_MS = 150;
/** Cuántas filas se borran por pedido: los ids viajan en la dirección, que tiene un largo máximo. */
const DELETE_BATCH = 100;

export type SceneRole = 'narrator' | 'player';
export type SceneStatus = 'wip' | 'ready' | 'in_game' | 'archived';

export interface SceneInfo {
  id: string;
  chronicleId: string;
  name: string;
  status: SceneStatus;
  backgroundUrl: string | null;
  volume?: Record<string, unknown>;
}

export interface NewToken {
  name: string;
  x: number;
  y: number;
  size?: number;
  color?: number;
  imageUrl?: string | null;
  characterSheetId?: string | null;
  resource?: MapToken['resource'];
  /** Lo demás de un token, para una copia de otro: cómo ve, la luz que lleva, si está oculto, su placa, su altura y su giro. */
  vision?: TokenVision;
  light?: LightEmission;
  hidden?: boolean;
  showNameplate?: boolean;
  elevation?: number;
  portraitFrames?: PortraitFrames;
  bodyHeight?: number;
  eyeHeight?: number;
  rotation?: number;
  speed?: number;
  speedKind?: string;
}

export interface ScenePatch {
  name?: string;
  status?: SceneStatus;
  backgroundUrl?: string | null;
  /** Cómo se ve la niebla (`FogLook` de Atlas). */
  fogLook?: FogLook;
  grid?: Omit<SceneGrid, 'alpha'>;
  /** Porcentaje de visibilidad, independiente de la calibración de la imagen. */
  gridOpacity?: number;
}

/** La escena no existe o quien pregunta no puede verla (para un jugador: no está en juego). */
export class SceneUnavailableError extends Error {
  constructor() {
    super('scene-unavailable');
    this.name = 'SceneUnavailableError';
  }
}

export interface ScenePing {
  x: number;
  y: number;
  name: string;
  hue: number;
}

export interface OpenSceneOptions {
  localApi?: string | null;
  client: SupabaseClient;
  sceneId: string;
  view: MapView;
  /** Un cambio no se pudo guardar; lo que se veía volvió a lo guardado. */
  onError?(message: string, error: unknown): void;
  /** El nombre, el estado o el fondo de la escena cambiaron. */
  onSceneChange?(scene: SceneInfo): void;
  /** La escena dejó de estar disponible para quien mira (el narrador la sacó de juego o la borró). */
  onClosed?(): void;
  onDoorPrompt?(doorId: string, prompt: DoorPrompt | null): void;
  onDoorNotice?(message: string): void;
  onTokenSaved?(id: string): void;
  onPlayerMemory?(): void;
  onPing?(ping: ScenePing): void;
}

export interface OpenScene {
  readonly role: SceneRole;
  readonly scene: SceneInfo;
  forgetAllExplored(): Promise<void>;
  ownsSheet(id: string): boolean;
  /** null permite movimiento libre, undefined bloquea hasta conocer el turno. */
  setControl(followers: string[], turnToken: string | null | undefined): boolean;
  controlsToken(token: MapToken): boolean;
  /** Si quien mira puede mover este token. */
  canMove(token: MapToken): boolean;
  /** Contar a los demás cómo está el puntero láser de quien mira. */
  sendLaser(state: LaserState): void;
  sendPing(ping: ScenePing): void;
  /** Pide al narrador abrir la puerta, sin modificar la escena desde el jugador. */
  requestDoor(doorId: string, tokenId: string): void;
  /** Avisar a los demás que el token `id` se arrastra por `x`, `y`. */
  sendDrag(id: string, x: number, y: number): void;
  /** Guardar que el token `id` quedó en `x`, `y`. */
  dropToken(id: string, x: number, y: number, travel?: { p_turn: string; p_meters: number; p_notice: string | null } |
    { p_turn: string; p_meters: number; p_step: number; p_spent: number }): Promise<unknown>;
  addToken(token: NewToken): Promise<MapToken>;
  /** Suma varios tokens de una vez (las copias de un pegado o un duplicado), en el orden dado. */
  addTokens(tokens: NewToken[]): Promise<MapToken[]>;
  removeToken(id: string): Promise<void>;
  /** Cambia lo mismo en esos tokens (su tamaño, su anillo, su visión…) y lo guarda; si no se puede, vuelven a como estaban. */
  updateTokens(ids: string[], changes: TokenChanges): Promise<void>;
  updateScene(patch: ScenePatch): Promise<void>;
  close(): Promise<void>;
}

interface SceneRow {
  memory_epoch: number;
  encounter_id: string | null;
  id: string;
  chronicle_id: string;
  name: string;
  status: SceneStatus;
  grid_type: GridType;
  grid_size: number;
  grid_opacity: number;
  grid_meters_per_cell: number;
  grid_offset_x: number;
  grid_offset_y: number;
  background_url: string | null;
  volume?: Record<string, unknown> | null;
  /** Cómo se ve la niebla, como lo guarda Atlas en su archivo (`fogLookForFile`); null, lisa. */
  fog_look?: unknown;
  lighting_enabled: boolean;
  ambient: number;
  /** El color de la luz ambiental (`#rrggbb`); null, blanca. */
  ambient_color: string | null;
  /** Los demás ajustes de iluminación (`LIGHTING_SETTINGS`); null, los de siempre. */
  lighting_settings?: Record<string, unknown> | null;
  /** El clima (`SceneWeather` de Atlas); null, despejado. */
  weather: unknown;
}

interface WallRow {
  elevation?: number | null;
  wall_height?: number | null;
  id: string;
  scene_id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  type: MapWall['type'];
  is_open: boolean;
  locked: boolean;
  secret: boolean;
  direction: MapWall['direction'] | null;
  blocks: MapWall['blocks'] | null;
  passable: boolean;
  limited: boolean;
  chain_id: string | null;
  floor: MapWall['floor'] | null;
  tags?: string[] | null;
}

interface LightRow {
  elevation?: number | null;
  id: string;
  scene_id: string;
  x: number;
  y: number;
  bright: number;
  dim: number;
  color: string;
  intensity: number;
  animation: MapLight['animation'];
  hidden: boolean;
  rotation: number | null;
  angle: number | null;
  inner_angle: number | null;
  kind: MapLight['kind'] | null;
  preset: string | null;
  source_radius: number | null;
  darkness: boolean;
  priority: number | null;
  active_below_ambient: number | null;
  tags?: string[] | null;
}

interface FogRow {
  id: string;
  scene_id: string;
  ts: number;
  erasing: boolean;
  /** La forma del trazo: su `type` y lo que ese tipo lleva. */
  shape: Record<string, unknown>;
}

interface LightZoneRow {
  id: string;
  scene_id: string;
  polygon: { x: number; y: number }[];
  ambient: number;
  ambient_color: string | null;
  name: string | null;
}

interface ExploredRow {
  memory_epoch: number;
  revision?: number;
  /** La imagen de lo explorado, hecha una dirección `data:`; null cuando no hay nada. */
  mask: string | null;
}

interface TokenRow {
  id: string;
  updated_at?: string;
  scene_id: string;
  name: string;
  x: number;
  y: number;
  size: number;
  color: number;
  image_url: string | null;
  character_sheet_id: string | null;
  resource?: MapToken['resource'] | null;
  /** `TokenVision` de Atlas; null es "ve si representa una ficha". */
  vision: TokenVision | null;
  /** `LightEmission` de Atlas, con alcances en metros; null es que no lleva luz. */
  light: LightEmission | null;
  hidden: boolean;
  show_nameplate: boolean;
  /** Altura sobre el piso, en metros; null es en el piso. */
  elevation: number | null;
  portrait_frames?: PortraitFrames | null;
  body_height?: number | null;
  eye_height?: number | null;
  /** Giro, en grados; null es sin girar. */
  rotation: number | null;
  /** Las velocidades que calculó su ficha ([{ name, speed }], en metros): las pone la base de datos, acá no se escriben. */
  speeds?: unknown;
  /** Velocidad escrita a mano, en metros; null es la de su ficha. */
  speed: number | null;
  /** Cuál de las velocidades de su ficha eligió; null es la primera. */
  speed_kind: string | null;
}

/** Las velocidades de una ficha como llegan en la fila; lo que no se sabe leer no cuenta. */
function speedsFromRow(raw: unknown): SheetSpeed[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw.flatMap((entry): SheetSpeed[] => {
    const { name, speed } = (typeof entry === 'object' && entry !== null ? entry : {}) as Record<string, unknown>;
    return typeof name === 'string' && name.trim() !== '' && typeof speed === 'number' && speed > 0 && Number.isFinite(speed) ? [{ name: name.trim(), speed }] : [];
  });
}

const readSceneRow = (row: SceneRow, assetUrl: ReturnType<typeof sceneAssetUrl>): SceneInfo => ({
  id: row.id,
  chronicleId: row.chronicle_id,
  name: row.name,
  status: row.status,
  backgroundUrl: assetUrl(row.background_url),
  ...(row.volume ? { volume: row.volume } : {}),
});

const gridFromRow = (row: SceneRow): SceneGrid => ({
  type: row.grid_type,
  size: row.grid_size,
  alpha: row.grid_opacity == null ? DEFAULT_GRID_ALPHA : row.grid_opacity / 100,
  metersPerCell: row.grid_meters_per_cell ?? 1,
  offsetX: row.grid_offset_x,
  offsetY: row.grid_offset_y,
});

const tokenFrames = (row: TokenRow) => {
  const portraitFrames = readFrames(row.portrait_frames);
  return portraitFrames ? { portraitFrames } : {};
};

const readTokenRow = (row: TokenRow, assetUrl: ReturnType<typeof sceneAssetUrl>): MapToken => ({
  id: row.id,
  name: row.name,
  x: row.x,
  y: row.y,
  size: row.size,
  color: row.color,
  imageUrl: assetUrl(row.image_url),
  characterSheetId: row.character_sheet_id,
  ...(row.resource && { resource: row.resource }),
  ...(row.vision && { vision: row.vision }),
  ...(row.light && { light: row.light }),
  ...(row.hidden && { hidden: true }),
  ...(row.show_nameplate && { showNameplate: true }),
  ...(typeof row.elevation === 'number' && row.elevation !== 0 && { elevation: row.elevation }),
  ...tokenFrames(row),
  ...(row.body_height != null && { bodyHeight: row.body_height }),
  ...(row.eye_height != null && { eyeHeight: row.eye_height }),
  ...(typeof row.rotation === 'number' && { rotation: row.rotation }),
  ...(speedsFromRow(row.speeds) && { speeds: speedsFromRow(row.speeds)! }),
  ...(typeof row.speed === 'number' && row.speed > 0 && { speed: row.speed }),
  ...(typeof row.speed_kind === 'string' && row.speed_kind !== '' && { speedKind: row.speed_kind }),
});

/** La fila de un token nuevo. */
const tokenRowOf = (sceneId: string, token: NewToken): Omit<TokenRow, 'id'> => ({
  scene_id: sceneId,
  name: token.name,
  x: token.x,
  y: token.y,
  size: token.size ?? 1,
  color: token.color ?? 0x808080,
  image_url: token.imageUrl ?? null,
  character_sheet_id: token.characterSheetId ?? null,
  ...(token.resource && { resource: token.resource }),
  vision: token.vision ?? null,
  light: token.light ?? null,
  hidden: !!token.hidden,
  show_nameplate: !!token.showNameplate,
  elevation: token.elevation ?? null,
  ...(token.portraitFrames && { portrait_frames: token.portraitFrames }),
  ...(token.bodyHeight !== undefined && { body_height: token.bodyHeight }),
  ...(token.eyeHeight !== undefined && { eye_height: token.eyeHeight }),
  rotation: token.rotation ?? null,
  speed: token.speed ?? null,
  speed_kind: token.speedKind ?? null,
});

/** Lo que cambia en la fila de un token; lo que se quita vuelve a su valor de fábrica. */
function tokenRowChanges(changes: TokenChanges): Partial<TokenRow> {
  const row: Partial<TokenRow> = {};
  if ('resource' in changes) row.resource = changes.resource ?? null;
  if (changes.name !== undefined) row.name = changes.name;
  if (changes.size !== undefined) row.size = changes.size;
  if (changes.color !== undefined) row.color = changes.color;
  if ('vision' in changes) row.vision = changes.vision ?? null;
  if ('light' in changes) row.light = changes.light ?? null;
  if ('hidden' in changes) row.hidden = !!changes.hidden;
  if ('showNameplate' in changes) row.show_nameplate = !!changes.showNameplate;
  if ('elevation' in changes) row.elevation = changes.elevation ?? null;
  if ('portraitFrames' in changes) row.portrait_frames = changes.portraitFrames ?? null;
  if ('bodyHeight' in changes) row.body_height = changes.bodyHeight ?? null;
  if ('eyeHeight' in changes) row.eye_height = changes.eyeHeight ?? null;
  if ('rotation' in changes) row.rotation = changes.rotation ?? null;
  if ('speed' in changes) row.speed = changes.speed ?? null;
  if ('speedKind' in changes) row.speed_kind = changes.speedKind ?? null;
  return row;
}

/** Los ajustes de iluminación que van juntos en `lighting_settings`: lo de `SceneLighting` de Atlas que no tiene columna propia. */
const LIGHTING_SETTINGS = ['tokenVision', 'exploredMemory', 'sightOnDrop', 'litThreshold', 'exploredColor', 'unexploredColor', 'darkSightLook', 'darkSightTint'] as const;

/** Como los lee Atlas de su archivo (`readSceneLighting`): un color o un aspecto que no entiende se descarta. */
const lightingFromRow = (row: SceneRow): SceneLight => {
  const read = readSceneLighting({ ...(row.lighting_settings ?? {}), enabled: row.lighting_enabled, ambient: row.ambient }) as unknown as Record<string, unknown>;
  const lighting: Record<string, unknown> = { enabled: row.lighting_enabled, ambient: row.ambient };
  if (row.ambient_color) lighting.ambientColor = row.ambient_color;
  for (const field of LIGHTING_SETTINGS) if (read[field] !== undefined && read[field] !== null) lighting[field] = read[field];
  return lighting as unknown as SceneLight;
};

/** Lo que va a `lighting_settings`: los ajustes elegidos, o nada si no hay ninguno. */
const lightingSettingsForRow = (lighting: SceneLight): Record<string, unknown> | null => {
  const settings: Record<string, unknown> = {};
  for (const field of LIGHTING_SETTINGS) if (lighting[field] !== undefined) settings[field] = lighting[field];
  return Object.keys(settings).length > 0 ? settings : null;
};

const sameLighting = (a: SceneLight, b: SceneLight): boolean =>
  a.enabled === b.enabled && a.ambient === b.ambient && a.ambientColor === b.ambientColor && LIGHTING_SETTINGS.every((field) => a[field] === b[field]);

/** El clima como lo guarda la escena: lo que no es un clima que Atlas conozca es ninguno (`readSceneWeather`). */
const weatherFromRow = (row: SceneRow): SceneWeather | null => readSceneWeather(row.weather);

const sameWeather = (a: SceneWeather | null, b: SceneWeather | null): boolean =>
  a === b || (!!a && !!b && a.kind === b.kind && a.direction === b.direction && a.speed === b.speed && a.density === b.density);

const wallFromRow = (row: WallRow): MapWall => ({
  ...(row.elevation != null && { elevation: row.elevation }),
  ...(row.wall_height != null && { wallHeight: row.wall_height }),
  id: row.id,
  x1: row.x1,
  y1: row.y1,
  x2: row.x2,
  y2: row.y2,
  type: row.type,
  ...(row.type === 'door' ? { open: row.is_open } : {}),
  ...(row.type === 'door' && row.locked && { locked: true }),
  ...(row.type === 'door' && row.secret && { secret: true }),
  ...(row.direction != null && { direction: row.direction }),
  ...(row.blocks != null && { blocks: row.blocks }),
  ...(row.type === 'solid' && row.passable && { passable: true }),
  ...(row.limited && { limited: true }),
  ...(row.chain_id != null && { chainId: row.chain_id }),
  ...(row.floor != null && { floor: row.floor }),
  ...(row.tags?.length && { tags: row.tags }),
});

const wallToRow = (wall: MapWall, sceneId: string, previous?: MapWall): WallRow => ({
  ...((wall.elevation !== undefined || previous?.elevation !== undefined) && { elevation: wall.elevation ?? null }),
  ...((wall.wallHeight !== undefined || previous?.wallHeight !== undefined) && { wall_height: wall.wallHeight ?? null }),
  id: wall.id,
  scene_id: sceneId,
  x1: wall.x1,
  y1: wall.y1,
  x2: wall.x2,
  y2: wall.y2,
  type: wall.type,
  is_open: !!wall.open,
  locked: !!wall.locked,
  secret: !!wall.secret,
  direction: wall.direction ?? null,
  blocks: wall.blocks ?? null,
  passable: wall.type === 'solid' && !!wall.passable,
  limited: !!wall.limited,
  chain_id: wall.chainId ?? null,
  floor: wall.floor ?? null,
  // Solo viajan si la pieza las tiene: una copia las lleva y el resto no pisa las que puso el MCP.
  ...(wall.tags?.length && { tags: wall.tags }),
});

const lightFromRow = (row: LightRow): MapLight => ({
  ...(row.elevation != null && { elevation: row.elevation }),
  id: row.id,
  x: row.x,
  y: row.y,
  bright: row.bright,
  dim: row.dim,
  color: row.color,
  intensity: row.intensity,
  animation: row.animation,
  ...(row.hidden && { hidden: true }),
  ...(row.rotation != null && { rotation: row.rotation }),
  ...(row.angle != null && { angle: row.angle }),
  ...(row.inner_angle != null && { innerAngle: row.inner_angle }),
  ...(row.kind != null && { kind: row.kind }),
  ...(row.preset != null && { preset: row.preset }),
  ...(row.source_radius != null && { sourceRadius: row.source_radius }),
  ...(row.darkness && { darkness: true }),
  ...(row.priority != null && { priority: row.priority }),
  ...(row.active_below_ambient != null && { activeBelowAmbient: row.active_below_ambient }),
  ...(row.tags?.length && { tags: row.tags }),
});

const lightToRow = (light: MapLight, sceneId: string, previous?: MapLight): LightRow => ({
  ...((light.elevation !== undefined || previous?.elevation !== undefined) && { elevation: light.elevation ?? null }),
  id: light.id,
  scene_id: sceneId,
  x: light.x,
  y: light.y,
  bright: light.bright,
  dim: light.dim,
  color: light.color,
  intensity: light.intensity,
  animation: light.animation,
  hidden: !!light.hidden,
  rotation: light.rotation ?? null,
  angle: light.angle ?? null,
  inner_angle: light.innerAngle ?? null,
  kind: light.kind ?? null,
  preset: light.preset ?? null,
  source_radius: light.sourceRadius ?? null,
  darkness: !!light.darkness,
  priority: light.priority ?? null,
  active_below_ambient: light.activeBelowAmbient ?? null,
  ...(light.tags?.length && { tags: light.tags }),
});

const fogFromRow = (row: FogRow): FogOperation =>
  ({ ...row.shape, id: row.id, kind: 'fog', timestamp: row.ts, isErasing: row.erasing }) as unknown as FogOperation;

const fogToRow = (operation: FogOperation, sceneId: string): FogRow => {
  const { id, kind: _kind, timestamp, isErasing, ...shape } = operation;
  return { id, scene_id: sceneId, ts: timestamp, erasing: isErasing, shape };
};

const zoneFromRow = (row: LightZoneRow): LightZone => ({
  id: row.id,
  kind: 'light-zone',
  polygon: row.polygon,
  ambient: row.ambient,
  ...(row.ambient_color && { ambientColor: row.ambient_color }),
  ...(row.name && { name: row.name }),
});

/** Una zona como fila; el orden en que se dibujaron lo lleva la base (`created_at`). */
const zoneToRow = (zone: LightZone, sceneId: string): LightZoneRow => ({
  id: zone.id,
  scene_id: sceneId,
  polygon: zone.polygon,
  ambient: Math.min(1, Math.max(0, zone.ambient)),
  ambient_color: zone.ambientColor ?? null,
  name: zone.name ?? null,
});

interface MeasureRow {
  id: string;
  scene_id: string;
  /** El token al que sigue (un aura): se va con él. */
  token_id: string | null;
  /** La medición como la guarda Atlas (`KeptMeasure`), sin su id. */
  data: Record<string, unknown>;
}

/** Una medición guardada, o null si lo guardado no es una que Atlas sepa leer (`readMeasure`). */
const measureFromRow = (row: MeasureRow): KeptMeasure | null => readMeasure(row.id, { ...row.data, id: row.id, kind: 'measure' });

const measureToRow = (measure: KeptMeasure, sceneId: string): MeasureRow => {
  const { id, kind: _kind, ...data } = measure;
  return { id, scene_id: sceneId, token_id: measure.follows ?? null, data };
};

/** Una chincheta: dónde está, si los jugadores la reciben, lo demás de Atlas (`NotePin`) y su nota. */
interface PinRow {
  id: string;
  scene_id: string;
  x: number;
  y: number;
  shown_to_players: boolean;
  data: Record<string, unknown>;
  body: string;
}

const pinFromRow = (row: PinRow): MapPin => ({
  ...row.data,
  id: row.id,
  kind: 'pin',
  x: row.x,
  y: row.y,
  notePath: '',
  ...(row.shown_to_players && { readable: true as const }),
  ...(row.body && { body: row.body }),
});

const pinToRow = (pin: MapPin, sceneId: string): PinRow => {
  const { id, kind: _kind, x, y, notePath: _notePath, readable, body, ...data } = pin;
  return { id, scene_id: sceneId, x, y, shown_to_players: readable === true, data, body: body ?? '' };
};

/** Un dibujo o un texto del mapa, como lo guarda Atlas (`DrawingStroke`, `TextElement`), sin su id. */
interface AnnotationRow {
  id: string;
  scene_id: string;
  kind: 'drawing' | 'text';
  data: Record<string, unknown>;
}

const drawingFromRow = (row: AnnotationRow): DrawingStroke => ({ ...row.data, id: row.id, kind: 'drawing' }) as DrawingStroke;
const textFromRow = (row: AnnotationRow): TextElement => ({ ...row.data, id: row.id, kind: 'text' }) as TextElement;

const annotationToRow = (annotation: DrawingStroke | TextElement, sceneId: string): AnnotationRow => {
  const { id, kind, ...data } = annotation;
  return { id, scene_id: sceneId, kind, data };
};

interface SyncedRows<T, R> {
  /** Lo guardado pasa a ser `rows`. Devuelve los elementos, para ponerlos en la escena. */
  load(rows: R[]): T[];
  /** Otro guardó esta fila. */
  applyRemote(row: R): void;
  /** Otro borró la fila `id`. */
  applyRemoteDelete(id: string): void;
  /** Guarda lo que cambió acá. Si falla, la escena vuelve a lo guardado y devuelve el error. */
  flush(): Promise<unknown>;
}

/**
 * Mantiene una tabla de filas de la escena (paredes, luces o trazos de niebla) igual a lo que hay en la escena.
 * Los elementos de la escena no se modifican: uno cambiado es un objeto nuevo, y por eso alcanza
 * con comparar referencias contra lo guardado.
 */
function syncedRows<T extends { id: string }, R extends { id: string }>(deps: {
  client: SupabaseClient;
  table: string;
  fromRow(row: R): T;
  toRow(item: T, previous: T | undefined): object;
  current(): Record<string, T>;
  put(item: T): void;
  remove(id: string): void;
}): SyncedRows<T, R> {
  const saved = new Map<string, T>();
  /** Avisos que faltan llegar de filas guardadas desde acá: repiten lo que ya se ve, a veces con atraso. */
  const echoes = new Map<string, number>();
  const expectEcho = (id: string, change: 1 | -1): void => {
    const left = (echoes.get(id) ?? 0) + change;
    if (left > 0) echoes.set(id, left);
    else echoes.delete(id);
  };
  const revert = (): void => {
    const now = deps.current();
    for (const id of Object.keys(now)) {
      if (!saved.has(id)) deps.remove(id);
    }
    for (const [id, item] of saved) {
      if (now[id] !== item) deps.put(item);
    }
  };

  return {
    load(rows) {
      saved.clear();
      echoes.clear();
      const items = rows.map(deps.fromRow);
      for (const item of items) saved.set(item.id, item);
      return items;
    },
    applyRemote(row) {
      if (echoes.has(row.id)) {
        expectEcho(row.id, -1);
        return;
      }
      const item = deps.fromRow(row);
      saved.set(item.id, item);
      deps.put(item);
    },
    applyRemoteDelete(id) {
      if (!saved.has(id)) return;
      saved.delete(id);
      deps.remove(id);
    },
    async flush() {
      const now = deps.current();
      const changed = Object.values(now).filter((item) => saved.get(item.id) !== item);
      const removed = [...saved.keys()].filter((id) => !(id in now));
      if (!changed.length && !removed.length) return null;
      for (const item of changed) expectEcho(item.id, 1);
      const [upserted, deleted] = await Promise.all([
        changed.length ? deps.client.from(deps.table).upsert(changed.map(item => deps.toRow(item, saved.get(item.id)))) : { error: null },
        (async (): Promise<{ error: unknown }> => {
          for (let from = 0; from < removed.length; from += DELETE_BATCH) {
            const { error } = await deps.client.from(deps.table).delete().in('id', removed.slice(from, from + DELETE_BATCH));
            if (error) return { error };
          }
          return { error: null };
        })(),
      ]);
      if (upserted.error) for (const item of changed) expectEcho(item.id, -1);
      else for (const item of changed) saved.set(item.id, item);
      if (!deleted.error) for (const id of removed) saved.delete(id);
      const error = upserted.error ?? deleted.error;
      if (error) revert();
      return error;
    },
  };
}

/**
 * Abre una escena guardada: la carga en `view`, la mantiene al día con lo que otros cambian y
 * guarda lo que se cambia acá.
 *
 * Lo guardado es la verdad: llega por los avisos de cambios de las tablas, que respetan los
 * permisos de lectura. Los arrastres en curso viajan aparte, por el canal privado de la escena,
 * y no se guardan hasta soltar.
 */
export async function openScene(options: OpenSceneOptions): Promise<OpenScene> {
  const { client, sceneId, view } = options;
  const assetUrl = sceneAssetUrl(options.localApi);
  const sceneFromRow = (row: SceneRow) => readSceneRow(row, assetUrl);
  const tokenFromRow = (row: TokenRow) => readTokenRow(row, assetUrl);
  const store = view.store;

  const [sceneResult, roleResult, tokensResult, sheetsResult, wallsResult, lightsResult, fogResult, personalResult, manualResult, zonesResult, measuresResult, annotationsResult, pinsResult] = await Promise.all([
    client.from('map_scenes').select('*').eq('id', sceneId).maybeSingle(),
    client.rpc('map_scene_role', { p_scene_id: sceneId }),
    client.from('map_tokens').select('*').eq('scene_id', sceneId),
    client.rpc('get_my_character_sheet_ids'),
    client.from('map_walls').select('*').eq('scene_id', sceneId),
    client.from('map_lights').select('*').eq('scene_id', sceneId),
    client.from('map_fog').select('*').eq('scene_id', sceneId),
    client.from('map_player_explored').select('mask,revision,memory_epoch').eq('scene_id', sceneId).maybeSingle(),
    client.from('map_revealed').select('mask,memory_epoch').eq('scene_id', sceneId).maybeSingle(),
    client.from('map_light_zones').select('*').eq('scene_id', sceneId).order('created_at'),
    client.from('map_measures').select('*').eq('scene_id', sceneId).order('created_at'),
    client.from('map_annotations').select('*').eq('scene_id', sceneId),
    client.from('map_pins').select('*').eq('scene_id', sceneId).order('created_at'),
  ]);
  const failed = sceneResult.error ?? roleResult.error ?? tokensResult.error ?? sheetsResult.error
    ?? wallsResult.error ?? lightsResult.error ?? fogResult.error ?? personalResult.error ?? manualResult.error ?? zonesResult.error ?? measuresResult.error ?? annotationsResult.error ?? pinsResult.error;
  if (failed) throw failed;
  const sceneRow = sceneResult.data as SceneRow | null;
  const role = roleResult.data as SceneRole | null;
  if (!sceneRow || !role) throw new SceneUnavailableError();

  // Hasta conocer el modo del encuentro, ignorar los arrastres remotos para la visión.
  view.setConfirmedSight(!!sceneRow.encounter_id);
  let scene = sceneFromRow(sceneRow);
  const mySheets = new Set<string>((sheetsResult.data as string[] | null) ?? []);
  /** Cuántos cambios de acá tiene cada token guardándose todavía, y la fila en que se guardan. */
  const tokenWrites = new Map<string, number>();
  let tokenWriteQueue: Promise<void> = Promise.resolve();
  /** Dónde está cada token según lo guardado: a donde vuelve si un movimiento se rechaza. */
  const saved = new Map<string, { x: number; y: number }>();
  // El último destino local se muestra mientras los guardados de esa ficha se
  // completan en orden. Otras fichas (incluido un arrastre grupal) son independientes.
  type Move = { x: number; y: number; done: Promise<unknown> };
  const pending = new Map<string, Move>();
  // El RPC puede terminar antes del aviso de Postgres. Conservar los destinos
  // confirmados aún sin eco para reconocer A cuando ya se guardó B.
  type Receipt = { x: number; y: number; until: number };
  const receipts = new Map<string, Receipt[]>();
  const samePoint = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.abs(a.x - b.x) < 1e-7 && Math.abs(a.y - b.y) < 1e-7;
  const outstanding = (id: string) => receipts.get(id)?.filter(r => r.until > performance.now()) ?? [];
  const reconcile = (token: MapToken) => {
    const list = outstanding(token.id);
    const index = list.findIndex(r => samePoint(r, token));
    if (index >= 0 && index < list.length - 1) {
      receipts.set(token.id, list.slice(index + 1));
      return { ...token, ...saved.get(token.id) };
    }
    receipts.delete(token.id);
    saved.set(token.id, { x: token.x, y: token.y });
    return token;
  };
  const versions = new Map<string, number>();
  const version = (row: TokenRow) => {
    if (!row.updated_at) return 0;
    // Postgres conserva microsegundos. Dos avisos pueden compartir el mismo milisegundo.
    const fraction = row.updated_at.match(/\.(\d+)/)?.[1] ?? '';
    return Date.parse(row.updated_at) * 1000 + Number(fraction.padEnd(6, '0').slice(3, 6));
  };
  const withDestination = (token: MapToken) => {
    const dest = pending.get(token.id);
    return dest ? { ...token, x: dest.x, y: dest.y } : token;
  };
  const remoteDragTimers = new Map<string, number>();
  let subscribedBefore = false;
  let closed = false;

  const walls = syncedRows<MapWall, WallRow>({
    client,
    table: 'map_walls',
    fromRow: wallFromRow,
    toRow: (wall, previous) => wallToRow(wall, sceneId, previous),
    current: () => store.getState().walls,
    put: (wall) => runUntracked(store, () => store.getState().putWall(wall)),
    remove: (id) => runUntracked(store, () => store.getState().removeWall(id)),
  });
  const lights = syncedRows<MapLight, LightRow>({
    client,
    table: 'map_lights',
    fromRow: lightFromRow,
    toRow: (light, previous) => lightToRow(light, sceneId, previous),
    current: () => store.getState().lights,
    put: (light) => runUntracked(store, () => store.getState().putLight(light)),
    remove: (id) => runUntracked(store, () => store.getState().removeLight(id)),
  });
  const fog = syncedRows<FogOperation, FogRow>({
    client,
    table: 'map_fog',
    fromRow: fogFromRow,
    toRow: (operation) => fogToRow(operation, sceneId),
    current: () => store.getState().fog,
    put: (operation) => runUntracked(store, () => store.getState().putFog(operation)),
    remove: (id) => runUntracked(store, () => store.getState().removeFog(id)),
  });
  const zones = syncedRows<LightZone, LightZoneRow>({
    client,
    table: 'map_light_zones',
    fromRow: zoneFromRow,
    toRow: (zone) => zoneToRow(zone, sceneId),
    current: () => store.getState().lightZones,
    put: (zone) => runUntracked(store, () => store.getState().putLightZone(zone)),
    remove: (id) => runUntracked(store, () => store.getState().removeLightZone(id)),
  });
  const measures = syncedRows<KeptMeasure, MeasureRow>({
    client,
    table: 'map_measures',
    // Lo que no se sabe leer ya se sacó antes de llegar acá (`readable`).
    fromRow: (row) => measureFromRow(row)!,
    toRow: (measure) => measureToRow(measure, sceneId),
    current: () => store.getState().measures,
    put: (measure) => store.getState().putMeasure(measure),
    remove: (id) => store.getState().removeMeasure(id),
  });
  const pins = syncedRows<MapPin, PinRow>({
    client,
    table: 'map_pins',
    fromRow: pinFromRow,
    toRow: (pin) => pinToRow(pin, sceneId),
    current: () => store.getState().pins,
    put: (pin) => store.getState().putPin(pin),
    remove: (id) => store.getState().removePin(id),
  });
  /** Las chinchetas que, según lo guardado, reciben los jugadores. */
  let pinsShown = new Set<string>();
  const shownPins = (): Set<string> => new Set(Object.values(store.getState().pins).filter((pin) => pin.readable === true).map((pin) => pin.id));
  const readable = (rows: MeasureRow[]): MeasureRow[] => rows.filter((row) => measureFromRow(row) !== null);
  // Los dibujos y los textos van en una misma tabla, cada uno con su tipo. Lo que no se sabe leer lo deja afuera quien los dibuja (`annotationList` de Atlas).
  const drawings = syncedRows<DrawingStroke, AnnotationRow>({
    client,
    table: 'map_annotations',
    fromRow: drawingFromRow,
    toRow: (drawing) => annotationToRow(drawing, sceneId),
    current: () => store.getState().drawings,
    put: (drawing) => runUntracked(store, () => store.getState().putDrawing(drawing)),
    remove: (id) => runUntracked(store, () => store.getState().removeDrawing(id)),
  });
  const texts = syncedRows<TextElement, AnnotationRow>({
    client,
    table: 'map_annotations',
    fromRow: textFromRow,
    toRow: (text) => annotationToRow(text, sceneId),
    current: () => store.getState().texts,
    put: (text) => runUntracked(store, () => store.getState().putText(text)),
    remove: (id) => runUntracked(store, () => store.getState().removeText(id)),
  });
  // La sesión determina la única fila personal accesible. Nunca cargar la máscara histórica común.
  const shared = manualResult.data as ExploredRow | null;
  const own = personalResult.data as ExploredRow | null;
  // Las tres lecturas pueden haber ocurrido a ambos lados de un reinicio.
  let epoch = Math.max(sceneRow.memory_epoch ?? 0, shared?.memory_epoch ?? 0, own?.memory_epoch ?? 0);
  const manual = (shared?.memory_epoch ?? 0) === epoch ? shared?.mask ?? null : null;
  const personal = (own?.memory_epoch ?? 0) === epoch ? own : null;
  let revision = personal?.revision ?? 0;
  let savedExplored = role === 'narrator' ? manual : personal?.mask ?? null;
  let manualFetch = 0;
  view.setSceneMemory(role === 'narrator', manual);
  /** La iluminación según lo guardado. */
  let savedLighting = lightingFromRow(sceneRow);
  /** Avisos que faltan llegar de la iluminación guardada desde acá. */
  let lightingEchoes = 0;
  /** El clima según lo guardado: viaja con la iluminación, en la misma fila y los mismos avisos. */
  let savedWeather = weatherFromRow(sceneRow);

  const loadRows = (tokenRows: TokenRow[], wallRows: WallRow[], lightRows: LightRow[], fogRows: FogRow[], zoneRows: LightZoneRow[], measureRows: MeasureRow[], annotationRows: AnnotationRow[], pinRows: PinRow[]): void => {
    const tokens = tokenRows.map(row => {
      const current = store.getState().tokens[row.id];
      const stamp = version(row);
      if (current && stamp && stamp <= (versions.get(row.id) ?? 0)) return current;
      versions.set(row.id, stamp);
      return withDestination(reconcile(tokenFromRow(row)));
    });
    const present = new Set(tokenRows.map(row => row.id));
    for (const id of saved.keys()) if (!present.has(id)) {
      saved.delete(id);
      versions.delete(id);
      receipts.delete(id);
    }
    // Lo que llega de la escena guardada no es un paso de quien edita: no se deshace.
    runUntracked(store, () => store.getState().replaceScene({
      grid: store.getState().grid,
      tokens,
      walls: walls.load(wallRows),
      lights: lights.load(lightRows),
      fog: fog.load(fogRows),
      lightZones: zones.load(zoneRows),
      measures: measures.load(readable(measureRows)),
      drawings: drawings.load(annotationRows.filter((row) => row.kind === 'drawing')),
      texts: texts.load(annotationRows.filter((row) => row.kind === 'text')),
      pins: pins.load(pinRows),
    }));
    pinsShown = shownPins();
  };
  /** Otro guardó un dibujo o un texto. */
  const applyAnnotation = (row: AnnotationRow): void => {
    if (row.kind === 'drawing') drawings.applyRemote(row);
    else if (row.kind === 'text') texts.applyRemote(row);
  };
  /** La iluminación guardada pasó a ser la de `row`. Lo que se cambió acá y falta guardar se queda. */
  const applyLighting = (row: SceneRow): void => {
    const next = lightingFromRow(row);
    const local = store.getState().lighting;
    const unsaved = !sameLighting(local, savedLighting);
    savedLighting = next;
    if (!unsaved && !sameLighting(local, next)) store.getState().setLighting(next);
    const weather = weatherFromRow(row);
    const localWeather = store.getState().weather;
    const weatherUnsaved = !sameWeather(localWeather, savedWeather);
    savedWeather = weather;
    if (!weatherUnsaved && !sameWeather(localWeather, weather)) store.getState().setWeather(weather);
  };
  const endRemoteDrag = (id: string): void => {
    window.clearTimeout(remoteDragTimers.get(id));
    remoteDragTimers.delete(id);
    view.endRemoteDrag(id);
  };
  function applyEpoch(next: number): void {
    if (closed || !(next > epoch)) return;
    epoch = next;
    manualFetch++;
    revision = 0;
    savedExplored = null;
    view.resetExplored();
    if (role === 'narrator') options.onPlayerMemory?.();
    void readManual();
    if (role === 'player') void mergePersonal();
  }
  async function checkEpoch(): Promise<void> {
    const { data } = await client.from('map_scenes').select('memory_epoch').eq('id', sceneId).maybeSingle();
    if (data) applyEpoch(data.memory_epoch);
  }
  const applySceneRow = (row: SceneRow, echo = false): void => {
    applyEpoch(row.memory_epoch);
    const previous = scene;
    scene = sceneFromRow(row);
    const grid = gridFromRow(row);
    const current = store.getState().grid;
    if (grid.type !== current.type || grid.size !== current.size || grid.metersPerCell !== current.metersPerCell
      || grid.alpha !== current.alpha || grid.offsetX !== current.offsetX || grid.offsetY !== current.offsetY) {
      store.getState().setGrid(grid);
    }
    if (scene.backgroundUrl !== previous.backgroundUrl) void view.setBackground(scene.backgroundUrl);
    view.setFogLook(readFogLook(row.fog_look));
    if (echo && lightingEchoes > 0) lightingEchoes -= 1;
    else applyLighting(row);
    doors.refresh();
    options.onSceneChange?.(scene);
  };
  /** Vuelve a leer la escena y lo que tiene: tras reconectar, o cuando el narrador avisa un cambio de estado. */
  const reload = async (): Promise<void> => {
    const [sceneAgain, tokensAgain, wallsAgain, lightsAgain, fogAgain, zonesAgain, measuresAgain, annotationsAgain, pinsAgain] = await Promise.all([
      client.from('map_scenes').select('*').eq('id', sceneId).maybeSingle(),
      client.from('map_tokens').select('*').eq('scene_id', sceneId),
      client.from('map_walls').select('*').eq('scene_id', sceneId),
      client.from('map_lights').select('*').eq('scene_id', sceneId),
      client.from('map_fog').select('*').eq('scene_id', sceneId),
      client.from('map_light_zones').select('*').eq('scene_id', sceneId).order('created_at'),
      client.from('map_measures').select('*').eq('scene_id', sceneId).order('created_at'),
      client.from('map_annotations').select('*').eq('scene_id', sceneId),
      client.from('map_pins').select('*').eq('scene_id', sceneId).order('created_at'),
    ]);
    if (closed) return;
    if (sceneAgain.error || tokensAgain.error || wallsAgain.error || lightsAgain.error || fogAgain.error || zonesAgain.error || measuresAgain.error || annotationsAgain.error || pinsAgain.error) return;
    if (!sceneAgain.data) {
      options.onClosed?.();
      return;
    }
    void readManual();
    if (role === 'player') void mergePersonal();
    lightingEchoes = 0;
    applySceneRow(sceneAgain.data as SceneRow);
    loadRows(
      (tokensAgain.data as TokenRow[] | null) ?? [],
      (wallsAgain.data as WallRow[] | null) ?? [],
      (lightsAgain.data as LightRow[] | null) ?? [],
      (fogAgain.data as FogRow[] | null) ?? [],
      (zonesAgain.data as LightZoneRow[] | null) ?? [],
      (measuresAgain.data as MeasureRow[] | null) ?? [],
      (annotationsAgain.data as AnnotationRow[] | null) ?? [],
      (pinsAgain.data as PinRow[] | null) ?? [],
    );
  };

  async function readManual(): Promise<void> {
    const fetch = ++manualFetch;
    const { data, error } = await client.from('map_revealed').select('mask,memory_epoch').eq('scene_id', sceneId).maybeSingle();
    if (closed || error || fetch !== manualFetch) return;
    const row = data as ExploredRow | null;
    if (row && (row.memory_epoch ?? 0) !== epoch) return applyEpoch(row.memory_epoch);
    const mask = row?.mask ?? null;
    if (role === 'player') view.setSceneMemory(false, mask);
    else if (mask !== savedExplored) {
      savedExplored = mask;
      view.takeExplored(mask, true);
    }
  }

  // Si dos pestañas de la misma cuenta exploran a la vez, sumar la otra huella
  // antes de volver a guardar. No se transmiten imágenes por el canal de la mesa.
  async function mergePersonal(): Promise<unknown> {
    const { data, error } = await client.from('map_player_explored').select('mask,revision,memory_epoch')
      .eq('scene_id', sceneId).maybeSingle();
    if (closed || error) return error;
    const row = data as ExploredRow | null;
    if (row && (row.memory_epoch ?? 0) !== epoch) return applyEpoch(row.memory_epoch);
    if (row?.revision && row.revision > revision) {
      revision = row.revision;
      savedExplored = row.mask;
      if (row.mask !== store.getState().exploredMask) view.takeExplored(row.mask, false);
    }
    return null;
  }

  store.getState().setGrid(gridFromRow(sceneRow));
  store.getState().setLighting(savedLighting);
  store.getState().setWeather(savedWeather);
  store.getState().setExploredMask(savedExplored);
  loadRows(
    (tokensResult.data as TokenRow[] | null) ?? [],
    (wallsResult.data as WallRow[] | null) ?? [],
    (lightsResult.data as LightRow[] | null) ?? [],
    (fogResult.data as FogRow[] | null) ?? [],
    (zonesResult.data as LightZoneRow[] | null) ?? [],
    (measuresResult.data as MeasureRow[] | null) ?? [],
    (annotationsResult.data as AnnotationRow[] | null) ?? [],
    (pinsResult.data as PinRow[] | null) ?? [],
  );
  view.setFogLook(readFogLook(sceneRow.fog_look));
  await view.setBackground(scene.backgroundUrl);

  // El narrador edita paredes, luces, niebla e iluminación en la escena; de ahí se guardan, de a tandas.
  let saveTimer: number | undefined;
  let saving: Promise<void> | null = null;
  let saveAgain = false;
  const saveLighting = async (): Promise<unknown> => {
    const { lighting, weather } = store.getState();
    if (sameLighting(lighting, savedLighting) && sameWeather(weather, savedWeather)) return null;
    lightingEchoes += 1;
    const { error } = await client.from('map_scenes')
      .update({ lighting_enabled: lighting.enabled, ambient: lighting.ambient, ambient_color: lighting.ambientColor ?? null, lighting_settings: lightingSettingsForRow(lighting), weather })
      .eq('id', sceneId);
    if (error) {
      lightingEchoes = Math.max(0, lightingEchoes - 1);
      store.getState().setLighting(savedLighting);
      store.getState().setWeather(savedWeather);
      return error;
    }
    savedLighting = lighting;
    savedWeather = weather;
    return null;
  };
  const saveExplored = async (): Promise<unknown> => {
    const mask = store.getState().exploredMask;
    if (mask === savedExplored) return null;
    const memory_epoch = epoch;
    if (role === 'narrator') {
      const { error } = await client.from('map_revealed').upsert({ scene_id: sceneId, mask, memory_epoch });
      if (epoch !== memory_epoch) return null;
      if (error?.code === '23503') return checkEpoch();
      if (error) return error;
      savedExplored = mask;
      send('manual-reveal', {});
      return null;
    }
    if (!mask) return null;
    const next = revision + 1;
    const table = client.from('map_player_explored');
    const { data, error } = revision
      ? await table.update({ mask, memory_epoch, revision: next }).eq('scene_id', sceneId).eq('revision', revision).select('revision')
      : await table.insert({ scene_id: sceneId, mask, memory_epoch }).select('revision');
    if (epoch !== memory_epoch) return null;
    if (error?.code === '23503') return checkEpoch();
    if (error && error.code !== '23505') return error;
    if (!data?.length) return mergePersonal();
    if (next >= revision) {
      savedExplored = mask;
      revision = next;
      // Solo avisar del cambio. La vista del narrador vuelve a consultar el PJ elegido.
      send('player-memory', {});
    }
    return null;
  };
  /**
   * Guarda las chinchetas. Un jugador deja de recibir la que ya no se le revela, y por eso tampoco
   * le llega el aviso de ese cambio: se lo dice el narrador por el canal de la escena.
   */
  const savePins = async (): Promise<unknown> => {
    const error = await pins.flush();
    if (error) return error;
    const shown = shownPins();
    const hidden = [...pinsShown].filter((id) => !shown.has(id) && store.getState().pins[id]);
    pinsShown = shown;
    if (hidden.length > 0) send('pins-hidden', { ids: hidden });
    return null;
  };
  const save = async (): Promise<void> => {
    saveTimer = undefined;
    // Los jugadores solo escriben su memoria, nunca las herramientas de edición.
    const errors = role === 'player' ? [await saveExplored()] : await Promise.all([savePins(), walls.flush(), lights.flush(), fog.flush(), zones.flush(), measures.flush(), drawings.flush(), texts.flush(), saveLighting(), saveExplored()]);
    const error = errors.find(Boolean);
    if (error && !closed) options.onError?.('No se pudieron guardar los cambios del mapa.', error);
  };
  const scheduleSave = (): void => {
    if (saving) {
      saveAgain = true;
      return;
    }
    if (saveTimer !== undefined) return;
    saveTimer = window.setTimeout(() => {
      saving = save().finally(() => {
        saving = null;
        if (!saveAgain || closed) return;
        saveAgain = false;
        scheduleSave();
      });
    }, SAVE_INTERVAL_MS);
  };
  const stopSaving = store.subscribe((state, previous) => {
    if (state.exploredMask !== previous.exploredMask) scheduleSave();
    if (role !== 'narrator') return;
    if (state.walls !== previous.walls || state.lights !== previous.lights || state.lighting !== previous.lighting || state.weather !== previous.weather
      || state.fog !== previous.fog || state.lightZones !== previous.lightZones || state.measures !== previous.measures || state.pins !== previous.pins || state.drawings !== previous.drawings || state.texts !== previous.texts) scheduleSave();
  });

  // El canal privado comprueba el acceso con la sesión de quien entra.
  await client.realtime.setAuth();
  const channel: RealtimeChannel = client.channel(`map:${sceneId}`, {
    config: { private: true, broadcast: { self: false } },
  });
  /** Con qué nombre llega a los demás el láser de esta pantalla: uno por pantalla abierta. */
  const laserId = crypto.randomUUID();
  const send = (event: string, payload: object): void => {
    void channel.send({ type: 'broadcast', event, payload });
  };
  const drags = tokenDragSender((message) => send('drag', message));

  let followers = new Set<string>();
  let turnToken: string | null | undefined = sceneRow.encounter_id ? undefined : null;
  const mine = (token: MapToken) => !token.hidden && (
    (!!token.characterSheetId && mySheets.has(token.characterSheetId)) || followers.has(token.id)
  );
  const doors = doorRequests({
    store, send, mine, narrator: role === 'narrator',
    inGame: () => scene.status === 'in_game',
    show: (doorId, prompt) => options.onDoorPrompt?.(doorId, prompt),
    notice: (message) => options.onDoorNotice?.(message),
  });

  channel
    .on('broadcast', { event: 'door-request' }, ({ payload }) => doors.receive(payload))
    .on('broadcast', { event: 'door-dismiss' }, ({ payload }) => doors.dismiss(payload))
    .on('broadcast', { event: 'drag' }, ({ payload }) => {
      for (const { id, x, y } of dragPositions(payload)) {
        if (!store.getState().tokens[id] || pending.has(id)) continue;
        view.showRemoteDrag(id, x, y);
        window.clearTimeout(remoteDragTimers.get(id));
        remoteDragTimers.set(id, window.setTimeout(() => endRemoteDrag(id), REMOTE_DRAG_TIMEOUT_MS));
      }
    })
    .on('broadcast', { event: 'ping' }, ({ payload }) => {
      if (!closed && scene.status === 'in_game') options.onPing?.(payload);
    })
    .on('broadcast', { event: 'laser' }, ({ payload }) => {
      const laser = readRemoteLaser(payload);
      if (laser) view.showRemoteLaser(laser);
    })
    // Un jugador no recibe el aviso de una escena que deja de poder ver: el narrador lo dice por acá.
    .on('broadcast', { event: 'scene-status' }, () => { void reload(); })
    .on('broadcast', { event: 'player-memory' }, () => {
      if (role === 'narrator') options.onPlayerMemory?.();
    })
    .on('broadcast', { event: 'manual-reveal' }, () => { void readManual(); })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'map_tokens', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      const token = tokenFromRow(row as TokenRow);
      saved.set(token.id, { x: token.x, y: token.y });
      versions.set(token.id, version(row as TokenRow));
      store.getState().putToken(token);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'map_tokens', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      const stamp = version(row as TokenRow);
      if (stamp < (versions.get(row.id) ?? 0)) return;
      versions.set(row.id, stamp);
      const token = reconcile(tokenFromRow(row as TokenRow));
      // Con un cambio de acá todavía guardándose, lo que llega puede ser de uno anterior: del token
      // solo se toma dónde está, y lo demás queda como se lo dejó acá.
      const mine = tokenWrites.has(token.id) ? store.getState().tokens[token.id] : undefined;
      store.getState().putToken(withDestination(mine ? { ...mine, x: token.x, y: token.y } : token));
      endRemoteDrag(token.id);
      options.onTokenSaved?.(token.id);
    })
    // Un borrado solo trae el id de la fila, así que no se puede filtrar por escena.
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'map_tokens' }, ({ old }) => {
      const id = (old as { id?: string }).id;
      if (!id || !saved.has(id)) return;
      saved.delete(id);
      versions.delete(id);
      receipts.delete(id);
      store.getState().removeToken(id);
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'map_walls', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      walls.applyRemote(row as WallRow);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'map_walls', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      walls.applyRemote(row as WallRow);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'map_walls' }, ({ old }) => {
      const id = (old as { id?: string }).id;
      if (id) walls.applyRemoteDelete(id);
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'map_lights', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      lights.applyRemote(row as LightRow);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'map_lights', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      lights.applyRemote(row as LightRow);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'map_lights' }, ({ old }) => {
      const id = (old as { id?: string }).id;
      if (id) lights.applyRemoteDelete(id);
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'map_fog', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      fog.applyRemote(row as FogRow);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'map_fog', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      fog.applyRemote(row as FogRow);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'map_fog' }, ({ old }) => {
      const id = (old as { id?: string }).id;
      if (id) fog.applyRemoteDelete(id);
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'map_light_zones', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      zones.applyRemote(row as LightZoneRow);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'map_light_zones', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      zones.applyRemote(row as LightZoneRow);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'map_light_zones' }, ({ old }) => {
      const id = (old as { id?: string }).id;
      if (id) zones.applyRemoteDelete(id);
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'map_measures', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      if (measureFromRow(row as MeasureRow)) measures.applyRemote(row as MeasureRow);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'map_measures', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      if (measureFromRow(row as MeasureRow)) measures.applyRemote(row as MeasureRow);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'map_measures' }, ({ old }) => {
      const id = (old as { id?: string }).id;
      if (id) measures.applyRemoteDelete(id);
    })
    .on('broadcast', { event: 'pins-hidden' }, ({ payload }) => {
      if (role === 'narrator') return;
      const ids = (payload as { ids?: unknown }).ids;
      if (Array.isArray(ids)) for (const id of ids) if (typeof id === 'string') pins.applyRemoteDelete(id);
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'map_pins', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      pins.applyRemote(row as PinRow);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'map_pins', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      pins.applyRemote(row as PinRow);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'map_pins' }, ({ old }) => {
      const id = (old as { id?: string }).id;
      if (id) pins.applyRemoteDelete(id);
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'map_annotations', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      applyAnnotation(row as AnnotationRow);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'map_annotations', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      applyAnnotation(row as AnnotationRow);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'map_annotations' }, ({ old }) => {
      const id = (old as { id?: string }).id;
      if (!id) return;
      drawings.applyRemoteDelete(id);
      texts.applyRemoteDelete(id);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'map_scenes', filter: `id=eq.${sceneId}` }, ({ new: row }) => {
      applySceneRow(row as SceneRow, true);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'map_scenes' }, ({ old }) => {
      if ((old as { id?: string }).id === sceneId) options.onClosed?.();
    })
    .subscribe((status) => {
      if (status !== 'SUBSCRIBED') return;
      // Lo que cambió mientras no había conexión no llega solo.
      if (subscribedBefore) void reload();
      else void checkEpoch();
      subscribedBefore = true;
    });

  return {
    role,
    get scene() { return scene; },
    async forgetAllExplored() {
      if (closed || role !== 'narrator') throw new Error('Solo el narrador puede borrar la memoria del mapa.');
      const { data, error } = await client.rpc('forget_map_explored', { p_scene_id: sceneId });
      if (error || typeof data !== 'number') throw error || new Error('No se pudo reiniciar la memoria.');
      applyEpoch(data);
    },
    ownsSheet: (id) => mySheets.has(id),
    setControl(ids, active) {
      if (role !== 'player') return false;
      const changed = followers.size !== ids.length || ids.some(id => !followers.has(id));
      if (!changed && turnToken === active) return false;
      turnToken = active;
      if (changed) {
        followers = new Set(ids);
        doors.refresh();
      }
      view.refreshPermissions();
      return changed;
    },
    controlsToken: (token) => role === 'narrator' || mine(token),
    canMove: (token) => role === 'narrator' || (mine(token) && (turnToken === null || turnToken === token.id)),
    requestDoor: doors.request,
    sendLaser(state) {
      send('laser', { who: laserId, ...state });
    },
    sendPing(ping) {
      if (!closed && scene.status === 'in_game') send('ping', ping);
    },
    sendDrag: drags.queue,
    async dropToken(id, x, y, travel) {
      drags.clear();
      const args = { p_token_id: id, p_x: x, p_y: y };
      if (travel && 'p_step' in travel) {
        const before = saved.get(id);
        try {
          const { data, error } = await client.rpc('map_explore', { ...args, ...travel, p_op: 'move' });
          if (error) throw error;
          // Realtime también confirma la operación. Respetar una posición más
          // reciente si llegó mientras se esperaba la respuesta de la mesa.
          const current = saved.get(id);
          if (!closed && before && current && samePoint(current, before)) {
            saved.set(id, { x, y });
            store.getState().moveToken(id, x, y);
          }
          return data;
        } finally {
          // También al rechazar el recorrido, volver a la última posición real.
          if (!closed) endRemoteDrag(id);
        }
      }
      const previous = pending.get(id);
      const move: Move = { x, y, done: Promise.resolve() };
      pending.set(id, move);
      const write = async () => {
        try {
          const { data, error } = travel
            ? await client.rpc('map_turn_travel', { ...args, ...travel, p_op: 'move' })
            : await client.rpc('move_map_token', args);
          if (error) throw error;
          const confirmed = saved.get(id);
          if (confirmed && !samePoint(confirmed, move)) {
            receipts.set(id, [...outstanding(id), { x, y, until: performance.now() + REMOTE_DRAG_TIMEOUT_MS }]);
            saved.set(id, { x, y });
          }
          return data;
        } catch (error) {
          const back = saved.get(id);
          if (!closed && back && pending.get(id) === move) store.getState().moveToken(id, back.x, back.y);
          if (!closed) options.onError?.('No se pudo mover el token.', error);
        } finally {
          if (pending.get(id) === move) pending.delete(id);
        }
      };
      move.done = previous ? previous.done.then(write, write) : write();
      return move.done;
    },
    async addToken(token) {
      const { data, error } = await client.from('map_tokens').insert(tokenRowOf(sceneId, token)).select().single();
      if (error) throw error;
      const added = tokenFromRow(data as TokenRow);
      saved.set(added.id, { x: added.x, y: added.y });
      store.getState().putToken(added);
      return added;
    },
    async addTokens(tokens) {
      if (tokens.length === 0) return [];
      const rows = tokens.map((token) => tokenRowOf(sceneId, token));
      // En un lote mixto PostgREST espera las mismas columnas en todas las filas.
      if (rows.some((row) => row.resource)) for (const row of rows) row.resource ??= null;
      const { data, error } = await client.from('map_tokens').insert(rows).select();
      if (error) throw error;
      const added = ((data as TokenRow[] | null) ?? []).map(tokenFromRow);
      for (const token of added) {
        saved.set(token.id, { x: token.x, y: token.y });
        store.getState().putToken(token);
      }
      return added;
    },
    async removeToken(id) {
      const { error } = await client.from('map_tokens').delete().eq('id', id);
      if (error) throw error;
      saved.delete(id);
      versions.delete(id);
      receipts.delete(id);
      store.getState().removeToken(id);
    },
    async updateTokens(ids, changes) {
      const state = store.getState();
      const before = ids.flatMap((id) => (state.tokens[id] ? [state.tokens[id]] : []));
      if (before.length === 0) return;
      for (const token of before) state.patchToken(token.id, changes);
      const ids_ = before.map((token) => token.id);
      for (const id of ids_) tokenWrites.set(id, (tokenWrites.get(id) ?? 0) + 1);
      // De a uno y en orden: dos cambios seguidos del mismo token (dos pasos de su altura) no se pisan al guardarse.
      const write = tokenWriteQueue.then(() => client.from('map_tokens').update(tokenRowChanges(changes)).in('id', ids_));
      tokenWriteQueue = write.then(() => undefined, () => undefined);
      let error: unknown;
      try {
        ({ error } = await write);
      } catch (failure) {
        error = failure;
      }
      for (const id of ids_) {
        const left = (tokenWrites.get(id) ?? 1) - 1;
        if (left > 0) tokenWrites.set(id, left);
        else tokenWrites.delete(id);
      }
      if (!error) return;
      // Vuelven a como estaban, donde estén ahora.
      for (const token of before) {
        const now = store.getState().tokens[token.id];
        if (now) store.getState().putToken({ ...token, x: now.x, y: now.y });
      }
      options.onError?.(before.length === 1 ? 'No se pudo guardar el cambio del token.' : 'No se pudieron guardar los cambios de los tokens.', error);
    },
    async updateScene(patch) {
      const changes: Partial<SceneRow> = {};
      if (patch.name !== undefined) changes.name = patch.name;
      if (patch.status !== undefined) changes.status = patch.status;
      if (patch.backgroundUrl !== undefined) changes.background_url = patch.backgroundUrl;
      if (patch.fogLook !== undefined) changes.fog_look = fogLookForFile(patch.fogLook) ?? null;
      if (patch.gridOpacity !== undefined) changes.grid_opacity = patch.gridOpacity;
      if (patch.grid) {
        changes.grid_type = patch.grid.type;
        changes.grid_size = patch.grid.size;
        changes.grid_meters_per_cell = patch.grid.metersPerCell;
        changes.grid_offset_x = patch.grid.offsetX;
        changes.grid_offset_y = patch.grid.offsetY;
      }
      const { data, error } = await client.from('map_scenes').update(changes).eq('id', sceneId).select().single();
      if (error) throw error;
      applySceneRow(data as SceneRow);
      if (patch.status !== undefined) send('scene-status', { status: patch.status });
    },
    async close() {
      doors.close();
      // Lo último que se editó puede estar esperando su tanda.
      view.flushExplored();
      stopSaving();
      if (saveTimer !== undefined) {
        window.clearTimeout(saveTimer);
        saving = save();
      }
      await Promise.allSettled([...pending.values()].map(move => move.done));
      await saving;
      if (saveAgain) await save();
      closed = true;
      drags.clear();
      for (const timer of remoteDragTimers.values()) window.clearTimeout(timer);
      await client.removeChannel(channel);
    },
  };
}
