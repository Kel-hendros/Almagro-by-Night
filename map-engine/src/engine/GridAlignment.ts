import type { Application, Container } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import type { GridSystem, GridType } from '../atlas/grid/GridSystem';
import { isHexGridType } from '../atlas/grid/hexGeometry';
import { NO_STRETCH, sameStretch } from '../atlas/grid/mapStretch';
import { GridAlignmentController, type ScanState } from '../atlas/pixi/GridAlignmentController';
import { GridScanLayer } from '../atlas/pixi/gridAlignment/GridScanLayer';
import {
  alignmentCandidates,
  isPointOnMap,
  type AlignmentPoint,
  type AlignmentResult,
  type MeasurementPair,
} from '../atlas/pixi/gridAlignmentMath';
import { pictureOf, type MapPicture } from '../atlas/pixi/spectralEngine/detectGrid';
import { NO_GRID, type DetectionEvent, type DetectionOutcome } from '../atlas/pixi/spectralEngine/detectionJob';
import DetectionWorker from '../atlas/pixi/spectralEngine/detectionWorker?worker&inline';
import { SpectralEngineClient, type DetectOptions, type MapPixels } from '../atlas/pixi/spectralEngine/SpectralEngineClient';
import { detectGridInWindows } from '../atlas/pixi/spectralEngine/windowedDetection';
import { prefersReducedMotion } from '../atlas/utils/motion';
import type { MapImage } from './MapImage';
import { GridReference } from './GridReference';
import { DEFAULT_GRID_ALPHA, type SceneGrid } from './sceneStore';

// Este archivo es el panel de alineación de Atlas (GridAlignmentOverlay, IntersectionsTab y sus
// hooks de React) vuelto a escribir sin React: los mismos pasos, en el mismo orden, sobre el mismo
// controlador. Lo que se ve en el mapa y la búsqueda de la grilla son código de Atlas tal cual.

/** Celdas que se miden a mano, una por cuarto del mapa. */
const TOTAL_PAIRS = 4;
const TOTAL_STEPS = TOTAL_PAIRS * 2;
/** Un clic que se mueve más que esto es un arrastre: desplaza el mapa. */
const CLICK_DRAG_THRESHOLD = 5;
/** Las palabras que nombran un paso de la búsqueda duran al menos esto: lo que lleva leerlas. */
const STATUS_HOLD_MS = 900;

let engine: SpectralEngineClient | null = null;

/** Busca la grilla en los píxeles de un mapa, fuera del hilo principal. Un solo motor para toda la página. */
function detectInGray(pixels: MapPixels, options?: DetectOptions): Promise<DetectionOutcome> {
  const cores = navigator.hardwareConcurrency || 1;
  engine ??= new SpectralEngineClient(() => new DetectionWorker({ name: 'Detección de grilla' }), cores <= 4 ? 1 : Math.min(3, cores - 1));
  return engine.detect(pixels, options);
}

function describeGridType(gridType: GridType): string {
  if (gridType === 'hex-vertical') return 'hexágonos de punta';
  if (gridType === 'hex-horizontal') return 'hexágonos acostados';
  return 'cuadrados';
}

function midpoint({ a, b }: MeasurementPair): AlignmentPoint {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/**
 * Atlas puede pedir que la imagen se dibuje estirada o girada para que la grilla le calce. Acá la
 * imagen se dibuja siempre como es, así que una grilla que lo pide cuenta como no encontrada.
 */
function withoutStretch(outcome: DetectionOutcome): DetectionOutcome {
  const stretch = outcome.result?.mapStretch;
  return stretch && !sameStretch(stretch, NO_STRETCH) ? NO_GRID : outcome;
}

export type AlignmentWay = 'find' | 'measure' | 'reference';

export interface GridAlignmentState {
  /** Cómo se está alineando; null hasta que se elige. */
  way: AlignmentWay | null;
  /** El motor trabaja sobre el mapa: no se elige nada mientras tanto. */
  busy: boolean;
  /** Hay una grilla a la vista para aplicar. */
  canApply: boolean;
  invalid: boolean;
  /** Qué hacer ahora, o qué está pasando. */
  hint: string;
}

export interface GridAlignmentDeps {
  app: Application;
  viewport: Viewport;
  grid: GridSystem;
  map: MapImage;
  /** La grilla guardada de la escena: a la que se vuelve al cancelar. */
  sceneGrid(): SceneGrid;
  /** Muestra `overlay` sobre el mapa; devuelve lo que lo saca. */
  addOverlay(overlay: Container): () => void;
  /** Si el mapa está pelado y sin iluminación: solo entonces la búsqueda puede ondular su imagen. */
  bareMap(): boolean;
  onChange(state: GridAlignmentState): void;
}

/** Una alineación de la grilla sobre la imagen del mapa, de que se abre el panel a que se aplica o se cancela. */
export class GridAlignment {
  private readonly controller: GridAlignmentController;
  private readonly canvas: HTMLCanvasElement;
  private way: AlignmentWay | null = null;
  private scan: ScanState = 'none';
  private detecting = false;
  private status = '';
  private notice = '';
  private invalid = false;
  private found: AlignmentResult | null = null;
  private asked: AbortController | null = null;
  /** Los píxeles del mapa, leídos una vez: el motor guarda lo que leyó de ellos. */
  private picture: MapPicture | null = null;
  // Medición a mano
  private step = 0;
  private measurements: MeasurementPair[] = [];
  private pointA: AlignmentPoint | null = null;
  private fitted: AlignmentResult | null = null;
  private fitPending = false;
  private stopMeasuring: (() => void) | null = null;
  private reference: GridReference | null = null;
  private ended = false;

  constructor(private readonly deps: GridAlignmentDeps) {
    this.canvas = deps.app.canvas;
    this.restoreGrid();
    const scanned = {
      get worldRect() { return deps.map.worldRect; },
      get imageSize() { return deps.map.imageSize; },
      mapStretch: NO_STRETCH,
      albedoTexture: () => deps.map.texture,
    };
    const scanLayer = prefersReducedMotion(this.canvas) ? null : GridScanLayer.create({
      app: deps.app,
      viewport: deps.viewport,
      map: scanned,
      addOverlay: deps.addOverlay,
      bendsMap: deps.bareMap,
    });
    const aligned = {
      get worldRect() { return deps.map.worldRect; },
      mapStretch: NO_STRETCH,
      setStretch: () => {},
    };
    this.controller = new GridAlignmentController(deps.viewport, deps.grid, this.canvas, aligned, scanLayer);
    this.controller.onScan = (scan) => {
      this.scan = scan;
      this.emit();
    };
    this.emit();
  }

  /** La grilla a la vista, lista para aplicar; null mientras no hay. */
  get result(): AlignmentResult | null {
    if (this.found) return this.found;
    return this.way === 'measure' && this.step >= TOTAL_STEPS ? this.fitted : null;
  }

  private get busy(): boolean {
    return this.detecting || this.scan === 'working';
  }

  /** Busca sola la grilla dibujada en la imagen. */
  find(): void {
    if (this.busy || this.ended || !this.deps.map.imageSize) return;
    this.leaveMeasuring();
    this.controller.cleanupVisuals();
    this.clear();
    this.way = 'find';
    this.detecting = true;
    this.status = 'Analizando el mapa…';
    const asked = new AbortController();
    this.asked = asked;
    // La búsqueda se mira sobre el mapa entero, sin la grilla que quizás reemplace.
    this.controller.zoomToFullMap();
    this.controller.hidePreview();
    const showOnMap = this.controller.beginScan();
    let saidAt = 0;
    const onEvent = (event: DetectionEvent): void => {
      if (asked.signal.aborted) return;
      showOnMap(event);
      if (event.type !== 'fit' || !event.fit.gridType || performance.now() - saidAt < STATUS_HOLD_MS) return;
      saidAt = performance.now();
      this.status = `Probando ${describeGridType(event.fit.gridType)}…`;
      this.emit();
    };
    this.emit();
    void detectGridInWindows(this.deps.map, { onEvent, signal: asked.signal }, detectInGray)
      .catch((error: unknown): DetectionOutcome => {
        if (!asked.signal.aborted) console.error('[map-engine] La búsqueda de la grilla falló', error);
        return NO_GRID;
      })
      .then((outcome) => {
        if (asked.signal.aborted) return;
        const usable = withoutStretch(outcome);
        this.detecting = false;
        this.status = '';
        if (!usable.result?.gridType) {
          this.controller.endScan(NO_GRID);
          this.restoreGrid();
          // De un mapa sin grilla que encontrar se sigue mostrándole una celda.
          this.beginMeasuring();
          this.notice = 'No encontré una grilla en la imagen. ';
          this.emit();
          return;
        }
        this.controller.endScan(usable);
        this.found = usable.result;
        this.controller.showPreview(usable.result);
        this.controller.zoomToFullMap();
        this.emit();
      });
  }

  /** Mide la grilla a mano: dos esquinas vecinas de una celda, en cada cuarto del mapa. Elegirlo de nuevo empieza otra vez. */
  measure(): void {
    if (this.busy || this.ended) return;
    this.leaveMeasuring();
    this.controller.cleanupVisuals();
    this.restoreGrid();
    this.clear();
    this.beginMeasuring();
    this.emit();
  }

  /** Da escala a una imagen sin grilla, sin buscar intersecciones ni desplazar el mapa. */
  traceReference(meters: number): void {
    if (this.busy || this.ended) return;
    this.leaveMeasuring();
    this.controller.cleanupVisuals();
    this.restoreGrid();
    this.clear();
    this.way = 'reference';
    this.reference = new GridReference(this.canvas, this.controller, this.deps.sceneGrid, (result, hint, invalid = false) => {
      this.invalid = invalid;
      this.found = result;
      this.status = hint;
      if (result) this.controller.showPreview(result);
      else this.controller.hidePreview();
      this.emit();
    });
    this.reference.setMeters(meters);
  }

  setReferenceMeters(meters: number): void {
    this.reference?.setMeters(meters);
  }

  private beginMeasuring(): void {
    this.way = 'measure';
    this.canvas.style.cursor = 'crosshair';

    let leftDown = false;
    let startX = 0;
    let startY = 0;
    const onCanvas = (event: PointerEvent): boolean => event.target === this.canvas;
    const onDown = (event: PointerEvent): void => {
      if (event.button !== 0 || event.ctrlKey || !onCanvas(event)) return;
      leftDown = true;
      startX = event.clientX;
      startY = event.clientY;
    };
    const onUp = (event: PointerEvent): void => {
      if (!leftDown) return;
      leftDown = false;
      if (!onCanvas(event)) return;
      if (Math.abs(event.clientX - startX) > CLICK_DRAG_THRESHOLD || Math.abs(event.clientY - startY) > CLICK_DRAG_THRESHOLD) return;
      this.clickAt(event);
    };
    const onMove = (event: PointerEvent): void => {
      if (this.step >= TOTAL_STEPS || !onCanvas(event)) return;
      const lockY = !isHexGridType(this.gridType) && this.step % 2 === 1 && this.pointA ? this.pointA.y : undefined;
      this.controller.updateCursorPreview(event.clientX, event.clientY, lockY);
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointermove', onMove, true);
    this.stopMeasuring = () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointermove', onMove, true);
      this.controller.hideCursorPreview();
      this.canvas.style.cursor = '';
    };
    this.showStep();
  }

  /** Termina la alineación y deja la grilla como está guardada en la escena. */
  destroy(): void {
    if (this.ended) return;
    this.ended = true;
    this.asked?.abort();
    this.leaveMeasuring();
    this.controller.destroy();
    this.restoreGrid();
  }

  private get gridType(): GridType {
    return this.deps.sceneGrid().type;
  }

  private restoreGrid(): void {
    // La vista previa tiene que verse incluso si el narrador ocultó la grilla para jugar.
    const grid = this.deps.sceneGrid();
    const alpha = this.ended ? grid.alpha : Math.max(DEFAULT_GRID_ALPHA, grid.alpha);
    this.deps.grid.updateOptions({ ...grid, alpha, enabled: true, isAligning: false });
  }

  /** Olvida lo medido y lo encontrado. */
  private clear(): void {
    this.asked?.abort();
    this.asked = null;
    this.controller.cancelScan();
    this.detecting = false;
    this.status = '';
    this.invalid = false;
    this.notice = '';
    this.found = null;
    this.step = 0;
    this.measurements = [];
    this.pointA = null;
    this.fitted = null;
    this.fitPending = false;
  }

  private leaveMeasuring(): void {
    this.reference?.destroy();
    this.reference = null;
    this.stopMeasuring?.();
    this.stopMeasuring = null;
  }

  /** Lo que el paso muestra en el mapa: el cuarto donde medir, o el mapa entero con la grilla. */
  private showStep(): void {
    if (this.step >= TOTAL_STEPS) {
      this.controller.clearQuadrantDimming();
      this.controller.hideCursorPreview();
      this.controller.zoomToFullMap();
      this.canvas.style.cursor = '';
      return;
    }
    const quadrant = Math.min(Math.floor(this.step / 2), 3) as 0 | 1 | 2 | 3;
    this.controller.showQuadrantDimming(quadrant, Math.floor(this.step / 2));
    if (this.step % 2 === 0) this.controller.zoomToQuadrant(quadrant);
  }

  private clickAt(event: PointerEvent): void {
    if (this.step >= TOTAL_STEPS) return;
    this.notice = '';
    const world = this.controller.screenToWorld(event.clientX, event.clientY);
    if (this.step % 2 === 0) {
      const bounds = this.controller.getMapBounds();
      if (bounds && !isPointOnMap(world, bounds)) return;
      this.controller.showMeasurementCrosshair(this.step, world);
      this.pointA = world;
      this.step += 1;
      this.showStep();
      this.emit();
      return;
    }
    const pointA = this.pointA;
    if (pointA && !isHexGridType(this.gridType)) world.y = pointA.y;
    this.controller.showMeasurementCrosshair(this.step, world);
    if (pointA) {
      this.controller.showMeasurementLine(Math.floor(this.step / 2), pointA, world);
      this.measurements = [...this.measurements, { a: pointA, b: world }];
    }
    this.pointA = null;
    this.step += 1;
    this.showStep();
    this.fit();
    this.emit();
  }

  /**
   * Una medición alcanza para decir qué grilla es; dónde está exactamente lo dicen las líneas del
   * mapa. Se les pregunta tras la primera y, si entonces no contestaron, con las cuatro.
   */
  private fit(): void {
    this.asked?.abort();
    this.controller.cancelScan();
    const asks = this.measurements.length === 1 || this.step >= TOTAL_STEPS;
    const candidates = asks ? alignmentCandidates(this.measurements, this.gridType) : [];
    const measured = candidates[0] ?? null;
    this.fitted = measured;
    this.fitPending = measured !== null;
    if (!measured) return;
    const asked = new AbortController();
    this.asked = asked;
    const first = this.measurements[0];
    const onEvent = this.controller.beginScan(first ? midpoint(first) : undefined);
    this.showFitted();
    void this.fitToLines(candidates, { signal: asked.signal, onEvent }).then((outcome) => {
      if (asked.signal.aborted) return;
      const usable = withoutStretch(outcome);
      this.controller.endScan(usable);
      this.fitted = usable.result ?? measured;
      this.fitPending = false;
      if (this.fitted.confidence !== undefined && this.step < TOTAL_STEPS) {
        // La grilla sale de las líneas: los clics que la nombraron ya cumplieron.
        this.controller.cleanupVisuals();
        this.step = TOTAL_STEPS;
        this.showStep();
      }
      this.showFitted();
      this.emit();
    });
  }

  private showFitted(): void {
    if (this.step >= TOTAL_STEPS && this.fitted) this.controller.showPreview(this.fitted);
  }

  private async fitToLines(candidates: AlignmentResult[], watch: Pick<DetectOptions, 'onEvent' | 'signal'>): Promise<DetectionOutcome> {
    this.picture ??= pictureOf(this.deps.map);
    if (!this.picture) return NO_GRID;
    try {
      return await detectInGray(this.picture, { candidates, ...watch });
    } catch (error) {
      if (watch.signal?.aborted) return NO_GRID;
      this.picture = null;
      console.error('[map-engine] No se pudo ajustar la grilla a la imagen', error);
      return NO_GRID;
    }
  }

  private hint(): string {
    if (this.detecting || this.way === 'reference') return this.status;
    if (this.result) return 'Revisá cómo encaja la grilla en la imagen antes de aplicarla.';
    if (this.way !== 'measure') return 'Elegí un método. Para mapas sin grilla, usá Referencia.';
    const hex = isHexGridType(this.gridType);
    if (this.step % 2 === 1) return hex ? 'Marcá la esquina opuesta del mismo hexágono.' : 'Marcá la siguiente esquina sobre la misma línea.';
    if (this.measurements.length > 0 && !this.fitPending) {
      return `${this.notice}Medí otra celda en la parte iluminada (${this.measurements.length} de ${TOTAL_PAIRS}).`;
    }
    return `${this.notice}${hex ? 'Hacé clic en una esquina de un hexágono.' : 'Hacé clic en una esquina de una celda.'}`;
  }

  private emit(): void {
    if (this.ended) return;
    this.deps.onChange({ way: this.way, busy: this.busy, invalid: this.invalid, canApply: this.result !== null && !this.busy, hint: this.hint() });
  }
}
