import assert from 'node:assert/strict';
import { sceneAssetUrl } from '../../map-engine/src/engine/sceneAssets.ts';

const api = 'http://192.0.2.44:54321';
const path = '/storage/v1/object/public/encounter-assets/retrato%20de%20Juli%C3%A1n.png?v=2';
const local = sceneAssetUrl(api);
const initial = local(api + path);
assert.equal(initial, api + path);
for (const host of ['127.0.0.1', 'localhost', '[::1]']) {
  const update = 'http://' + host + ':54321' + path;
  assert.equal(local(update), initial);
  assert.equal(sceneAssetUrl(null)(update), update);
}
for (const value of [null, '', 'data:image/jpeg;base64,abcdef', '/images/avatar.png',
  'https://example.com' + path, 'http://localhost:54322' + path, 'http://127.0.0.1:54321/rest/v1/map_tokens']) {
  assert.equal(local(value), value);
}
console.log('OK · El retrato en red conserva su URL al recibir cambios en vivo.');
