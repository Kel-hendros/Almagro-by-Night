import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { GridType } from '../atlas/grid/GridSystem';
import type { MapView } from './MapView';
import type { MapToken, SceneGrid } from './sceneStore';

/** Cada cuánto, como mucho, sale la posición de un token que se arrastra. */
const DRAG_SEND_INTERVAL_MS = 33;
/** Sin noticias de un arrastre ajeno por este tiempo, el token vuelve a su lugar guardado. */
const REMOTE_DRAG_TIMEOUT_MS = 2500;

export type SceneRole = 'narrator' | 'player';
export type SceneStatus = 'wip' | 'ready' | 'in_game' | 'archived';

export interface SceneInfo {
  id: string;
  chronicleId: string;
  name: string;
  status: SceneStatus;
  backgroundUrl: string | null;
}

export interface NewToken {
  name: string;
  x: number;
  y: number;
  size?: number;
  color?: number;
  imageUrl?: string | null;
  characterSheetId?: string | null;
}

export interface ScenePatch {
  name?: string;
  status?: SceneStatus;
  backgroundUrl?: string | null;
  grid?: SceneGrid;
}

/** La escena no existe o quien pregunta no puede verla (para un jugador: no está en juego). */
export class SceneUnavailableError extends Error {
  constructor() {
    super('scene-unavailable');
    this.name = 'SceneUnavailableError';
  }
}

export interface OpenSceneOptions {
  client: SupabaseClient;
  sceneId: string;
  view: MapView;
  /** Un cambio no se pudo guardar; lo que se veía volvió a lo guardado. */
  onError?(message: string, error: unknown): void;
  /** El nombre, el estado o el fondo de la escena cambiaron. */
  onSceneChange?(scene: SceneInfo): void;
  /** La escena dejó de estar disponible para quien mira (el narrador la sacó de juego o la borró). */
  onClosed?(): void;
}

export interface OpenScene {
  readonly role: SceneRole;
  readonly scene: SceneInfo;
  /** Si quien mira puede mover este token. */
  canMove(token: MapToken): boolean;
  /** Avisar a los demás que el token `id` se arrastra por `x`, `y`. */
  sendDrag(id: string, x: number, y: number): void;
  /** Guardar que el token `id` quedó en `x`, `y`. */
  dropToken(id: string, x: number, y: number): Promise<void>;
  addToken(token: NewToken): Promise<MapToken>;
  removeToken(id: string): Promise<void>;
  updateScene(patch: ScenePatch): Promise<void>;
  close(): Promise<void>;
}

interface SceneRow {
  id: string;
  chronicle_id: string;
  name: string;
  status: SceneStatus;
  grid_type: GridType;
  grid_size: number;
  grid_offset_x: number;
  grid_offset_y: number;
  background_url: string | null;
}

interface TokenRow {
  id: string;
  scene_id: string;
  name: string;
  x: number;
  y: number;
  size: number;
  color: number;
  image_url: string | null;
  character_sheet_id: string | null;
}

const sceneFromRow = (row: SceneRow): SceneInfo => ({
  id: row.id,
  chronicleId: row.chronicle_id,
  name: row.name,
  status: row.status,
  backgroundUrl: row.background_url,
});

const gridFromRow = (row: SceneRow): SceneGrid => ({
  type: row.grid_type,
  size: row.grid_size,
  offsetX: row.grid_offset_x,
  offsetY: row.grid_offset_y,
});

const tokenFromRow = (row: TokenRow): MapToken => ({
  id: row.id,
  name: row.name,
  x: row.x,
  y: row.y,
  size: row.size,
  color: row.color,
  imageUrl: row.image_url,
  characterSheetId: row.character_sheet_id,
});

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
  const store = view.store;

  const [sceneResult, roleResult, tokensResult, sheetsResult] = await Promise.all([
    client.from('map_scenes').select('*').eq('id', sceneId).maybeSingle(),
    client.rpc('map_scene_role', { p_scene_id: sceneId }),
    client.from('map_tokens').select('*').eq('scene_id', sceneId),
    client.rpc('get_my_character_sheet_ids'),
  ]);
  const failed = sceneResult.error ?? roleResult.error ?? tokensResult.error ?? sheetsResult.error;
  if (failed) throw failed;
  const sceneRow = sceneResult.data as SceneRow | null;
  const role = roleResult.data as SceneRole | null;
  if (!sceneRow || !role) throw new SceneUnavailableError();

  let scene = sceneFromRow(sceneRow);
  const mySheets = new Set<string>((sheetsResult.data as string[] | null) ?? []);
  /** Dónde está cada token según lo guardado: a donde vuelve si un movimiento se rechaza. */
  const saved = new Map<string, { x: number; y: number }>();
  const remoteDragTimers = new Map<string, number>();
  let pendingDrag: { id: string; x: number; y: number } | null = null;
  let dragTimer: number | undefined;
  let lastDragSent = 0;
  let subscribedBefore = false;
  let closed = false;

  const loadTokens = (rows: TokenRow[]): void => {
    saved.clear();
    for (const row of rows) saved.set(row.id, { x: row.x, y: row.y });
    store.getState().replaceScene({ grid: store.getState().grid, tokens: rows.map(tokenFromRow) });
  };
  const endRemoteDrag = (id: string): void => {
    window.clearTimeout(remoteDragTimers.get(id));
    remoteDragTimers.delete(id);
    view.endRemoteDrag(id);
  };
  const applySceneRow = (row: SceneRow): void => {
    const previous = scene;
    scene = sceneFromRow(row);
    const grid = gridFromRow(row);
    const current = store.getState().grid;
    if (grid.type !== current.type || grid.size !== current.size || grid.offsetX !== current.offsetX || grid.offsetY !== current.offsetY) {
      store.getState().setGrid(grid);
    }
    if (scene.backgroundUrl !== previous.backgroundUrl) void view.setBackground(scene.backgroundUrl);
    options.onSceneChange?.(scene);
  };
  /** Vuelve a leer la escena y sus tokens: tras reconectar, o cuando el narrador avisa un cambio de estado. */
  const reload = async (): Promise<void> => {
    const [sceneAgain, tokensAgain] = await Promise.all([
      client.from('map_scenes').select('*').eq('id', sceneId).maybeSingle(),
      client.from('map_tokens').select('*').eq('scene_id', sceneId),
    ]);
    if (closed) return;
    if (sceneAgain.error || tokensAgain.error) return;
    if (!sceneAgain.data) {
      options.onClosed?.();
      return;
    }
    applySceneRow(sceneAgain.data as SceneRow);
    loadTokens((tokensAgain.data as TokenRow[] | null) ?? []);
  };

  store.getState().setGrid(gridFromRow(sceneRow));
  loadTokens((tokensResult.data as TokenRow[] | null) ?? []);
  await view.setBackground(scene.backgroundUrl);

  // El canal privado comprueba el acceso con la sesión de quien entra.
  await client.realtime.setAuth();
  const channel: RealtimeChannel = client.channel(`map:${sceneId}`, {
    config: { private: true, broadcast: { self: false } },
  });
  const send = (event: string, payload: object): void => {
    void channel.send({ type: 'broadcast', event, payload });
  };

  channel
    .on('broadcast', { event: 'drag' }, ({ payload }) => {
      const { id, x, y } = payload as { id: string; x: number; y: number };
      view.showRemoteDrag(id, x, y);
      window.clearTimeout(remoteDragTimers.get(id));
      remoteDragTimers.set(id, window.setTimeout(() => endRemoteDrag(id), REMOTE_DRAG_TIMEOUT_MS));
    })
    // Un jugador no recibe el aviso de una escena que deja de poder ver: el narrador lo dice por acá.
    .on('broadcast', { event: 'scene-status' }, () => { void reload(); })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'map_tokens', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      const token = tokenFromRow(row as TokenRow);
      saved.set(token.id, { x: token.x, y: token.y });
      store.getState().putToken(token);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'map_tokens', filter: `scene_id=eq.${sceneId}` }, ({ new: row }) => {
      const token = tokenFromRow(row as TokenRow);
      saved.set(token.id, { x: token.x, y: token.y });
      store.getState().putToken(token);
      endRemoteDrag(token.id);
    })
    // Un borrado solo trae el id de la fila, así que no se puede filtrar por escena.
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'map_tokens' }, ({ old }) => {
      const id = (old as { id?: string }).id;
      if (!id || !saved.has(id)) return;
      saved.delete(id);
      store.getState().removeToken(id);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'map_scenes', filter: `id=eq.${sceneId}` }, ({ new: row }) => {
      applySceneRow(row as SceneRow);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'map_scenes' }, ({ old }) => {
      if ((old as { id?: string }).id === sceneId) options.onClosed?.();
    })
    .subscribe((status) => {
      if (status !== 'SUBSCRIBED') return;
      // Lo que cambió mientras no había conexión no llega solo.
      if (subscribedBefore) void reload();
      subscribedBefore = true;
    });

  const flushDrag = (): void => {
    dragTimer = undefined;
    if (!pendingDrag) return;
    lastDragSent = performance.now();
    send('drag', pendingDrag);
    pendingDrag = null;
  };

  return {
    role,
    get scene() { return scene; },
    canMove: (token) => role === 'narrator' || (!!token.characterSheetId && mySheets.has(token.characterSheetId)),
    sendDrag(id, x, y) {
      pendingDrag = { id, x, y };
      if (dragTimer !== undefined) return;
      dragTimer = window.setTimeout(flushDrag, Math.max(0, DRAG_SEND_INTERVAL_MS - (performance.now() - lastDragSent)));
    },
    async dropToken(id, x, y) {
      window.clearTimeout(dragTimer);
      dragTimer = undefined;
      pendingDrag = null;
      const { error } = await client.rpc('move_map_token', { p_token_id: id, p_x: x, p_y: y });
      if (!error) {
        saved.set(id, { x, y });
        return;
      }
      const back = saved.get(id);
      if (back) store.getState().moveToken(id, back.x, back.y);
      options.onError?.('No se pudo mover el token.', error);
    },
    async addToken(token) {
      const { data, error } = await client.from('map_tokens').insert({
        scene_id: sceneId,
        name: token.name,
        x: token.x,
        y: token.y,
        size: token.size ?? 1,
        color: token.color ?? 0x808080,
        image_url: token.imageUrl ?? null,
        character_sheet_id: token.characterSheetId ?? null,
      }).select().single();
      if (error) throw error;
      const added = tokenFromRow(data as TokenRow);
      saved.set(added.id, { x: added.x, y: added.y });
      store.getState().putToken(added);
      return added;
    },
    async removeToken(id) {
      const { error } = await client.from('map_tokens').delete().eq('id', id);
      if (error) throw error;
      saved.delete(id);
      store.getState().removeToken(id);
    },
    async updateScene(patch) {
      const changes: Partial<SceneRow> = {};
      if (patch.name !== undefined) changes.name = patch.name;
      if (patch.status !== undefined) changes.status = patch.status;
      if (patch.backgroundUrl !== undefined) changes.background_url = patch.backgroundUrl;
      if (patch.grid) {
        changes.grid_type = patch.grid.type;
        changes.grid_size = patch.grid.size;
        changes.grid_offset_x = patch.grid.offsetX;
        changes.grid_offset_y = patch.grid.offsetY;
      }
      const { data, error } = await client.from('map_scenes').update(changes).eq('id', sceneId).select().single();
      if (error) throw error;
      applySceneRow(data as SceneRow);
      if (patch.status !== undefined) send('scene-status', { status: patch.status });
    },
    async close() {
      closed = true;
      window.clearTimeout(dragTimer);
      for (const timer of remoteDragTimers.values()) window.clearTimeout(timer);
      await client.removeChannel(channel);
    },
  };
}
