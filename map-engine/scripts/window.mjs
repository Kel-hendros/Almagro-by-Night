// Desde map-engine, ejecutar con node scripts/window.mjs.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configLoader: 'runner',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
});

try {
  await server.ssrLoadModule('/src/engine/locale.ts');
  const { createSceneStore, squareGrid } = await server.ssrLoadModule('/src/engine/sceneStore.ts');
  const { createAtlasStore } = await server.ssrLoadModule('/src/engine/atlasStore.ts');
  const { Graphics } = await import('pixi.js');
  const { drawWindowIcons } = await server.ssrLoadModule('/src/engine/windowIcons.ts');
  const { DoorPlacement } = await server.ssrLoadModule('/src/atlas/pixi/vision/DoorPlacement.ts');
  const { WallInteraction } = await server.ssrLoadModule('/src/atlas/pixi/vision/WallInteraction.ts');
  const { heightMenu } = await server.ssrLoadModule('/src/engine/heightMenu.ts');
  const { wallBlockingMenu } = await server.ssrLoadModule('/src/engine/wallBlockingMenu.ts');
  const { showWallMenu } = await server.ssrLoadModule('/src/atlas/pixi/lighting/lightingMenus.ts');
  const { getHistoryStore } = await server.ssrLoadModule('/src/atlas/stores/history.ts');
  const scene = createSceneStore(squareGrid(50));
  let entries, preview, hit = 'muro';
  const { store } = createAtlasStore(scene, { notice() {}, removeTokens() {}, menu(items) { entries = items; return true; } });
  const renderer = {
    hitTestVertices: () => null, hitTestWalls: () => hit, setSelectedWalls() {}, forceRedraw() {},
    preview: { showDoor: (...args) => { preview = args; }, clearDoor: () => { preview = null; } },
  };
  const walls = new WallInteraction(store, renderer);
  const doors = new DoorPlacement(store, renderer, walls);
  const menu = { store, walls, doors, wallRenderer: renderer, heightMenu: (ids) => heightMenu(store, ids, renderer), blockingMenu: (ids) => wallBlockingMenu(store, ids, renderer), lightAt: () => null };
  const click = (label) => {
    showWallMenu(menu, 150, 100, 0, 0);
    const item = entries.find((e) => e.label === label && (!e.visible || e.visible()));
    assert(item, label);
    item.onClick();
  };
  const pieces = () => Object.values(scene.getState().walls).sort((a, b) => a.y1 - b.y1);
  const source = { id: hit, type: 'solid', x1: 150, y1: 0, x2: 150, y2: 300, chainId: 'sala' };
  scene.getState().putWall(source);
  click('Colocar ventana');
  doors.cancel();
  assert.deepEqual(pieces(), [source]);
  click('Colocar ventana');
  doors.move({ x: 150, y: 150 });
  assert.deepEqual(preview, [{ x: 150, y: 125 }, { x: 150, y: 175 }, 'window']);
  doors.confirm();
  const placed = pieces();
  assert.deepEqual(placed.map((w) => [w.type, w.y1, w.y2, w.blocks]), [
    ['solid', 0, 125, undefined], ['solid', 125, 175, 'movement'], ['solid', 175, 300, undefined],
  ]);
  assert(placed.every((w) => w.chainId === 'sala' && !w.open));
  // La marca acompaña al tramo central y escala con la grilla, incluso si hay puertas al lado.
  const icons = new Graphics();
  const iconBounds = () => {
    drawWindowIcons(icons, store.getState());
    const { x, y, width, height } = icons.getLocalBounds();
    return { x: x + width / 2, y: y + height / 2, width };
  };
  const badge = iconBounds();
  assert.equal(badge.x, 150);
  assert.equal(badge.y, 150);
  assert(badge.width > 0);
  const history = getHistoryStore(scene);
  history.getState().undo();
  assert.deepEqual(pieces(), [source]);
  history.getState().redo();
  hit = placed[1].id;
  click('Quitar ventana');
  assert(pieces().every((w) => w.blocks === undefined));
  assert.equal(iconBounds().width, 0);
  history.getState().undo();
  assert.deepEqual(pieces(), placed);
  hit = placed[0].id;
  click('Colocar puerta');
  doors.confirm();
  assert.deepEqual(iconBounds(), badge);
  hit = pieces().find((w) => w.type === 'door').id;
  click('Quitar puerta');
  assert.deepEqual(pieces().filter((w) => w.blocks === 'movement'), [placed[1]]);
  scene.getState().setGrid(squareGrid(100));
  assert(Math.abs(iconBounds().width - badge.width * 2) < 0.001);
  icons.destroy();
  console.log('OK: ícono, escala, menú, cancelar, colocar y quitar ventana, deshacer, rehacer y puerta contigua');
} finally {
  await server.close();
}
