// Desde map-engine, ejecutar con node scripts/decor.mjs.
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
  const { tokensOf } = await load('engine/atlasStore');
  const { decorMenu } = await load('engine/decorMenu');
  const { blockingWalls, containsPoint, holdDecor } = await load('engine/decor');
  const { movementLimits, dragPosition } = await load('engine/tokenMovement');
  const { wallSegments } = await load('engine/wallSegments');
  const { computeVisibility, pointInPolygon } = await load('atlas/vision/visibility');
  const scene = createSceneStore(squareGrid(50));
  const state = scene.getState;
  const car = () => state().tokens.car;
  const walls = () => blockingWalls(state());
  state().putToken({
    id: 'car', name: 'Auto', x: 200, y: 150, size: 1, color: 0,
    resource: { kind: 'decor', assetId: 'a', width: 4, aspect: 2 },
  });
  assert(!tokensOf(state().tokens).car);
  const menu = () => decorMenu(scene, 'car', (patch) => state().patchToken('car', patch),
    () => assert.fail(), () => state().removeToken('car'));
  const blocks = menu().find((row) => row.label === 'Bloquea');
  let rows = blocks.children();
  const stop = blocks.subscribe(() => { rows = blocks.children(); });
  assert.deepEqual(rows.map((r) => r.checked), [false, false, false]);
  const start = { x: 30, y: 150 }, end = { x: 370, y: 150 };
  function channels() {
    const moved = dragPosition(movementLimits(false, walls(), null), start, end);
    const blocked = (channel) => !pointInPolygon(end, computeVisibility(start, 400, wallSegments(walls()), undefined, channel));
    return [moved.x < 200, blocked('sight'), blocked('light')];
  }
  for (const flags of [0, 1, 3, 2, 6, 4, 5, 7]) {
    const expected = [1, 2, 4].map((bit) => !!(flags & bit));
    rows.find((row, i) => row.checked !== expected[i])?.onClick();
    assert.deepEqual(rows.map((r) => r.checked), expected);
    assert.deepEqual(channels(), expected);
    assert.equal(Object.keys(walls()).length, flags ? 4 : 0);
    assert.equal(Object.keys(state().walls).length, 0);
    assert.deepEqual(dragPosition(movementLimits(true, walls(), null), start, end), end);
  }
  stop();
  const cached = walls();
  state().putToken({ id: 'pj', name: 'PJ', ...start, size: 1, color: 1 });
  assert.equal(walls(), cached);
  assert(containsPoint(car(), 50, 280, 150));
  const [width, turn] = menu()[0].children();
  for (let i = 0; i < 6; i++) turn.stepper.onIncrement();
  assert.equal(car().rotation, 90);
  assert(!containsPoint(car(), 50, 280, 150));
  assert.equal(walls()['decor:car:0'].x1, 250);
  width.stepper.onIncrement();
  assert.equal(walls()['decor:car:0'].x1, 253.125);
  const clear = [false, false, false], full = [true, true, true];
  holdDecor(scene, 'car', { x: 200, y: 340 });
  assert.deepEqual(channels(), clear);
  holdDecor(scene, 'car', null);
  assert.deepEqual(channels(), full);
  state().moveToken('car', 200, 340);
  assert.deepEqual(channels(), clear);
  state().moveToken('car', 200, 150);
  menu().find((item) => item.label === 'Ocultar').onClick();
  assert.deepEqual(channels(), clear);
  menu().find((item) => item.label === 'Mostrar').onClick();
  assert.deepEqual(channels(), full);
  menu().find((item) => item.destructive).onClick();
  assert.deepEqual(channels(), clear);
  console.log('OK: decorados, ocho combinaciones, giro, escala, arrastre, ocultar, mostrar y eliminar');
} finally {
  await server.close();
}
