import { t } from '../atlas/i18n';
import type { MapMenuEntry } from './atlasStore';
import { isDecor, type DecorToken } from './decor';
import type { SceneStore, TokenChanges } from './sceneStore';

export function decorMenu(
  store: SceneStore, id: string, change: (changes: TokenChanges) => void,
  duplicate: (token: DecorToken) => void, remove: () => void,
): MapMenuEntry[] {
  const current = () => {
    const token = store.getState().tokens[id];
    return isDecor(token) ? token : null;
  };
  const token = current();
  if (!token) return [];
  const subscribe = (draw: () => void) => store.subscribe((state, prev) => {
    if (state.tokens[id] !== prev.tokens[id]) draw();
  });
  function toggle(key: 'movement' | 'sight' | 'light' | 'locked') {
    const r = current()?.resource;
    if (r) change({ resource: { ...r, [key]: !r[key] } });
  }
  function width(step: number) {
    const r = current()?.resource;
    if (r && !r.locked) change({ resource: { ...r, width: Math.max(0.25, r.width + step * 0.25) } });
  }
  // La orientación importada se conserva hasta que se gira la pieza en el menú.
  function shownAngle(rotation = 0) {
    return ((Math.round(rotation) % 360) + 360) % 360;
  }
  function turn(step: number) {
    const now = current();
    if (!now || now.resource.locked) return;
    const position = shownAngle(now.rotation) / 15;
    const next = step > 0 ? Math.floor(position) + 1 : Math.ceil(position) - 1;
    change({ rotation: (next * 15 + 360) % 360 });
  }
  function stepper(label: string, value: string, step: (by: number) => void, canDecrement = true): MapMenuEntry {
    return {
      type: 'item', label, keepOpen: true, onClick: () => {},
      stepper: { label, value, canDecrement, onDecrement: () => step(-1), onIncrement: () => step(1) },
    };
  }
  function check(label: string, key: 'movement' | 'sight' | 'light', icon: string): MapMenuEntry {
    return { type: 'item', label, icon, keepOpen: true, checked: !!current()?.resource[key], onClick: () => toggle(key) };
  }
  const locked = !!token.resource.locked;
  const transform: MapMenuEntry = {
    type: 'submenu', label: 'Tamaño y giro', icon: 'scaling', subscribe,
    children: () => {
      const now = current();
      if (!now) return [];
      const cells = now.resource.width;
      return [
        stepper('Ancho en casillas', cells.toLocaleString('es-AR', { maximumFractionDigits: cells < 0.01 ? 4 : 2 }), width, cells > 0.25),
        stepper('Giro', shownAngle(now.rotation) + '°', turn),
      ];
    },
  };
  return [
    ...(locked ? [] : [transform]),
    {
      type: 'submenu', label: t('wall.blocks'), icon: 'eye-off', subscribe,
      children: () => [
        check(t('wall.blocksMovement'), 'movement', 'footprints'),
        check(t('wall.blocksSight'), 'sight', 'eye'),
        check(t('wall.blocksLight'), 'light', 'sun'),
      ],
    },
    { type: 'item', label: token.hidden ? t('token.show') : t('token.hide'), icon: token.hidden ? 'eye' : 'eye-off',
      onClick: () => change({ hidden: !current()?.hidden || undefined }) },
    { type: 'item', label: locked ? 'Desbloquear posición' : 'Bloquear posición', icon: locked ? 'lock-open' : 'lock',
      onClick: () => toggle('locked') },
    { type: 'item', label: t('common.duplicate'), icon: 'files', onClick: () => {
      const now = current();
      if (now) duplicate(now);
    } },
    { type: 'item', label: t('common.delete'), icon: 'trash', destructive: true, onClick: remove },
  ];
}
