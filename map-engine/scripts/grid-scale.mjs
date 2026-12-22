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
  const { referenceSize } = await server.ssrLoadModule('/src/engine/GridReference.ts');
  const pair = { a: { x: 12, y: 15 }, b: { x: 42, y: 55 } };
  assert.equal(referenceSize(pair, 1, 1), 50);
  assert.equal(referenceSize(pair, 2, 1.5), 37.5);
  assert.equal(referenceSize({ a: pair.b, b: pair.a }, 2, 1), 25);
  assert.equal(referenceSize({ a: pair.a, b: pair.a }, 1, 1), null);
  for (const meters of [0, -1, NaN, Infinity, 0.01, 20]) assert.equal(referenceSize(pair, meters, 1), null);

  const base = squareGrid(70);
  assert.equal(base.metersPerCell, 1);
  const scene = createSceneStore(base);
  const atlas = createAtlasStore(scene, { notice() {}, menu() {}, removeTokens() {} });
  for (const alpha of [0, 0.33, 0.67, 1]) {
    scene.getState().setGrid({ ...base, alpha });
    const grid = atlas.store.getState().grid;
    assert.equal(grid.opacity, alpha);
    assert(grid.enabled && grid.snapToGrid);
    assert.equal(formatDistance(1, atlas.measurement()), '1m');
  }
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
  // El aura conserva su alcance desde el borde del token aunque el mapa ajuste a la grilla.
  const { AuraPlaces } = await server.ssrLoadModule('/src/atlas/pixi/measure/AuraPlaces.ts');
  const { AuraOnMapMemo } = await server.ssrLoadModule('/src/atlas/measure/auraArea.ts');
  const { areaMapOf } = await server.ssrLoadModule('/src/atlas/measure/areaOnMap.ts');
  const { tokensInArea } = await server.ssrLoadModule('/src/atlas/measure/measureTokens.ts');
  const places = new AuraPlaces();
  const memo = new AuraOnMapMemo();
  const token = { id: 'a', x: 215, y: 208, size: 1 };
  const aura = { id: 'circle', shape: 'circle', follows: 'a', aura: 3, points: [token, { x: 400, y: 208 }] };
  const wall = { id: 'wall', kind: 'wall', type: 'solid', p1: { x: 255, y: 0 }, p2: { x: 255, y: 450 } };
  for (const metersPerCell of [1, 1.5]) {
    scene.getState().setGrid({ ...base, metersPerCell });
    const grid = atlas.store.getState().grid;
    const settings = atlas.measurement();
    const map = areaMapOf(grid, settings, true, [wall]);
    const look = { grid, map, settings, tokens: () => ({ a: token }) };
    const placed = places.place(aura, look);
    const radius = (0.5 + 3 / metersPerCell) * grid.size;
    assert.equal(placed.end.x, token.x + radius);
    assert.equal(places.dragSetting(aura, look).grid.snapToGrid, false);
    assert(grid.snapToGrid);
    const open = memo.get(placed, map, false);
    assert.equal(open.cells, null);
    const candidates = [radius - 2, radius + 2].map((r, id) => ({
      id: String(id), x: token.x + r * 0.6, y: token.y + r * 0.8,
    }));
    assert.deepEqual(tokensInArea(candidates, open.area, grid, open.cells), ['0']);
    assert(!memo.get(placed, map, true).area.contains(candidates[0]));
    token.x += 3;
    assert.equal(places.place(aura, look).shaped.origin.x, token.x);
  }
  // El radio es una ayuda para editar el aura. La regla común conserva su etiqueta.
  const { MeasurePartsVisibility } = await server.ssrLoadModule('/src/atlas/pixi/measurePartsVisibility.ts');
  const { keptAudience } = await server.ssrLoadModule('/src/atlas/measure/auraArea.ts');
  const parts = () => ({
    shape: {}, label: {}, pin: {},
    marks: { rings: [], gmLabel: {}, playersLabel: null, labelForPlayers: () => false },
  });
  const circle = parts(), ruler = parts();
  let selected = null, seen = null;
  const display = new MeasurePartsVisibility(parts(), () => ({
    selectedAura: () => selected, seenOnCanvas: () => seen,
  }), []);
  display.keep(circle, keptAudience(aura));
  display.keep(ruler, { hidden: false });
  assert(circle.shape.visible && !circle.label.visible);
  selected = aura.id;
  display.refresh();
  assert(circle.label.visible);
  seen = () => true;
  display.refresh();
  assert(circle.shape.visible && !circle.label.visible && ruler.label.visible);
  seen = () => false;
  display.refresh();
  assert(!circle.shape.visible && !circle.label.visible);
  seen = null;
  selected = 'otra';
  display.refresh();
  assert(circle.shape.visible && !circle.label.visible);
  atlas.destroy();
  console.log('OK: referencia de la imagen, escala de la regla, movimiento, radios de luz y auras radiales');
} finally {
  await server.close();
}
