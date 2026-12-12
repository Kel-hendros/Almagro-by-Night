import type { Application } from 'pixi.js';
import type { Viewport } from 'pixi-viewport';
import { PointerTap } from '../atlas/online/marks/PointerTap';
import { RemoteLasers, type RemoteLaser } from '../atlas/online/marks/RemoteLasers';
import type { LaserState } from '../atlas/online/protocol/index';
import { LaserPointerRenderer } from '../atlas/pixi/LaserPointerRenderer';
import { DEFAULT_LASER_POINTER_SETTINGS, LASER_FADE_TIME, resolveLaserPointerSettings, type LaserPointerSettings } from '../atlas/tools/laserPointerSettings';
import type { AtlasStore } from './atlasStore';

export type { LaserPointerSettings, LaserState, RemoteLaser };

export interface LaserDeps {
  app: Application;
  viewport: Viewport;
  atlas: AtlasStore;
  /** Contar a los demás cómo está el láser de quien mira. */
  send(state: LaserState): void;
  requestRender(): void;
}

/** Donde Atlas dibuja el láser: encima de la niebla y de todo lo demás (`PixiRendererOrchestrator`, `LASER_Z`). */
const LASER_Z = 2000;
/** Cada cuánto se cuenta el láser a los demás, en milisegundos (`MARKS_INTERVAL_MS` de Atlas). */
const SEND_INTERVAL_MS = 100;
/** Cuántos números del trazo lleva un aviso como mucho (`MAX_MARK_LASER_NUMBERS` de Atlas). */
const MAX_TRAIL_NUMBERS = 64;
/** Un puntero quieto se vuelve a contar cada tanto, así quien mira sabe que sigue ahí. */
const KEEP_ALIVE_MS = 3000;
/** Un láser del que no llega nada en este tiempo se da por terminado (su dueño cerró la página). */
const SILENCE_MS = 10000;

/** Cuántos números de trazo se le aceptan a un aviso ajeno. */
const MAX_READ_NUMBERS = 4 * MAX_TRAIL_NUMBERS;

/** El láser que cuenta un aviso llegado por el canal, si está bien dicho: lo manda otra pantalla, no se le cree sin mirar. */
export function readRemoteLaser(raw: unknown): RemoteLaser | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { who, color, size, at, pts, on, span } = raw as Record<string, unknown>;
  const numbers = (list: unknown): list is number[] => Array.isArray(list) && list.every((value) => typeof value === 'number' && Number.isFinite(value));
  if (typeof who !== 'string' || !who || who.length > 64) return null;
  if (at !== null && !(numbers(at) && at.length === 2)) return null;
  if (!numbers(pts) || pts.length > MAX_READ_NUMBERS) return null;
  const look = resolveLaserPointerSettings({ ...(typeof color === 'string' && { color }), ...(typeof size === 'number' && { size }) });
  const told = typeof span === 'number' && Number.isFinite(span) && span >= 0 ? { span } : {};
  return { who, ...look, at: at === null ? null : [at[0] ?? 0, at[1] ?? 0], pts, on: on === true, ...told };
}

/**
 * El puntero láser, con las piezas de Atlas sin tocar: el propio (`LaserPointerRenderer`: el botón
 * izquierdo dibuja con la herramienta Láser, el del medio con cualquiera), lo que de él se cuenta
 * a los demás (`PointerTap`) y el de los demás (`RemoteLasers`).
 *
 * En Atlas lo reparte el narrador por su partida en línea (`MarkShare`), que no se trae; acá cada
 * uno cuenta el suyo por el canal de la escena, con los mismos datos y al mismo ritmo.
 */
export class Laser {
  private readonly own: LaserPointerRenderer;
  private readonly tap: PointerTap;
  private readonly remote: RemoteLasers;
  private settings: LaserPointerSettings = DEFAULT_LASER_POINTER_SETTINGS;
  /** El láser de cada uno como llegó en su último aviso. */
  private readonly shown = new Map<string, RemoteLaser>();
  private readonly silence = new Map<string, number>();
  private sendTimer: number | undefined;
  private lastSent = 0;
  /** Se está contando un láser: cuando deja de mostrarse hay que avisar que se fue. */
  private telling = false;
  /** Hasta cuándo hay algo propio que dibujar: el trazo se apaga solo. */
  private ownUntil = 0;
  private ticking = false;

  constructor(private readonly deps: LaserDeps) {
    const { app, viewport, atlas } = deps;
    type Tool = ReturnType<typeof atlas.store.getState>['activeTool'];
    const tool = {
      get: (): Tool => atlas.store.getState().activeTool,
      subscribe: (listener: (next: Tool, previous: Tool) => void) =>
        atlas.store.subscribe((state, previous) => {
          if (state.activeTool !== previous.activeTool) listener(state.activeTool, previous.activeTool);
        }),
    };
    this.own = new LaserPointerRenderer(viewport, app, tool, app.canvas, () => this.settings);
    const layer = this.own.getContainer();
    layer.zIndex = LASER_Z;
    this.remote = new RemoteLasers(app.renderer, () => viewport.scale.x, SEND_INTERVAL_MS);
    viewport.addChild(layer, this.remote.container);
    this.tap = new PointerTap(viewport, app.canvas, () => atlas.store.getState().activeTool === 'laser-pointer');
    this.tap.subscribe(() => {
      this.ownUntil = performance.now() + LASER_FADE_TIME + SEND_INTERVAL_MS;
      this.run();
      this.schedule(SEND_INTERVAL_MS);
    });
  }

  get look(): LaserPointerSettings {
    return this.settings;
  }

  /** El color y el tamaño del láser de quien mira; lo que no sirva queda como estaba de fábrica. */
  setLook(changes: Partial<LaserPointerSettings>): void {
    this.settings = resolveLaserPointerSettings({ ...this.settings, ...changes });
    this.deps.requestRender();
  }

  /** Llegó el láser de otro. */
  showRemote(laser: RemoteLaser): void {
    this.shown.set(laser.who, laser);
    window.clearTimeout(this.silence.get(laser.who));
    this.update(laser.who);
    if (laser.at === null) {
      this.shown.delete(laser.who);
      this.silence.delete(laser.who);
    } else {
      this.silence.set(laser.who, window.setTimeout(() => {
        this.shown.delete(laser.who);
        this.silence.delete(laser.who);
        this.update(null);
      }, SILENCE_MS));
    }
    this.run();
  }

  destroy(): void {
    window.clearTimeout(this.sendTimer);
    for (const timer of this.silence.values()) window.clearTimeout(timer);
    if (this.ticking) this.deps.app.ticker.remove(this.tick);
    if (this.telling) this.deps.send({ ...this.settings, at: null, pts: [], on: false });
    this.tap.destroy();
    this.own.destroy();
    this.remote.destroy();
  }

  /** Le pasa a Atlas todos los láseres: el que acaba de llegar con su trazo nuevo, los demás sin nada nuevo. */
  private update(fresh: string | null): void {
    const lasers = [...this.shown.values()].map((laser): RemoteLaser => {
      if (laser.who === fresh) return laser;
      const { span: _span, ...rest } = laser;
      return { ...rest, pts: [] };
    });
    this.remote.update(lasers, performance.now());
  }

  private schedule(interval: number): void {
    if (this.sendTimer !== undefined) {
      // Un aviso de "sigue ahí" que estaba esperando se adelanta si hay algo nuevo.
      if (interval >= KEEP_ALIVE_MS) return;
      window.clearTimeout(this.sendTimer);
    }
    this.sendTimer = window.setTimeout(this.flush, Math.max(0, interval - (performance.now() - this.lastSent)));
  }

  private readonly flush = (): void => {
    this.sendTimer = undefined;
    this.lastSent = performance.now();
    const { at, on } = this.tap.state();
    const { pts, span } = this.tap.takeTrail(MAX_TRAIL_NUMBERS);
    if (at === null && !on && pts.length === 0) {
      if (this.telling) this.deps.send({ ...this.settings, at: null, pts: [], on: false });
      this.telling = false;
      return;
    }
    this.telling = true;
    this.deps.send({ ...this.settings, at, pts, on, ...(span !== undefined && { span }) });
    this.schedule(KEEP_ALIVE_MS);
  };

  /** El mapa se dibuja solo cuando algo cambia: mientras haya un láser a la vista, en cada cuadro. */
  private run(): void {
    if (this.ticking) return;
    this.ticking = true;
    this.deps.app.ticker.add(this.tick);
  }

  private readonly tick = (): void => {
    const now = performance.now();
    this.remote.tick(now);
    this.deps.requestRender();
    if (this.remote.busy || now < this.ownUntil) return;
    this.ticking = false;
    this.deps.app.ticker.remove(this.tick);
  };
}
