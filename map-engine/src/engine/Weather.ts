import type { Application, Container } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import { MAP_LAYER_Z } from '../atlas/pixi/mapLayerOrder';
import type { WeatherLayer, WeatherLayerDeps } from '../atlas/pixi/weather/WeatherLayer';
import { createViewWeather } from '../atlas/pixi/weather/viewWeather';
import type { MapImage } from './MapImage';
import type { SceneStore } from './sceneStore';

export interface WeatherDeps {
  app: Application;
  viewport: Viewport;
  store: SceneStore;
  map: MapImage;
  /** La capa de la iluminación: el clima va debajo, salvo lo que brilla solo (las brasas), que va encima. */
  lightingLayer: Container;
}

/**
 * El clima de la escena (`WeatherLayer` de Atlas) sobre el mapa. Atlas ordena las capas del mapa
 * por su zIndex (`MAP_LAYER_Z`); acá van en el orden en que se agregan, así que el clima se pone
 * justo debajo de la iluminación, o justo encima cuando su tipo brilla solo, como lo pide su zIndex.
 */
export class Weather {
  private spatial = false;
  private spatialRain = false;
  private readonly layer: WeatherLayer;
  private readonly unsubscribe: () => void;

  constructor(private readonly deps: WeatherDeps) {
    // Atlas lee de la escena `weather`, `grid.size` y `lighting` (si está prendida): la escena de acá tiene los tres.
    this.layer = createViewWeather(deps.app, deps.viewport, deps.store as unknown as WeatherLayerDeps['store']);
    this.layer.cover(deps.map);
    this.place();
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.layer.setMode(reduced ? 'poster' : 'play');
    this.unsubscribe = deps.store.subscribe(() => this.place());
  }

  useSpatialMap(spatial: boolean): void {
    this.spatial = spatial;
    this.place();
  }

  private place(): void {
    // Al dibujar la lluvia en el mundo, retirar también el ticker de Pixi.
    const spatialRain = this.spatial && this.deps.store.getState().weather?.kind === 'rain';
    if (spatialRain !== this.spatialRain) {
      this.spatialRain = spatialRain;
      this.layer.cover(spatialRain ? { worldRect: null, onChange: () => () => {} } : this.deps.map);
    }
    const { viewport, lightingLayer } = this.deps;
    const { container } = this.layer;
    const above = container.zIndex > MAP_LAYER_Z.weather;
    if (container.parent === viewport) {
      const at = viewport.getChildIndex(container);
      const light = viewport.getChildIndex(lightingLayer);
      if (above ? at === light + 1 : at === light - 1) return;
      viewport.removeChild(container);
    }
    const light = viewport.getChildIndex(lightingLayer);
    viewport.addChildAt(container, above ? light + 1 : light);
  }

  destroy(): void {
    this.unsubscribe();
    this.layer.destroy();
  }
}
