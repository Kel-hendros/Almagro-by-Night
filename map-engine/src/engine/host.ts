import { installDomHost } from '../atlas/host/dom';
import { setLocale } from '../atlas/i18n';
import { es } from '../atlas/i18n/locales/es';

let installed = false;

/**
 * El código de Atlas pide sus elementos del DOM a un "host" en vez de usar `document` directo
 * (en Obsidian hay varias ventanas). En la web hay un solo documento: este host se lo da.
 */
export function installBrowserHost(): void {
  if (installed) return;
  installed = true;
  // Los avisos y menús de las piezas de Atlas salen en castellano, con sus propios textos.
  setLocale('es', { es });
  // Lo que Obsidian le agrega al navegador y Atlas usa (`obsidian-globals.d.ts`).
  if (!('activeDocument' in globalThis)) Object.defineProperty(globalThis, 'activeDocument', { get: () => document, configurable: true });
  if (typeof Node.prototype.instanceOf !== 'function') {
    Object.defineProperty(Node.prototype, 'instanceOf', {
      value(this: Node, type: new () => unknown): boolean {
        return this instanceof type;
      },
      configurable: true,
      writable: true,
    });
  }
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
