import { onClipGrid, pointsQ, ringPoints } from '../atlas/annotations/quantized';
import { subtractShapes } from '../atlas/lighting/polygonClip';
import { LIGHT_PRESETS } from '../atlas/lighting/lightPresets';
import type { UnitScale } from '../atlas/lighting/lightingUnits';
import type { EngineLight } from '../atlas/pixi/lighting/engine/types';
import type { WallSegment } from '../atlas/types/wallTypes';
import { lightLevelAt } from '../atlas/vision/lightLevels';
import { LightReaches } from '../atlas/vision/lightReaches';
import { engineLight } from '../atlas/vision/lightSources';
import type { LightReach } from '../atlas/vision/sight';
import type { ShroudLight } from './Lighting';

type Walls = readonly WallSegment[];

// La luz que supera oscuridad mágica abre solo la parte a la que llega.
// Una pared o el ángulo del haz pueden dejar parte del Manto intacta.
function outlines(dark: LightReach, stronger: LightReach[]) {
  const cuts = stronger.filter(light => Math.hypot(light.origin.x - dark.origin.x,
    light.origin.y - dark.origin.y) < light.dim + dark.dim && onClipGrid(light.polygon));
  if (!cuts.length || !onClipGrid(dark.polygon)) return [dark.polygon];
  return subtractShapes([pointsQ(dark.polygon)], cuts.map(light => pointsQ(light.polygon))).map(ringPoints);
}

function boundary(areas: LightReach[], stronger: LightReach[]): Walls {
  const edges: WallSegment[] = [];
  for (const dark of areas) {
    for (const ring of outlines(dark, stronger)) {
      for (const [i, p1] of ring.entries()) {
        const p2 = ring[(i + 1) % ring.length]!;
        if (p1.x === p2.x && p1.y === p2.y) continue;
        edges.push({ id: 'shroud:' + edges.length, kind: 'wall', type: 'solid', p1, p2, passable: true });
      }
    }
  }
  return edges;
}

function sameAreas(a: LightReach[], b: LightReach[]) {
  return a.length === b.length && a.every((area, i) => area === b[i]);
}

/** Dos trazados. Primero se calcula el área de cada Manto sobre la escena real.
 * Solo el segundo, el de la visión y la luz ordinaria, encuentra esos contornos.
 * No se agregan al editor, a las colisiones de movimiento ni a las puertas. */
export class ShroudBarriers {
  private readonly trace = new LightReaches();
  private cached?: { base: Walls; all: LightReach[]; stronger: LightReach[]; sets: Map<string, Walls> };

  resolve(shrouds: readonly ShroudLight[], placed: EngineLight[], scale: UnitScale, base: Walls) {
    const masks = shrouds.map(light => engineLight({
      key: 'shroud:' + light.id, x: light.x, y: light.y,
      emission: { ...LIGHT_PRESETS.darkness.emission, dim: light.diameter / 2 },
    }, scale));
    const piercing = placed.filter(light => !light.darkness && (light.priority ?? 0) > 0);
    const traced = this.trace.sync([...masks, ...piercing], base);
    const all = traced.slice(0, masks.length);
    const stronger = traced.slice(masks.length);
    const applies = (_: unknown, i: number) => !shrouds[i]!.exempt;
    const areas = all.filter(applies);
    // Reusar los segmentos al mover un PJ. Atlas invalida sus sombras si cambia la lista.
    const prev = this.cached;
    if (!prev || prev.base !== base || !sameAreas(prev.all, all) || !sameAreas(prev.stronger, stronger)) {
      this.cached = { base, all, stronger, sets: new Map() };
    }
    const sets = this.cached!.sets;
    const wallsFor = (active: LightReach[]) => {
      if (!active.length) return base;
      const key = active.map(area => all.indexOf(area)).join(',');
      const cached = sets.get(key);
      if (cached) return cached;
      const edges = boundary(active, stronger);
      const walls = edges.length ? [...base, ...edges] : base;
      sets.set(key, walls);
      return walls;
    };
    const darkness = masks.map((light, i) => ({ ...light, area: all[i]!.polygon })).filter(applies);
    // Una lámpara sumergida tampoco ilumina hacia afuera desde el borde de su llama.
    const levels = [...areas, ...stronger];
    const emitters = placed.filter(light => light.darkness || (light.priority ?? 0) > 0 ||
      lightLevelAt(light, { ambient: 0 }, levels) !== 'magical-dark');
    return { walls: wallsFor(areas), wallsFor, emitters, darkness, areas, all };
  }
}
