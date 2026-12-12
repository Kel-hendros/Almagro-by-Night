// Desde map-engine, ejecutar con node scripts/wall-blocking.mjs.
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
  const { wallBlockingMenu } = await load('engine/wallBlockingMenu');
  const { movementLimits, dragPosition } = await load('engine/tokenMovement');
  const { wallSegments } = await load('engine/wallSegments');
  const { computeVisibility, pointInPolygon } = await load('atlas/vision/visibility');
  const { placeDoor, splitWall } = await load('atlas/pixi/lighting/wallEdits');
  const { getHistoryStore } = await load('atlas/stores/history');
  const scene = createSceneStore(squareGrid(50));
  const { store } = createAtlasStore(scene, { notice() {}, removeTokens() {}, menu() { return true; } });
  const state = scene.getState;
  const wall = { id: 'a', type: 'solid', x1: 150, y1: 0, x2: 150, y2: 300 };
  state().putWall(wall);
  const menu = (ids) => wallBlockingMenu(store, ids, { forceRedraw() {} });
  const single = menu(['a']);
  const start = { x: 50, y: 150 };
  const end = { x: 250, y: 150 };
  let rows;
  const draw = () => { rows = single.children(); };
  const stop = single.subscribe(draw);
  draw();
  assert.deepEqual(rows.map((r) => r.label), ['Paso', 'Visión', 'Luz']);
  assert(rows.every((r) => r.checked && r.keepOpen));
  // Recorrer las ocho combinaciones cambiando una sola casilla en cada paso.
  for (const flags of [7, 6, 4, 5, 1, 0, 2, 3]) {
    const expected = [1, 2, 4].map((bit) => !!(flags & bit));
    rows.find((row, i) => row.checked !== expected[i])?.onClick();
    await Promise.resolve();
    assert.deepEqual(rows.map((r) => r.checked), expected);
    const walls = state().walls;
    const limits = movementLimits(false, walls, null);
    const blocked = (channel) => !pointInPolygon(end, computeVisibility(start, 400, wallSegments(walls), undefined, channel));
    assert.deepEqual([dragPosition(limits, start, end).x < 150, blocked('sight'), blocked('light')], expected);
    assert.deepEqual(dragPosition(movementLimits(true, walls, null), start, end), end);
  }
  stop();
  state().putWall({ ...wall, passable: true });
  const curtain = wallSegments(state().walls)[0];
  assert(splitWall(curtain, start).every((part) => part.passable));
  for (const kind of ['door', 'secret-door', 'window']) {
    const parts = placeDoor(curtain, start, 50, kind);
    assert.deepEqual(parts.map((part) => !!part.passable), [true, false, true]);
  }
  state().putWall({ ...wall, id: 'b', blocks: 'movement' });
  state().putWall({ ...wall, id: 'c', type: 'door', locked: true });
  assert(menu(['c']).children()[0].disabled);
  const mixed = menu(['a', 'b', 'c']);
  assert(mixed.children().every((r) => r.indeterminate));
  mixed.children()[1].onClick();
  assert.equal(state().walls.b.blocks, 'sight');
  assert.equal(state().walls.a.blocks, undefined);
  mixed.children()[0].onClick();
  assert(!state().walls.a.passable);
  mixed.children()[0].onClick();
  assert(state().walls.a.passable && state().walls.b.passable && !state().walls.c.passable);
  getHistoryStore(scene).getState().undo();
  assert(!state().walls.a.passable && !state().walls.b.passable);
  assert.equal(state().walls.b.blocks, 'sight');
  console.log('OK: ocho combinaciones, paso del narrador, cortes, puertas, ventanas, selección mixta y deshacer');
} finally {
  await server.close();
}
