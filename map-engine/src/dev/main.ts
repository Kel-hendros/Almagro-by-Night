/**
 * Página de prueba del motor de mapa (`npm run dev`). No forma parte de la app.
 *
 *   ?scene=nombre   sala en la que se sincroniza (por defecto "demo")
 *   ?img=url        imagen de fondo
 *   ?grid=70        lado de la celda en píxeles de la imagen
 *   ?nav=trackpad   dos dedos desplazan, el pellizco hace zoom
 */
import { createClient } from '@supabase/supabase-js';
import { MapView, type MapToken } from '../index';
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
    // Tamaño 1.5 ocupa 2×2 y se centra donde se cruzan las celdas; el resto, en el centro de una.
    x: gridSize * (4 + index * 2) + (size === 1.5 ? 0 : gridSize / 2),
    y: gridSize * 5 + (size === 1.5 ? 0 : gridSize / 2),
  }));
}

let sync: SceneSync | null = null;
const view = await MapView.create({
  container: document.getElementById('map')!,
  gridSize,
  navigation: params.get('nav') === 'trackpad' ? 'trackpad' : 'mouse',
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

// Para inspeccionar desde la consola.
Object.assign(window, { abnMapView: view });
