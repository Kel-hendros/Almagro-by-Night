import type { TokenPosition } from './sceneStore';

/** Una actualización por intervalo, con el último punto de cada token del arrastre. */
const DRAG_SEND_INTERVAL_MS = 33;

type DragMessage = TokenPosition & { others?: TokenPosition[] };

export function tokenDragSender(send: (message: DragMessage) => void) {
  const pending = new Map<string, TokenPosition>();
  let timer: number | undefined;
  let sent = 0;

  function flush(): void {
    timer = undefined;
    const [first, ...others] = pending.values();
    pending.clear();
    if (!first) return;
    sent = performance.now();
    // El arrastre individual conserva el formato original.
    send(others.length ? { ...first, others } : first);
  }

  return {
    queue(id: string, x: number, y: number) {
      pending.set(id, { id, x, y });
      if (timer !== undefined) return;
      const wait = Math.max(0, DRAG_SEND_INTERVAL_MS - (performance.now() - sent));
      timer = window.setTimeout(flush, wait);
    },
    clear() {
      window.clearTimeout(timer);
      timer = undefined;
      pending.clear();
    },
  };
}

export function dragPositions(payload: unknown): TokenPosition[] {
  const others = (payload as Partial<DragMessage> | null)?.others;
  return [payload, ...(Array.isArray(others) ? others : [])].filter((point): point is TokenPosition => {
    const p = point as Partial<TokenPosition> | null;
    return typeof p?.id === 'string' && Number.isFinite(p.x) && Number.isFinite(p.y);
  });
}
