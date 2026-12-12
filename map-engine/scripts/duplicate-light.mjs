// Desde map-engine, ejecutar con node scripts/duplicate-light.mjs.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
});

try {
  await server.ssrLoadModule('/src/engine/locale.ts');
  const { createSceneStore, squareGrid } = await server.ssrLoadModule('/src/engine/sceneStore.ts');
  const { createAtlasStore } = await server.ssrLoadModule('/src/engine/atlasStore.ts');
  const { duplicateLight } = await server.ssrLoadModule('/src/engine/duplicateLight.ts');
  const { showLightMenu } = await server.ssrLoadModule('/src/atlas/pixi/lighting/lightingMenus.ts');
  const { getHistoryStore } = await server.ssrLoadModule('/src/atlas/stores/history.ts');
  const scene = createSceneStore({ ...squareGrid(50), metersPerCell: 1.5, alpha: 0 });
  const history = getHistoryStore(scene);
  let entries;
  const atlas = createAtlasStore(scene, { notice() {}, removeTokens() {}, menu(items) { entries = items; return true; } });
  const source = {
    id: 'original', x: 175, y: 175, kind: 'lantern', animation: 'torch', color: '#ee8833',
    bright: 3.5, dim: 6, intensity: 0.8, rotation: 120, angle: 90, innerAngle: 45,
    sourceRadius: 0.25, priority: 2, activeBelowAmbient: 0.3,
  };
  scene.getState().putLight(source);
  const bounds = { width: 200, height: 200 };
  const menu = { store: atlas.store, duplicateLight: (id) => duplicateLight(scene, id, bounds) };
  showLightMenu(menu, source.id, 0, 0);
  assert.deepEqual(entries.map((e) => e.label), ['Configurar luz…', 'Apagar', 'Duplicar', 'Eliminar luz']);
  const copy = entries[2].onClick();
  assert(copy && copy !== source.id);
  const lights = () => scene.getState().lights;
  assert.deepEqual(lights()[copy], { ...source, id: copy, x: 125 });
  history.getState().undo();
  assert.deepEqual(lights(), { original: source });
  history.getState().redo();
  assert(lights()[copy]);

  entries[1].onClick();
  showLightMenu(menu, source.id, 0, 0);
  assert.equal(entries[1].label, 'Encender');
  const second = entries[2].onClick();
  assert.deepEqual(lights()[second], { ...source, id: second, hidden: true, y: 125 });
  assert.equal(lights()[copy].hidden, undefined);
  entries[3].onClick();
  entries[2].onClick(); // La original ya no existe.
  assert.deepEqual(Object.keys(lights()).sort(), [copy, second].sort());
  atlas.destroy();
  console.log('OK: menú de luz, copia independiente, bordes, encendido, deshacer y rehacer');
} finally {
  await server.close();
}
