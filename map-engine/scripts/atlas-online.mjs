// Desde map-engine, ejecutar con node scripts/atlas-online.mjs. Para comparar con otra versión, agregar /ruta/a/atlas-vtt.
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

  const { movementLimits, dragPosition, dropPosition, travelLeg, explorationLeg } = await server.ssrLoadModule('/src/engine/tokenMovement.ts');
  const { snapTokenCenter } = await server.ssrLoadModule('/src/atlas/grid/gridPlacement.ts');
  const { squareCellCentre } = await server.ssrLoadModule('/src/atlas/grid/squareLattice.ts');
  const grid = {
    gridSize: 50,
    snapTokenCenter: (x, y, size) => snapTokenCenter({ x, y }, size, 'square', 50,
      (point) => squareCellCentre({ size: 50, offsetX: 0, offsetY: 0 }, point)),
  };
  const bounds = { width: 300, height: 300 };
  const start = { x: 50, y: 150 };
  const pointer = { x: 250, y: 150 };
  const interior = { x: 280, y: 150 };
  const wallAt = (x, props) => ({ id: 'w', type: 'solid', x1: x, y1: 0, x2: x, y2: 300, ...props });
  const segment = (props) => toSegment(wallAt(150, props));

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

    const limits = movementLimits(false, { w: wallAt(150, props) }, bounds);
    assert.deepEqual(dragPosition(limits, start, pointer), position, name);
    assert.equal(dropPosition(limits, position, 1, grid).x > 150, pass, name);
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
  // Selene ya recorrió 14 de 29 m. Al corregir sin soltar, la zona de 15 m
  // se mide desde el origen del segundo arrastre, sin cobrar el retroceso.
  const open = movementLimits(false, {}, bounds);
  const second = [start];
  const step = x => travelLeg(open, second, { x, y: 150 }, { x, y: 150 }, 0.1);
  assert.equal(step(190).meters, 14);
  assert.equal(14 + step(170).meters, 26);
  assert.equal(14 + step(200).meters, 29);
  assert.equal(14 + step(210).meters, 30);
  assert.equal(step(50).meters, 0);
  assert.equal(second.length, 2);
  const exploring = [start];
  const far = explorationLeg(open, exploring, pointer, pointer, 0.1, 15);
  assert.equal(far.meters,15);
  assert.deepEqual(far.at, { x: 200, y: 150 });
  assert.deepEqual(far.drop,far.at);
  assert.equal(explorationLeg(open, exploring, start, start, 0.1, 15).meters, 0);
  const near = explorationLeg(open, exploring, {x:198,y:150}, pointer, 0.1, 15);
  assert.equal(near.at.x,198);
  assert.equal(near.drop.x,200);
  const above = { x: 170, y: 112 };
  const snapped = dropPosition(open, above, 1, grid);
  const estimate = travelLeg(open, second, above, snapped, 0.02);
  assert.equal(estimate.meters, travelLeg(open, second, snapped, snapped, 0.02).meters);
  const diagonal = movePath(walls, start, { x: 250, y: 190 }).at(-1);
  assert(diagonal.x < 150 && diagonal.y > start.y, 'Debe deslizarse por la pared');
  const around = [start, { x: 50, y: 250 }, { x: 250, y: 250 }, pointer];
  assert(!reaches(walls, start, pointer));
  assert(around.slice(1).every((p, i) => reaches(walls, around[i], p)));
  const corner = movementLimits(false, { w: wallAt(150, { y2: 200 }) }, bounds);
  const route = [start];
  const legs = around.slice(1).map(to => travelLeg(corner, route, to, to, 0.02));
  assert(legs[2].meters > 4);
  assert(legs[2].before > 0);
  assert(reaches(walls, legs[2].origin, pointer));
  assert.equal(travelLeg(corner, route, start, start, 0.02).meters, 0);
  assert.deepEqual(around.slice(1).reduce((from, to) => dragPosition(corner, from, to), start), pointer);

  // El centro de la casilla más cercana queda detrás de la puerta.
  const closed = { w: wallAt(165, { type: 'door' }) };
  const limits = movementLimits(false, closed, bounds);
  const rest = dragPosition(limits, start, { x: 270, y: 125 });
  assert(rest.x > 150 && rest.x < 165);
  assert.equal(grid.snapTokenCenter(rest.x, rest.y, 1).x, 175);
  assert.deepEqual(dropPosition(limits, rest, 1, grid), { x: 125, y: 125 });
  assert.equal(dropPosition(limits, rest, 1.5, grid).x, 150);
  assert.equal(dragPosition(limits, rest, { x: 280, y: rest.y }).x, rest.x);
  const opened = movementLimits(false, { w: { ...closed.w, open: true } }, bounds);
  assert.deepEqual(dragPosition(opened, rest, pointer), pointer);
  assert.equal(dropPosition(opened, rest, 1, grid).x, 175);
  const gm = movementLimits(true, closed, bounds);
  assert.deepEqual(dragPosition(gm, start, pointer), pointer);
  assert.equal(dropPosition(gm, rest, 1, grid).x, 175);

  const narrow = movementLimits(false, { ...closed, left: { ...wallAt(145), id: 'left' } }, bounds);
  assert.deepEqual(dropPosition(narrow, rest, 1, grid), rest);
  assert.equal(dragPosition(limits, start, { x: -100, y: 25 }).x, 0);
  assert.equal(dropPosition(limits, { x: 0, y: 25 }, 1, grid).x, 25);
  console.log('OK: rodeo, deslizamiento, grilla, puerta que cambia, narrador, pasillo estrecho y borde');
} finally {
  await server.close();
}
