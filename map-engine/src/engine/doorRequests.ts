import { computeTokenPixelSize } from '../atlas/pixi/token-renderer/tokenSizing';
import { doorMiddle } from '../atlas/vision/doorSight';
import { movementWalls } from '../atlas/online/movement/movementWalls';
import { reaches } from '../atlas/online/movement/wallCollision';
import type { MapToken, MapWall, SceneState, SceneStore } from './sceneStore';
import { toSegment, wallSegments } from './wallSegments';

// Mismo alcance que PlayerDoorAsks de Atlas, medido al tramo desde el borde del token.
const REACH_CELLS = 1.5;
const EXPIRES_MS = 45_000;

function distanceFromEdge(token: MapToken, wall: MapWall, state: SceneState): number {
  const dx = wall.x2 - wall.x1, dy = wall.y2 - wall.y1;
  const length2 = dx * dx + dy * dy;
  if (!length2 || token.hidden || !token.characterSheetId) return Infinity;
  const t = Math.min(1, Math.max(0, ((token.x - wall.x1) * dx + (token.y - wall.y1) * dy) / length2));
  const x = wall.x1 + t * dx - token.x, y = wall.y1 + t * dy - token.y;
  const d = Math.hypot(x, y);
  const cell = state.grid.size;
  const away = d - computeTokenPixelSize(cell, token.size) / 2;
  if (away > REACH_CELLS * cell) return Infinity;
  // No pedir a través de otra pared, incluso con la iluminación apagada.
  const walls = movementWalls(wallSegments(state.walls), null);
  if (d <= walls.gap + 0.01) return away;
  const share = (d - walls.gap - 0.01) / d;
  return reaches(walls, token, { x: token.x + x * share, y: token.y + y * share }) ? away : Infinity;
}

function ordinaryClosed(wall: MapWall | undefined): wall is MapWall {
  return wall?.type === 'door' && !wall.secret && !wall.open;
}

/** Una puerta por marca. Si hay varios PJ propios, pide el más cercano de los que pueden llegar. */
export function doorTargets(state: SceneState, mine: (token: MapToken) => boolean, seen: ReadonlySet<string> | null,
  covered: (point: { x: number; y: number }) => boolean): Map<string, string> {
  const result = new Map<string, string>();
  const tokens = Object.values(state.tokens).filter(mine);
  for (const wall of Object.values(state.walls)) {
    if (!ordinaryClosed(wall) || (seen && !seen.has(wall.id)) || covered(doorMiddle(toSegment(wall)))) continue;
    let best = Infinity;
    for (const token of tokens) {
      const d = distanceFromEdge(token, wall, state);
      if (d < best) {
        result.set(wall.id, token.id);
        best = d;
      }
    }
  }
  return result;
}

interface Ask {
  id: string;
  doorId: string;
  tokenId: string;
}
export interface DoorPrompt {
  doorId: string;
  name: string;
  locked: boolean;
  answer(open: boolean): void;
}

interface Ports {
  store: SceneStore;
  narrator: boolean;
  inGame(): boolean;
  mine(token: MapToken): boolean;
  send(event: string, payload: object): void;
  show(prompt: DoorPrompt | null): void;
  notice(message: string): void;
}

/** Pedidos transitorios en el canal de la escena. Solo el narrador cambia el muro.
 * El jugador confirma la apertura al recibir la pared guardada por el flujo normal. */
export function doorRequests(ports: Ports) {
  const pending = new Map<string, Ask & { timer: ReturnType<typeof setTimeout> }>();
  const state = ports.store.getState;
  // Un clic al soltar puede llegar al narrador antes que el UPDATE de la posición del PJ.
  const arriving = new Map<string, Ask & { timer: ReturnType<typeof setTimeout> }>();
  let shown = '';
  let closed = false;

  function valid(ask: Ask): boolean {
    const wall = state().walls[ask.doorId];
    const token = state().tokens[ask.tokenId];
    return !closed && ports.inGame() && ordinaryClosed(wall) && !!token && (ports.narrator || ports.mine(token))
      && Number.isFinite(distanceFromEdge(token, wall, state()));
  }

  function remove(id: string): void {
    const ask = pending.get(id) ?? arriving.get(id);
    if (!ask) return;
    arriving.delete(id);
    clearTimeout(ask.timer);
    pending.delete(id);
  }

  function refresh(): void {
    for (const ask of arriving.values()) {
      if (!ports.inGame()) remove(ask.id);
      else if (valid(ask)) {
        remove(ask.id);
        add(ask);
      }
    }
    for (const ask of pending.values()) {
      if (valid(ask)) continue;
      remove(ask.id);
      const wall = state().walls[ask.doorId];
      if (!ports.narrator) {
        if (wall?.open && !wall.secret) ports.notice('La puerta se abrió.');
        else ports.send('door-dismiss', { id: ask.id });
      }
    }
    if (!ports.narrator) return;
    const ask = pending.values().next().value;
    if (!ask) {
      if (shown) ports.show(null);
      shown = '';
      return;
    }
    const { id, doorId, tokenId } = ask;
    const name = state().tokens[tokenId]!.name;
    const locked = !!state().walls[doorId]!.locked;
    const key = JSON.stringify([id, name, locked]);
    if (key === shown) return;
    shown = key;
    ports.show({ doorId, name, locked, answer(open) {
      if (shown !== key || !pending.has(id) || !valid(ask)) return;
      const wall = state().walls[doorId]!;
      if (open && !!wall.locked === locked) {
        // Aceptar una puerta trabada es una decisión explícita. Un solo paso al deshacer.
        const { locked: _lock, ...rest } = wall;
        state().putWall({ ...rest, open: true });
      } else {
        remove(id);
        ports.send('door-dismiss', { id });
        refresh();
      }
    } });
  }

  function add(ask: Ask): boolean {
    if (pending.has(ask.id) || [...pending.values()].some((item) => item.doorId === ask.doorId && item.tokenId === ask.tokenId)) return false;
    const timer = setTimeout(() => {
      remove(ask.id);
      if (!ports.narrator) ports.notice('El pedido de apertura venció.');
      refresh();
    }, EXPIRES_MS);
    pending.set(ask.id, { ...ask, timer });
    return true;
  }

  const stop = ports.store.subscribe((next, prev) => {
    if ((pending.size || arriving.size) && (next.walls !== prev.walls || next.tokens !== prev.tokens || next.grid !== prev.grid)) refresh();
  });
  return {
    refresh,
    request(doorId: string, tokenId: string) {
      if (ports.narrator || closed) return;
      const ask = { id: crypto.randomUUID(), doorId, tokenId };
      if (!valid(ask)) return;
      if (!add(ask)) return ports.notice('Ya pediste abrir esta puerta.');
      ports.send('door-request', ask);
      ports.notice('Le pediste al Narrador que abra la puerta.');
    },
    receive(payload: Partial<Ask> | null) {
      if (!ports.narrator || !payload) return;
      const { id, doorId, tokenId } = payload;
      if (typeof id !== 'string' || typeof doorId !== 'string' || typeof tokenId !== 'string') return;
      if (closed || !ports.inGame() || pending.has(id) || arriving.has(id)) return;
      const ask = { id, doorId, tokenId };
      if (valid(ask)) {
        if (add(ask)) refresh();
      } else if (ordinaryClosed(state().walls[doorId]) && state().tokens[tokenId]?.characterSheetId) {
        arriving.set(id, { ...ask, timer: setTimeout(() => remove(id), 2000) });
      }
    },
    dismiss(payload: Partial<Ask> | null) {
      const id = payload?.id;
      if (typeof id !== 'string' || (!pending.has(id) && !arriving.has(id))) return;
      remove(id);
      if (!ports.narrator) ports.notice('La puerta sigue cerrada.');
      refresh();
    },
    close() {
      closed = true;
      stop();
      for (const id of arriving.keys()) remove(id);
      for (const id of pending.keys()) {
        if (!ports.narrator) ports.send('door-dismiss', { id });
        remove(id);
      }
      if (shown) ports.show(null);
    },
  };
}
