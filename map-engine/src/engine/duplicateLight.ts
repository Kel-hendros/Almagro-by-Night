import type { SceneStore } from './sceneStore';

const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const;

/** Copia la luz tal como se guarda, con sus radios en casillas. Una sola edición para deshacer. */
export function duplicateLight(store: SceneStore, id: string, bounds: { width: number; height: number } | null): string | null {
  const { lights, grid, putLight } = store.getState();
  const source = lights[id];
  if (!source) return null;

  // Preferir un lugar libre a una casilla. En una esquina o un mapa chico, probar también a medio paso.
  const neighbors = Object.values(lights);
  for (const step of [grid.size, grid.size * 2, grid.size / 2]) {
    for (const [dx, dy] of directions) {
      const x = source.x + dx * step;
      const y = source.y + dy * step;
      if (bounds && (x < 0 || y < 0 || x > bounds.width || y > bounds.height)) continue;
      if (neighbors.some((light) => Math.hypot(light.x - x, light.y - y) < step / 4)) continue;
      const copyId = crypto.randomUUID();
      putLight({ ...source, id: copyId, x, y });
      return copyId;
    }
  }
  return null;
}
