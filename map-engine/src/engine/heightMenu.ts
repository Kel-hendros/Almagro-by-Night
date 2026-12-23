import { levelObjects } from '../atlas/levels/levelObjects';
import type { WallRenderer } from '../atlas/pixi/vision/WallRenderer';
import type { ContextMenuItem, ContextMenuSubmenu } from '../atlas/react/root/ContextMenuContext';
import type { ViewAtlasStore } from '../atlas/storeFactory';
import { runHistoryTransaction } from '../atlas/stores/history';
import type { WallSegment } from '../atlas/types/wallTypes';

type Dimensions = Pick<WallSegment, 'wallHeight' | 'elevation'>;

export function heightMenu(store: ViewAtlasStore, ids: string[], renderer: Pick<WallRenderer, 'forceRedraw'>): ContextMenuSubmenu {
  const selected = () => {
    const walls = levelObjects(store.getState()).walls;
    return ids.flatMap(id => walls[id] ?? []);
  };
  function edit(patch: (wall: WallSegment) => Dimensions) {
    runHistoryTransaction(store, () => {
      for (const wall of selected()) store.getState().patchObject('walls', wall.id, patch(wall));
    });
    renderer.forceRedraw();
  }
  function preset(label: string, wallHeight?: number, elevation?: number): ContextMenuItem {
    return {
      type: 'item', label, keepOpen: true,
      checked: selected().every(w => w.wallHeight === wallHeight && w.elevation === elevation),
      onClick: () => edit(() => ({ wallHeight, elevation })),
    };
  }
  function control(label: string, key: keyof Dimensions): ContextMenuItem {
    const walls = selected();
    const base = key === 'elevation';
    const read = (wall: WallSegment) => wall[key] ?? (base ? 0 : Infinity);
    const values = walls.map(read);
    const value = new Set(values).size !== 1 ? 'Varios' : values[0] === Infinity ? '∞' : values[0]!.toLocaleString('es-AR') + ' m';
    const step = (delta: number) => edit(wall => {
      const current = read(wall);
      const next = Number.isFinite(current) ? Math.round(current * 10 + delta) / 10 : 2.5;
      return base ? { elevation: next || undefined } : { wallHeight: Math.max(.1, next) };
    });
    return {
      type: 'item', label, keepOpen: true, onClick() {},
      stepper: { label, value, canDecrement: base || values.some(n => n > .1),
        onDecrement: () => step(-1), onIncrement: () => step(1) },
    };
  }
  return {
    type: 'submenu', label: 'Altura', icon: 'ruler',
    children: () => [
      control('Base', 'elevation'), control('Altura', 'wallHeight'),
      preset('Sin límite'), preset('Mostrador · 0,9 m', .9), preset('Murete · 1,2 m', 1.2),
      preset('Pared · 2,5 m', 2.5), preset('Viga · 2,1 a 2,5 m', .4, 2.1),
    ],
    subscribe(draw) {
      let pending = false;
      const stop = store.subscribe(state => levelObjects(state).walls, () => {
        if (pending) return;
        pending = true;
        queueMicrotask(() => { if (pending) draw(); pending = false; });
      });
      return () => { pending = false; stop(); };
    },
  };
}
