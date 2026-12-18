// Desde map-engine, ejecutar con node scripts/alturas.mjs.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configLoader: 'runner',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
});
try {
  const load = (path) => server.ssrLoadModule('/src/' + path + '.ts');
  await load('engine/locale');
  const { createSceneStore, squareGrid } = await load('engine/sceneStore');
  const { createAtlasStore } = await load('engine/atlasStore');
  const { movementLimits, dragPosition } = await load('engine/tokenMovement');
  const { wallSegments } = await load('engine/wallSegments');
  const { computeVisibility, pointInPolygon } = await load('atlas/vision/visibility');
  const { placeDoor, splitWall } = await load('atlas/pixi/lighting/wallEdits');
  const { getHistoryStore } = await load('atlas/stores/history');
  const scene = createSceneStore(squareGrid(50));
  const { store } = createAtlasStore(scene, { notice() {}, removeTokens() {}, menu() { return true; } });
  const state = scene.getState;
  const { heightMenu } = await load('engine/heightMenu');
  const { eyes, section, atHeight, overlapsBody } = await load('engine/heights');
  const { LightReaches } = await load('atlas/vision/lightReaches');
  const wall = { id: 'a', type: 'solid', x1: 150, y1: 0, x2: 150, y2: 300 };
  const start = { x: 50, y: 150 };
  const end = { x: 250, y: 150 };
  const canCross = (body) => dragPosition(movementLimits(false, state().walls, null, body), start, end).x > 150;
  const segments = () => wallSegments(state().walls);
  const sees = (body) => pointInPolygon(end, computeVisibility(start, 400, section(segments(), eyes(body)), undefined, 'sight'));
  const light = { key: 'a', ...start, bright: 300, dim: 400 };
  const reaches = new LightReaches();
  const lit = (elevation) => pointInPolygon(end, reaches.sync([{ ...light, elevation }], segments())[0].polygon);
  state().putWall(wall);
  assert.equal(segments(), section(segments(), -5));
  for (const elevation of [-3, 0, 10]) {
    assert(!canCross({ elevation }) && !sees({ elevation }) && !lit(elevation));
  }
  const rows = () => heightMenu(store, ['a'], { forceRedraw() {} }).children();
  const preset = name => rows().find(r => r.label.startsWith(name)).onClick();
  preset('Murete');
  assert.equal(state().walls.a.wallHeight, 1.2);
  assert(!canCross({}) && sees({}) && !sees({ eyeHeight: 1.1 }) && !sees({ bodyHeight: 1 }));
  assert(canCross({ elevation: 1.2 }));
  assert(!lit(.9) && lit(1.2) && !lit(.9));
  assert.deepEqual(reaches.sync([{ ...light, elevation: 0 }, { ...light, key: 'b', elevation: 2 }], segments())
    .map(r => pointInPolygon(end, r.polygon)), [false, true]);
  assert(splitWall(segments()[0], start).every(p => p.wallHeight === 1.2));
  assert(placeDoor(segments()[0], start, 50, 'door').every(p => p.wallHeight === 1.2));
  preset('Viga');
  assert(canCross({}) && !canCross({ bodyHeight: 2.2 }));
  assert(sees({}) && !sees({ elevation: 1, eyeHeight: 1.2 }));
  assert(!atHeight(state().walls.a, 2.5) && !overlapsBody(state().walls.a, { bodyHeight: 2.1 }));
  rows()[0].stepper.onIncrement();
  assert.equal(state().walls.a.elevation, 2.2);
  preset('Sin límite');
  assert.deepEqual(state().walls.a, wall);
  getHistoryStore(scene).getState().undo();
  assert.equal(state().walls.a.elevation, 2.2);
  getHistoryStore(scene).getState().redo();
  assert.deepEqual(state().walls.a, wall);
  state().putWall({ ...wall, type: 'door', open: true, wallHeight: 3 });
  assert(canCross({}) && sees({}) && lit(0));
  console.log('OK alturas, compatibilidad, puertas, luces simultáneas, cortes, deshacer y rehacer');
} finally {
  await server.close();
}
