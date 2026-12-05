/**
 * Página de prueba del motor de mapa (`npm run dev`). No forma parte de la app.
 *
 *   ?scene=nombre   sala en la que se sincroniza (por defecto "demo")
 *   ?img=url        imagen de fondo
 *   ?grid=70        lado de la celda en píxeles de la imagen
 *   ?nav=trackpad   dos dedos desplazan, el pellizco hace zoom
 *   ?luz=0          sin iluminación (por defecto la sala de prueba tiene paredes y luces)
 *   ?jugador=N      mirar como el jugador del token N de la sala de prueba (0 a 4)
 *   ?ambiente=0.1   luz ambiente, de 0 a 1
 */
import { createClient } from '@supabase/supabase-js';
import { MapView, type MapLight, type MapToken, type MapWall } from '../index';
import { squareGrid } from '../engine/sceneStore';
import { connectScene, type SceneSync } from './demoRoom';

// La URL y la clave pública del proyecto, las mismas de js/supabase.js.
const SUPABASE_URL = 'https://queitmvjucbjoeodsgqk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF1ZWl0bXZqdWNiam9lb2RzZ3FrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE4Mzc2MjksImV4cCI6MjA2NzQxMzYyOX0.j_bBFPDCdyjEUNXRfFQPTbJoAPsrp9hOu5MW0PR3VRg';

const params = new URLSearchParams(location.search);
const sceneId = params.get('scene') ?? 'demo';
const gridSize = Number(params.get('grid')) || 70;
const status = document.getElementById('status')!;

function seedTokens(): MapToken[] {
  const cast: Array<[string, number, number]> = [
    ['Selene', 0x8e2b3a, 1], ['Vortex', 0x2f5d8a, 1], ['La Forza', 0x6b4a8c, 1],
    ['Ghoul', 0x4d6b3c, 1], ['Sheriff', 0x9a6a1f, 1.5],
  ];
  return cast.map(([name, color, size], index) => ({
    id: `seed-${index}`,
    name,
    color,
    size,
    vision: { enabled: index < 3 },
    // Tamaño 1.5 ocupa 2×2 y se centra donde se cruzan las celdas; el resto, en el centro de una.
    x: gridSize * (4 + index * 2) + (size === 1.5 ? 0 : gridSize / 2),
    y: gridSize * 5 + (size === 1.5 ? 0 : gridSize / 2),
  }));
}

/** Una casa de dos cuartos con una puerta entre ellos y otra hacia afuera, en celdas. */
function seedWalls(): MapWall[] {
  const g = gridSize;
  const lines: Array<[number, number, number, number, MapWall['type']?]> = [
    [3, 3, 17, 3], [17, 3, 17, 12], [17, 12, 11, 12], [9, 12, 3, 12], [3, 12, 3, 3],
    [9, 12, 11, 12, 'door'],
    [10, 3, 10, 6], [10, 8, 10, 12], [10, 6, 10, 8, 'door'],
    [13, 6, 15, 6], [15, 6, 15, 8],
  ];
  return lines.map(([x1, y1, x2, y2, type = 'solid'], index) => ({
    id: `wall-${index}`, x1: x1 * g, y1: y1 * g, x2: x2 * g, y2: y2 * g, type, ...(index === 8 && { open: true }),
  }));
}

function seedLights(): MapLight[] {
  const g = gridSize;
  return [
    { id: 'torch', x: 5.5 * g, y: 4.5 * g, bright: 3, dim: 6, color: '#ff9a3c', intensity: 1, animation: 'torch' },
    { id: 'lamp', x: 15.5 * g, y: 10.5 * g, bright: 2, dim: 5, color: '#8fb8ff', intensity: 1, animation: 'none' },
    { id: 'street', x: 22.5 * g, y: 15.5 * g, bright: 3, dim: 7, color: '#ffe2a8', intensity: 1, animation: 'none' },
  ];
}

const lit = params.get('luz') !== '0';
const playerToken = params.get('jugador');
const mine = (token: MapToken): boolean => playerToken === null || token.id === `seed-${playerToken}`;

let sync: SceneSync | null = null;
const view = await MapView.create({
  container: document.getElementById('map')!,
  gridSize,
  navigation: params.get('nav') === 'trackpad' ? 'trackpad' : 'mouse',
  canMove: mine,
  playerView: () => playerToken !== null,
  onTokenDrag: (id, x, y) => sync?.sendDrag(id, x, y),
  onTokenDrop: (id, x, y) => sync?.sendDrop(id, x, y),
});

const image = params.get('img');
if (image) await view.setBackground(image);

sync = connectScene({
  client: createClient(SUPABASE_URL, SUPABASE_ANON_KEY),
  sceneId,
  view,
  onStatus: (state) => { status.textContent = `sala "${sceneId}" · ${state}`; },
  onReady: (receivedScene) => {
    if (!receivedScene) view.store.getState().replaceScene({ grid: squareGrid(gridSize), tokens: seedTokens() });
    status.textContent = `sala "${sceneId}" · ${receivedScene ? 'escena recibida de otra pestaña' : 'primera pestaña: escena creada'}`;
  },
});

// Las paredes y las luces de la sala de prueba no se sincronizan: cada pestaña pone las mismas.
const scene = view.store.getState();
for (const wall of seedWalls()) scene.putWall(wall);
for (const light of seedLights()) scene.putLight(light);
scene.setLighting({ enabled: lit, ambient: Number(params.get('ambiente') ?? 0.08) });

// Para inspeccionar desde la consola.
Object.assign(window, { abnMapView: view });
