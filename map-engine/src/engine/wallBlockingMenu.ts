import { t } from '../atlas/i18n';
import { levelObjects } from '../atlas/levels/levelObjects';
import { concerns } from '../atlas/lighting/segments';
import type { WallRenderer } from '../atlas/pixi/vision/WallRenderer';
import type { ContextMenuItem, ContextMenuSubmenu } from '../atlas/react/root/ContextMenuContext';
import type { ViewAtlasStore } from '../atlas/storeFactory';
import { runHistoryTransaction } from '../atlas/stores/history';
import type { WallChannel, WallSegment } from '../atlas/types/wallTypes';

type Channel = WallChannel | 'movement';

function blocks(wall: WallSegment, channel: Channel): boolean {
  return channel === 'movement' ? !wall.passable : concerns(wall, channel);
}

// Atlas usa 'movement' cuando ningún canal óptico está bloqueado.
// Al cambiar uno se conserva el otro, incluso en una selección mixta.
function change(wall: WallSegment, channel: Channel, on: boolean): Pick<WallSegment, 'blocks' | 'passable'> {
  if (channel === 'movement') return { passable: on ? undefined : true };
  const other = channel === 'light' ? 'sight' : 'light';
  if (concerns(wall, other)) return { blocks: on ? undefined : other };
  return { blocks: on ? channel : 'movement' };
}

export function wallBlockingMenu(store: ViewAtlasStore, ids: string[], renderer: Pick<WallRenderer, 'forceRedraw'>): ContextMenuSubmenu {
  const selected = () => {
    const walls = levelObjects(store.getState()).walls;
    return ids.flatMap((id) => walls[id] ?? []);
  };
  function checkbox(label: string, channel: Channel, icon: string): ContextMenuItem {
    // El paso por una puerta se controla al abrirla y cerrarla.
    const targets = () => selected().filter((wall) => channel !== 'movement' || wall.type === 'solid');
    const walls = targets();
    const count = walls.filter((wall) => blocks(wall, channel)).length;
    const all = count === walls.length;
    const enable = !all;
    return {
      type: 'item', label, icon, keepOpen: true, disabled: !walls.length,
      checked: all, indeterminate: count > 0 && !all,
      onClick() {
        runHistoryTransaction(store, () => {
          for (const wall of targets()) {
            if (blocks(wall, channel) === enable) continue;
            store.getState().patchObject('walls', wall.id, change(wall, channel, enable));
          }
        });
        renderer.forceRedraw();
      },
    };
  }
  return {
    type: 'submenu', label: t('wall.blocks'), icon: 'eye-off',
    children: () => [
      checkbox(t('wall.blocksMovement'), 'movement', 'footprints'),
      checkbox(t('wall.blocksSight'), 'sight', 'eye'),
      checkbox(t('wall.blocksLight'), 'light', 'sun'),
    ],
    subscribe(draw) {
      // Al cambiar una cadena completa solo hace falta dibujar la selección final.
      let queued = false;
      const stop = store.subscribe((state) => levelObjects(state).walls, () => {
        if (queued) return;
        queued = true;
        queueMicrotask(() => {
          if (queued) draw();
          queued = false;
        });
      });
      return () => { queued = false; stop(); };
    },
  };
}
