// NUESTRO, no de Atlas. Ocupa el lugar de `ui/notice.ts` de Atlas, que muestra sus avisos con el
// `Notice` de Obsidian (y los anima con framer-motion).
//
// Las piezas de Atlas que se traen sin tocar avisan por acá ("ahí los muros no cierran una sala").
// Este archivo le pasa el aviso a quien use el motor, que lo muestra como muestra los suyos.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.

/** Lo que las piezas de Atlas usan del aviso que mostraron: sacarlo antes de tiempo. */
export interface Notice {
  hide(): void;
}

/** Muestra un aviso por `duration` milisegundos (0: hasta que se saque; sin dato: lo que dure uno común). */
export type NoticeHost = (message: string, duration?: number) => Notice | void;

export const ATLAS_NOTICE_CLASS = 'atlas-notice';

const SHOWN_NOWHERE: Notice = { hide: () => undefined };

let host: NoticeHost | null = null;

/** Quién muestra los avisos de Atlas. Sin nadie, no se muestran. Devuelve cómo dejar de mostrarlos ahí. */
export function setNoticeHost(shows: NoticeHost): () => void {
  host = shows;
  return () => {
    if (host === shows) host = null;
  };
}

export function showNotice(message: string | DocumentFragment, duration?: number): Notice {
  const text = typeof message === 'string' ? message : (message.textContent ?? '');
  return host?.(text, duration) ?? SHOWN_NOWHERE;
}

/** En Atlas, un aviso con algo para hacer (Deshacer, Abrir). Acá va solo el texto: la acción no se ofrece. */
export function showNoticeWithAction(text: string, _actionLabel: string, _onAction: () => void, duration: number): Notice {
  return showNotice(text, duration);
}
