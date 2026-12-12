// Desde map-engine, ejecutar con node scripts/door-requests.mjs.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configLoader: 'runner',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
});

try {
  const { createSceneStore, squareGrid } = await server.ssrLoadModule('/src/engine/sceneStore.ts');
  const { doorRequests, doorTargets } = await server.ssrLoadModule('/src/engine/doorRequests.ts');
  const { getHistoryStore } = await server.ssrLoadModule('/src/atlas/stores/history.ts');
  const { computeTokenPixelSize } = await server.ssrLoadModule('/src/atlas/pixi/token-renderer/tokenSizing.ts');
  const grid = squareGrid(50);
  const player = createSceneStore(grid);
  const gm = createSceneStore(grid);
  const door = { id: 'door', type: 'door', locked: true, x1: 200, y1: 50, x2: 200, y2: 250 };
  const token = { id: 'a', name: 'Roberto', x: 140, y: 80, size: 1, characterSheetId: 'own' };
  const mine = (t) => t.characterSheetId === 'own';
  const actors = [token, { ...token, id: 'b', name: 'Eva', x: 115 }, { ...token, id: 'other', x: 190, characterSheetId: 'other' }];
  for (const store of [player, gm]) {
    store.getState().replaceScene({ grid, walls: [door], tokens: actors });
  }
  const state = player.getState;
  const target = (seen = null, fog = false) => doorTargets(state(), mine, seen, () => fog).get('door');
  assert.equal(target(), 'a');
  assert.equal(target(new Set()), undefined);
  assert.equal(target(null, true), undefined);
  for (const patch of [{ secret: true }, { open: true }, { type: 'solid', blocks: 'movement' }]) {
    state().putWall({ ...door, ...patch });
    assert.equal(target(), undefined);
  }
  state().putWall(door);
  state().putWall({ ...door, type: 'solid', id: 'wall', x1: 180, x2: 180 });
  assert.equal(target(), undefined);
  state().removeWall('wall');
  state().putToken({ ...token, hidden: true });
  assert.equal(target(), 'b');
  state().moveToken('b', 50, 80);
  const edge = 200 - computeTokenPixelSize(50, 1) / 2 - 1.5 * 50;
  state().putToken({ ...token, x: edge - 0.1 });
  assert.equal(target(), undefined);
  state().putToken({ ...token, x: edge + 0.1 });
  assert.equal(target(), 'a');
  state().putToken(token);
  let prompt = null;
  let playing = true;
  const messages = [];
  const sent = [];
  const ports = { inGame: () => playing, mine, notice: (text) => messages.push(text), show: (p) => { prompt = p; } };
  const narrator = doorRequests({ ...ports, narrator: true, store: gm, send: (_, data) => client.dismiss(data) });
  const client = doorRequests({ ...ports, narrator: false, store: player, send(event, data) {
    sent.push(event);
    if (event === 'door-request') narrator.receive(data);
    else narrator.dismiss(data);
  } });
  try {
    client.request('door', 'other');
    assert.equal(sent.length, 0);
    client.request('door', 'a');
    client.request('door', 'a');
    assert.equal(sent.length, 1);
    assert(prompt.locked && prompt.name === 'Roberto');
    assert(!state().walls.door.open);
    const stale = prompt;
    state().moveToken('b', 115, 80);
    client.request('door', 'b');
    prompt.answer(false);
    assert.equal(messages.at(-1), 'La puerta sigue cerrada.');
    assert.equal(prompt.name, 'Eva');
    stale.answer(true);
    assert(!gm.getState().walls.door.open);
    gm.getState().moveToken('b', 50, 80);
    assert.equal(prompt, null);
    client.request('door', 'a');
    prompt.answer(true);
    assert.equal(prompt, null);
    assert(gm.getState().walls.door.open && !gm.getState().walls.door.locked);
    state().putWall(gm.getState().walls.door);
    assert.equal(messages.at(-1), 'La puerta se abrió.');
    getHistoryStore(gm).getState().undo();
    assert.deepEqual(gm.getState().walls.door, door);
    state().putWall(door);
    gm.getState().moveToken('a', 20, 80);
    client.request('door', 'a');
    assert.equal(prompt, null);
    gm.getState().putToken(token);
    assert.equal(prompt.name, 'Roberto');
    state().moveToken('a', 20, 80);
    assert.equal(prompt, null);
    state().putToken(token);
    client.request('door', 'a');
    playing = false;
    narrator.refresh();
    assert.equal(prompt, null);
    assert(!gm.getState().walls.door.open);
    console.log('OK: cercanía, visibilidad, propiedad, cola, rechazo, apertura, deshacer, orden de entrega y fin de encuentro');
  } finally {
    client.close();
    narrator.close();
  }
} finally {
  await server.close();
}
