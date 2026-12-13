// Desde map-engine: node scripts/poi-icons.mjs
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
});

try {
  const { setLocale } = await server.ssrLoadModule('/src/atlas/i18n/index.ts');
  const { es } = await server.ssrLoadModule('/src/atlas/i18n/locales/es/index.ts');
  setLocale('es', { es });
  const { PIN_ICON_GROUPS, PIN_ICON_PATHS, PIN_PALETTE, getPinIconDefinition, resolvePinIcon } =
    await server.ssrLoadModule('/src/atlas/types/pinIcons.ts');
  const { stampGlyph, stampIconName, MAP_ICON_SVG } = await server.ssrLoadModule('/src/atlas/pixi/mapIcons.ts');

  assert.deepEqual(PIN_ICON_GROUPS.map(group => group.name), ['Íconos', 'Urbano', 'Gobierno', 'Mundo de Tinieblas', 'Interior']);
  assert.deepEqual(PIN_PALETTE.filter(slot => slot.kind === 'label').map(slot => slot.id), ['number', 'letter']);
  assert.equal(PIN_ICON_GROUPS[0].places.find(icon => icon.id === 'clue')?.name, 'Pista');
  assert(PIN_ICON_PATHS.clue);
  const visible = PIN_ICON_GROUPS.flatMap(group => group.places.map(icon => icon.id));
  assert.equal(new Set(visible).size, visible.length);
  assert.deepEqual(PIN_ICON_GROUPS[1].places.map(icon => icon.id), [
    'signpost', 'street-sign', 'route-sign', 'traffic-light', 'security-camera', 'dome-camera', 'alarm-panel', 'safe',
  ]);
  assert.deepEqual(PIN_ICON_GROUPS[2].places.map(icon => icon.id), [
    'police', 'ambulance', 'fire-department', 'military', 'guard-booth',
  ]);
  const darkness = PIN_ICON_GROUPS[3].places;
  assert.deepEqual(darkness.map(icon => icon.id), [
    'pentagram', 'rag-doll', 'candle', 'altar', 'phalanx', 'cainite-ankh', 'werewolf', 'mage', 'fae', 'wraith',
  ]);
  for (const icon of darkness) {
    assert(PIN_ICON_PATHS[icon.id]);
    assert.equal(stampIconName(icon.id), icon.name);
  }
  assert.equal(stampIconName('signpost'), 'Cartel');
  for (const id of ['castle', 'forest', 'ruins', 'house', 'location', 'ritual-circle']) {
    assert(!visible.includes(id));
    assert(PIN_ICON_PATHS[id]);
  }
  assert.equal(resolvePinIcon('map-pin'), 'location');
  for (const [id, path] of Object.entries(PIN_ICON_PATHS)) {
    assert(!Object.hasOwn(MAP_ICON_SVG, id));
    assert.equal(resolvePinIcon(id), id);
    assert.equal(stampIconName(id), getPinIconDefinition(id).name);
    assert.deepEqual(stampGlyph(id), { kind: 'silhouette', path });
  }
  console.log('OK: catálogo de POI, secuencias, sellos y compatibilidad con escenas anteriores');
} finally {
  await server.close();
}
