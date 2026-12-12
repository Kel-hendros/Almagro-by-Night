import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { MapView } from '../engine/MapView';
import type { MapToken, SceneGrid } from '../engine/sceneStore';
import { dragPositions, tokenDragSender } from '../engine/tokenDragSync';

/** Cuánto espera quien entra a que alguien le cuente la escena antes de darla por vacía. */
const HELLO_TIMEOUT_MS = 900;

type DragMessage = { id: string; x: number; y: number };
type SceneMessage = { grid: SceneGrid; tokens: MapToken[] };

export interface SceneSync {
  /** Avisar que el token `id` se arrastra por `x`, `y`. */
  sendDrag(id: string, x: number, y: number): void;
  /** Avisar que el token `id` se soltó en `x`, `y`. */
  sendDrop(id: string, x: number, y: number): void;
  /** Avisar de un token nuevo o cambiado. */
  sendToken(token: MapToken): void;
  disconnect(): Promise<void>;
}

export interface SceneSyncOptions {
  client: SupabaseClient;
  sceneId: string;
  view: MapView;
  /** Se llama una vez, cuando ya se sabe si en la sala había alguien: `true` si la escena llegó de otro. */
  onReady?(receivedScene: boolean): void;
  onStatus?(status: string): void;
}

/**
 * Sala de la página de prueba: une una vista a las demás pestañas por un canal público de
 * Supabase Realtime, sin iniciar sesión y sin guardar nada. Quien entra pide la escena a los que
 * ya están. La app usa `openScene` (engine/sceneDb.ts), que guarda y comprueba permisos.
 */
export function connectScene(options: SceneSyncOptions): SceneSync {
  const { client, view, sceneId } = options;
  const channel: RealtimeChannel = client.channel(`abn-map:${sceneId}`, { config: { broadcast: { self: false } } });
  const store = view.store;
  let ready = false;
  let helloTimer: number | undefined;

  const send = (event: string, payload: object): void => {
    void channel.send({ type: 'broadcast', event, payload });
  };
  const drags = tokenDragSender((message) => send('drag', message));
  const becomeReady = (receivedScene: boolean): void => {
    if (ready) return;
    ready = true;
    window.clearTimeout(helloTimer);
    options.onReady?.(receivedScene);
  };

  channel
    .on('broadcast', { event: 'drag' }, ({ payload }) => {
      for (const { id, x, y } of dragPositions(payload)) {
        if (!store.getState().tokens[id]) continue;
        view.showRemoteDrag(id, x, y);
      }
    })
    .on('broadcast', { event: 'drop' }, ({ payload }) => {
      const { id, x, y } = payload as DragMessage;
      store.getState().moveToken(id, x, y);
      view.endRemoteDrag(id);
    })
    .on('broadcast', { event: 'token' }, ({ payload }) => {
      store.getState().putToken(payload as MapToken);
    })
    .on('broadcast', { event: 'hello' }, () => {
      // Solo contesta quien ya tiene la escena.
      if (!ready) return;
      const { grid, tokens } = store.getState();
      send('scene', { grid, tokens: Object.values(tokens) } satisfies SceneMessage);
    })
    .on('broadcast', { event: 'scene' }, ({ payload }) => {
      if (ready) return;
      store.getState().replaceScene(payload as SceneMessage);
      becomeReady(true);
    })
    .subscribe((status) => {
      options.onStatus?.(status);
      if (status !== 'SUBSCRIBED' || ready) return;
      send('hello', {});
      helloTimer = window.setTimeout(() => becomeReady(false), HELLO_TIMEOUT_MS);
    });

  return {
    sendDrag: drags.queue,
    sendDrop(id, x, y) {
      drags.clear();
      send('drop', { id, x, y } satisfies DragMessage);
    },
    sendToken(token) {
      send('token', token);
    },
    async disconnect() {
      window.clearTimeout(helloTimer);
      drags.clear();
      await client.removeChannel(channel);
    },
  };
}
