import { installDomHost } from '../atlas/host/dom';

let installed = false;

/**
 * El código de Atlas pide sus elementos del DOM a un "host" en vez de usar `document` directo
 * (en Obsidian hay varias ventanas). En la web hay un solo documento: este host se lo da.
 */
export function installBrowserHost(): void {
  if (installed) return;
  installed = true;
  installDomHost({
    createCanvas(doc = document, size) {
      const canvas = doc.createElement('canvas');
      if (size) {
        canvas.width = size.width;
        canvas.height = size.height;
      }
      return canvas;
    },
    createDiv(parent, cls) {
      const div = parent.ownerDocument.createElement('div');
      div.className = cls;
      parent.appendChild(div);
      return div;
    },
    createVideo: (doc) => doc.createElement('video'),
    ownerWindow: (node) => (node.ownerDocument ?? document).defaultView ?? window,
    activeDocument: () => document,
    mainDocument: () => document,
  });
}
