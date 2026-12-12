// Desde map-engine, ejecutar con node scripts/grid-scale.mjs. No requiere navegador ni base.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
});

try {
  const { createSceneStore, squareGrid } = await server.ssrLoadModule('/src/engine/sceneStore.ts');
  const { createAtlasStore } = await server.ssrLoadModule('/src/engine/atlasStore.ts');
  const { formatDistance } = await server.ssrLoadModule('/src/atlas/grid/measurementFormat.ts');
  const base = squareGrid(70);
  assert.equal(base.metersPerCell, 1);
  const scene = createSceneStore(base);
  const atlas = createAtlasStore(scene, { notice() {}, menu() {}, removeTokens() {} });
  const id = atlas.store.getState().addObject('lights', {
    x: 10, y: 15,
    emission: { bright: 4, dim: 6, sourceRadius: 0.5, intensity: 1, color: '#dddddd', animation: 'none' },
  });

  for (const metersPerCell of [1, 1.5, 2, 0.5, 1]) {
    scene.getState().setGrid({ ...base, metersPerCell });
    assert.equal(formatDistance(6, atlas.measurement()), (6 * metersPerCell) + 'm');
    assert.equal(atlas.movement.settings().unitDistance, metersPerCell);
    assert.equal(atlas.movement.speedOf({ id: 'a' }), 7);

    // La escena guarda radios en casillas y el panel de Atlas los edita en metros.
    const { emission } = atlas.store.getState().objects.lights[id];
    assert.equal(emission.bright, 4 * metersPerCell);
    assert.equal(emission.dim, 6 * metersPerCell);
    assert.equal(emission.sourceRadius, 0.5 * metersPerCell);
    atlas.store.getState().patchObject('lights', id, { x: 100 });
    assert.equal(scene.getState().lights[id].dim, 6);
  }
  atlas.destroy();
  console.log('OK: escala de la regla, movimiento y radios de luz');
} finally {
  await server.close();
}
