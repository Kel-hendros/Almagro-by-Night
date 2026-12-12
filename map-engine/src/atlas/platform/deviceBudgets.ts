// De los límites por dispositivo de Atlas, el mapa solo usa los del lienzo de niebla.
import type { FogCanvasBudget } from '../fog/fogCanvasSize';

export type MemoryClass = 'desktop' | 'mobile';
export type DeviceBudgets = FogCanvasBudget;

const desktop = { fogCanvasSide: Infinity, fogCanvasPixels: 5200 * 5200 };
const mobile = { fogCanvasSide: 3072, fogCanvasPixels: 3072 * 3072 };

export function budgetsFor(memoryClass: MemoryClass): DeviceBudgets {
  return memoryClass === 'mobile' ? mobile : desktop;
}
