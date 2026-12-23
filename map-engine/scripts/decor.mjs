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
  const { blockingWalls, containsPoint, holdDecor, lightingBarriers, movementBarriers } = await load('engine/decor');
  const { movementLimits, dragPosition } = await load('engine/tokenMovement');
  const { traceContours } = await load('engine/decorSilhouette');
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
    const blocked = (channel) => !pointInPolygon(end, computeVisibility(start, 400, lightingBarriers(walls(), 2), undefined, channel));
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
  // Una pieza importada no cambia hasta el primer clic. Desde ahí el giro
  // avanza hacia la marca siguiente en la dirección elegida.
  for (const [initial, label, up, down] of [
    [6.87549, '7°', 15, 0], [-11.4592, '349°', 0, 345], [359.99, '0°', 15, 345],
    [345, '345°', 0, 330], [-90, '270°', 285, 255], [720, '0°', 15, 345],
  ]) {
    state().patchToken('car', { rotation: initial });
    const rotation = menu()[0].children()[1].stepper;
    assert.equal(rotation.value, label);
    assert.equal(car().rotation, initial);
    rotation.onIncrement();
    assert.equal(car().rotation, up);
    state().patchToken('car', { rotation: initial });
    rotation.onDecrement();
    assert.equal(car().rotation, down);
  }
  state().patchToken('car', { rotation: 0 });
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
  function trace(alpha, size = 10) {
    const pixels = new Uint8ClampedArray(size * size * 4);
    for (let i = 0; i < size * size; i++) pixels[i * 4 + 3] = alpha(i % size, Math.floor(i / size));
    return traceContours(pixels, size, size);
  }
  assert.throws(() => trace(() => 0), /transparente/);
  assert.equal(trace(() => 255)[0].length, 4);
  const contours = trace((x, y) => x >= 2 && x < 8 && y >= 2 && y < 8 ? 255 : 25);
  assert.equal(contours.length, 1);
  assert.equal(contours[0].length, 4);
  const resource = { kind: 'decor', assetId: 'b', width: 4, aspect: 2, contours };
  state().putToken({ id: 'car', name: 'Auto', x: 200, y: 150, size: 1, color: 0, resource });
  for (let flags = 0; flags <= 7; flags++) {
    const [movement, sight, light] = [1, 2, 4].map((bit) => !!(flags & bit));
    state().patchToken('car', { resource: { ...resource, movement, sight, light } });
    assert.deepEqual(channels(), [movement, sight, light]);
  }
  assert(!containsPoint(car(), 50, 280, 150));
  assert(containsPoint(car(), 50, 250, 150));
  state().moveToken('car', 200, 110);
  assert.deepEqual(channels(), clear);
  assert(!containsPoint(car(), 50, 200, 150));
  state().patchToken('car', { rotation: 90 });
  assert(containsPoint(car(), 50, 200, 150));
  assert.deepEqual(channels(), full);
  state().patchToken('car', { resource: { ...car().resource, width: 2 } });
  assert.deepEqual(channels(), clear);

  const hollow = trace((x, y) => x >= 3 && x < 7 && y >= 3 && y < 7 ? 0 : 255);
  assert.equal(hollow.length, 2);
  state().moveToken('car', 200, 150);
  state().patchToken('car', { rotation: 0, resource: { ...car().resource, contours: hollow } });
  assert(!containsPoint(car(), 50, 200, 150));
  assert(containsPoint(car(), 50, 165, 150));
  const separated = trace((x) => x === 4 ? 0 : 255);
  assert.equal(separated.length, 2);
  state().patchToken('car', { resource: { ...car().resource, contours: separated } });
  assert(!containsPoint(car(), 50, 195, 150));
  assert.equal(lightingBarriers(walls(), 2).length, 8);
  assert.equal(movementBarriers(walls(), null).lines.length, 8 * 4);
  assert.equal(lightingBarriers(walls(), 2), lightingBarriers(walls(), 2));
  assert.equal(movementBarriers(walls(), null), movementBarriers(walls(), null));
  console.log('OK: decorados anteriores y siluetas, ocho combinaciones, giro, escala, arrastre, visibilidad, huecos y partes separadas');
} finally {
  await server.close();
}
