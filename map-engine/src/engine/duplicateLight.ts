import { runHistoryTransaction } from '../atlas/stores/history';
import type { SceneStore } from './sceneStore';

const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const;

/** Desplaza todas las copias por igual y conserva los radios en casillas. Una sola edición para deshacer. */
export function duplicateLights(store: SceneStore, ids: readonly string[], bounds: { width: number; height: number } | null): string[] {
  const { lights, tokens, grid, putLight } = store.getState();
  const sources = ids.flatMap((id) => lights[id] ? [lights[id]] : []);
  if (!sources.length) return [];

  // Con Mover, un token encima de la copia se quedaría con el clic.
  const neighbors = [...Object.values(lights), ...Object.values(tokens)];
  for (const step of [grid.size, grid.size * 2, grid.size / 2]) {
    for (const [dx, dy] of directions) {
      const shifted = sources.map((light) => ({ ...light, x: light.x + dx * step, y: light.y + dy * step }));
      if (shifted.some(({ x, y }) => {
        if (bounds && (x < 0 || y < 0 || x > bounds.width || y > bounds.height)) return true;
        return neighbors.some((light) => Math.hypot(light.x - x, light.y - y) < step / 4);
      })) continue;
      return runHistoryTransaction(store, () => shifted.map((light) => {
        const id = crypto.randomUUID();
        putLight({ ...light, id });
        return id;
      }));
    }
  }
  return [];
}
