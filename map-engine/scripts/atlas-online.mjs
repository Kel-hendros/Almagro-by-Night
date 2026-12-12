// Desde map-engine, ejecutar con node scripts/atlas-online.mjs /ruta/a/atlas-vtt.
// Prueba de compatibilidad de la geometría. No abre una partida ni se conecta a Supabase.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const checkout = process.argv[2];
const movement = checkout
  ? '/@fs/' + resolve(checkout, 'src/app/online/movement')
  : '/src/atlas/online/movement';
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
});

try {
  const { movementWalls } = await server.ssrLoadModule(movement + '/movementWalls.ts');
  const { movePath, reaches } = await server.ssrLoadModule(movement + '/wallCollision.ts');
  const { toSegment } = await server.ssrLoadModule('/src/engine/wallSegments.ts');
  const { computeVisibility, pointInPolygon } = await server.ssrLoadModule('/src/atlas/vision/visibility.ts');

  const bounds = { width: 300, height: 300 };
  const start = { x: 50, y: 150 };
  const pointer = { x: 250, y: 150 };
  const interior = { x: 280, y: 150 };
  const segment = (props) => toSegment({ id: 'w', type: 'solid', x1: 150, y1: 0, x2: 150, y2: 300, ...props });

  for (const [name, props, pass, visible] of [
    ['Pared', {}, false, false],
    ['Puerta cerrada', { type: 'door' }, false, false],
    ['Puerta trabada', { type: 'door', locked: true }, false, false],
    ['Puerta secreta trabada', { type: 'door', locked: true, secret: true }, false, false],
    ['Ventana', { blocks: 'movement' }, false, true],
    ['Puerta abierta', { type: 'door', open: true }, true, true],
  ]) {
    const wall = segment(props);
    const walls = movementWalls([wall], bounds);
    const position = movePath(walls, start, pointer).at(-1);
    const sees = (origin) => pointInPolygon(interior, computeVisibility(origin, 400, [wall], undefined, 'sight'));

    assert.equal(reaches(walls, start, pointer), pass, name);
    assert.equal(position.x > wall.p1.x, pass, name);
    if (pass) assert.deepEqual(position, pointer, name);
    // Mismo cálculo de visión con dos orígenes. Usar el cursor revelaría siempre el interior.
    assert.equal(sees(pointer), true, name);
    assert.equal(sees(position), visible, name);
    console.log(name, { x: position.x, pasa: pass, ve: visible });
  }

  // Es válido doblar en una esquina aunque la recta entre inicio y destino cruce la pared.
  const walls = movementWalls([segment({ y2: 200 })], bounds);
  const diagonal = movePath(walls, start, { x: 250, y: 190 }).at(-1);
  assert(diagonal.x < 150 && diagonal.y > start.y, 'Debe deslizarse por la pared');
  const around = [start, { x: 50, y: 250 }, { x: 250, y: 250 }, pointer];
  assert(!reaches(walls, start, pointer));
  assert(around.slice(1).every((p, i) => reaches(walls, around[i], p)));
  console.log('Diagonal y rodeo de la pared correctos');
} finally {
  await server.close();
}
