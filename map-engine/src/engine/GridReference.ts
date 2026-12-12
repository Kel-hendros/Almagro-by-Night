import type { GridAlignmentController } from '../atlas/pixi/GridAlignmentController';
import type { AlignmentPoint, AlignmentResult, MeasurementPair } from '../atlas/pixi/gridAlignmentMath';
import type { SceneGrid } from './sceneStore';

/** El largo se mide sobre la imagen, no sobre la pantalla ni sobre la grilla anterior. */
export function referenceSize({ a, b }: MeasurementPair, meters: number, metersPerCell: number): number | null {
  if (!Number.isFinite(meters) || meters <= 0) return null;
  const size = Math.hypot(b.x - a.x, b.y - a.y) * metersPerCell / meters;
  // Los mismos límites que permite el campo Casilla (px).
  return size >= 10 && size <= 500 ? Math.round(size * 1000) / 1000 : null;
}

const number = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 3 });

/** Sobre una imagen sin líneas, un arrastre o dos clics definen una distancia conocida. */
export class GridReference {
  private readonly events = new AbortController();
  private start: AlignmentPoint | null = null;
  private end: AlignmentPoint | null = null;
  private press: { pointerId: number; x: number; y: number; first: boolean } | null = null;
  private meters = 1;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly controller: GridAlignmentController,
    private readonly sceneGrid: () => SceneGrid,
    private readonly preview: (result: AlignmentResult | null, hint: string) => void,
  ) {
    const options = { capture: true, signal: this.events.signal };
    window.addEventListener('pointerdown', this.down, options);
    window.addEventListener('pointermove', this.move, options);
    window.addEventListener('pointerup', this.up, options);
    window.addEventListener('pointercancel', this.cancel, options);
    this.canvas.style.cursor = 'crosshair';
  }

  setMeters(meters: number): void {
    this.meters = meters;
    this.refresh();
  }

  destroy(): void {
    this.events.abort();
    this.release();
    this.canvas.style.cursor = '';
    this.controller.cleanupVisuals();
  }

  private point(event: PointerEvent): AlignmentPoint | null {
    const rect = this.controller.getMapBounds();
    const p = this.controller.screenToWorld(event.clientX, event.clientY);
    if (!rect || p.x < rect.x || p.y < rect.y || p.x > rect.x + rect.width || p.y > rect.y + rect.height) return null;
    return p;
  }

  private down = (event: PointerEvent): void => {
    if (event.target !== this.canvas || !event.isPrimary || event.button !== 0 || event.ctrlKey) return;
    const point = this.point(event);
    if (!point) return;
    // El mismo arrastre normalmente desplazaría la cámara de Pixi.
    event.stopPropagation();
    const first = !this.start || !!this.end;
    this.press = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, first };
    this.canvas.setPointerCapture(event.pointerId);
    if (first) {
      this.controller.cleanupVisuals();
      this.start = point;
      this.end = null;
      this.controller.showMeasurementCrosshair(0, point);
      this.refresh();
    }
  };

  private move = (event: PointerEvent): void => {
    if (event.target !== this.canvas || !event.isPrimary || this.end) return;
    this.controller.updateCursorPreview(event.clientX, event.clientY);
    if (this.start) {
      this.controller.showMeasurementLine(0, this.start, this.controller.screenToWorld(event.clientX, event.clientY));
    }
  };

  private up = (event: PointerEvent): void => {
    if (event.pointerId !== this.press?.pointerId || !this.start) return;
    event.stopPropagation();
    const pressed = this.press;
    this.release();
    const point = this.point(event);
    if (!point) return;
    // Un primer clic con un leve movimiento todavía espera el segundo extremo.
    if (pressed.first && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) < 4) return;
    this.end = point;
    this.controller.hideCursorPreview();
    this.controller.showMeasurementLine(0, this.start, point);
    this.controller.showMeasurementCrosshair(1, point);
    this.refresh();
  };

  private cancel = (event: PointerEvent): void => {
    if (event.pointerId !== this.press?.pointerId) return;
    this.release();
    this.controller.cleanupVisuals();
    this.start = this.end = null;
    this.refresh();
  };

  private release(): void {
    if (this.press && this.canvas.hasPointerCapture(this.press.pointerId)) {
      this.canvas.releasePointerCapture(this.press.pointerId);
    }
    this.press = null;
  }

  private refresh(): void {
    const grid = this.sceneGrid();
    if (!Number.isFinite(this.meters) || this.meters <= 0) {
      this.preview(null, 'Ingresá la distancia real de la línea en metros.');
      return;
    }
    const length = number.format(this.meters) + ' m';
    if (!this.start || !this.end) {
      this.preview(null, this.start ? 'Marcá el otro extremo de la línea de ' + length + '.'
        : 'Trazá una línea de ' + length + ' sobre la imagen. Arrastrá o hacé clic en los dos extremos.');
      return;
    }
    const cellSize = referenceSize({ a: this.start, b: this.end }, this.meters, grid.metersPerCell);
    if (cellSize === null) {
      this.preview(null, 'La casilla debe medir entre 10 y 500 px. Revisá la distancia o trazá otra línea.');
      return;
    }
    const { type: gridType, offsetX, offsetY } = grid;
    this.preview({ gridType, cellSize, offsetX, offsetY },
      `${number.format(cellSize)} px por casilla de ${number.format(grid.metersPerCell)} m. Aplicá la grilla o trazá otra línea.`);
  }
}
