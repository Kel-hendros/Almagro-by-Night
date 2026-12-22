// NUESTRO, no de Atlas. Ocupa el lugar de `tools/pinNoteLink.ts` de Atlas.
//
// En Atlas una chincheta enlaza una nota de Obsidian (`notePath`). Acá la nota es de la chincheta misma
// (su texto vive en la escena), así que no hay archivo que buscar y siempre hay algo que leer.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.

import type { NotePin } from '../types';

/** El enlace de una chincheta como está escrito: la nota, y el título después de `#` (null para la nota entera). */
export interface PinNoteLink {
  readonly linkpath: string;
  readonly heading: string | null;
}

export function pinNoteLink(notePath: string): PinNoteLink {
  const hash = notePath.indexOf('#');
  const linkpath = (hash < 0 ? notePath : notePath.slice(0, hash)).trim();
  const heading = hash < 0 ? '' : notePath.slice(hash + 1).trim();
  return { linkpath, heading: heading === '' ? null : heading };
}

/** Si la chincheta lleva a algo que los jugadores podrían leer: acá siempre, porque la nota es suya. */
export function linksReadableNote(_pin: Pick<NotePin, 'notePath'>): boolean {
  return true;
}
