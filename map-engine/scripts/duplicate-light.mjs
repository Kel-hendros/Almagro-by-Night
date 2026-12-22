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
  const { duplicateLights } = await server.ssrLoadModule('/src/engine/duplicateLight.ts');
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
  const menu = { store: atlas.store, duplicateLight: (id) => duplicateLights(scene, [id], bounds)[0] };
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
  const { lightEdits } = await server.ssrLoadModule('/src/atlas/pixi/lighting/lightEdits.ts');
  const { selectionAfterLightPress } = await server.ssrLoadModule('/src/atlas/lighting/lightSelection.ts');
  const { TokenClipboard } = await server.ssrLoadModule('/src/engine/TokenClipboard.ts');
  const state = () => atlas.store.getState();
  const select = (id, add) => {
    const next = selectionAfterLightPress(state(), id, add);
    if (next) state().setSelection(next);
  };
  state().patchObject('lights', copy, { rotation: 45 });
  select(copy, false);
  select(second, true);
  select(copy, false);
  state().patchObject('lights', second, {
    emission: { ...state().objects.lights[second].emission, intensity: 0.35, dim: 12 },
  });
  const before = lights();
  const edits = lightEdits(atlas.store, copy);
  edits.emission({ ...state().objects.lights[copy].emission, color: '#ddee11' }, ['color']);
  for (const id of [copy, second]) assert.deepEqual(lights()[id], { ...before[id], color: '#ddee11' });
  assert.deepEqual(state().selectedIds, [copy, second]);
  history.getState().undo();
  assert.deepEqual(lights(), before);
  edits.remove();
  assert.equal(Object.keys(lights()).length, 0);
  history.getState().undo();
  assert.deepEqual(lights(), before);

  globalThis.window = new EventTarget();
  const clipboard = new TokenClipboard({
    atlas, store: scene, bounds: () => bounds, canEdit: () => true,
    viewport: { toWorld: () => ({ x: 50, y: 50 }) }, canvas: { getBoundingClientRect: () => ({}) },
    failed(error) { throw error; },
  });
  state().setSelection([copy, second]);
  await clipboard.duplicate();
  assert.equal(Object.keys(lights()).length, 4);
  assert.equal(state().selectedIds.length, 2);
  const [a, b] = state().selectedIds.map((id) => lights()[id]);
  assert.equal(a.x - b.x, before[copy].x - before[second].x);
  assert.equal(a.y - b.y, before[copy].y - before[second].y);
  history.getState().undo();
  assert.deepEqual(lights(), before);
  state().setSelection([copy, second]);
  assert(await clipboard.copy());
  await clipboard.paste();
  const pasted = state().selectedIds;
  assert.equal(pasted.length, 2);
  assert.equal(lights()[pasted[0]].rotation, 45);
  assert.equal(lights()[pasted[1]].hidden, true);
  assert(await clipboard.cut());
  assert.deepEqual(lights(), before);
  history.getState().undo();
  assert.equal(Object.keys(lights()).length, 4);
  clipboard.destroy();
  atlas.destroy();
  console.log('OK: menú de luz, edición múltiple, duplicar, copiar, pegar, cortar, bordes, deshacer y rehacer');
} finally {
  await server.close();
}
