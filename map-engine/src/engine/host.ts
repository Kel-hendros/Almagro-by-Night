import { installDomHost } from '../atlas/host/dom';

let installed = false;

/**
 * El código de Atlas pide sus elementos del DOM a un "host" en vez de usar `document` directo
 * (en Obsidian hay varias ventanas). En la web hay un solo documento: este host se lo da.
 */
export function installBrowserHost(): void {
  if (installed) return;
  installed = true;
  // Lo que Obsidian le agrega al navegador y Atlas usa (`obsidian-globals.d.ts`).
  if (!('activeWindow' in globalThis)) Object.defineProperty(globalThis, 'activeWindow', { get: () => window, configurable: true });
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
  installElementShortcuts();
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

/** Los atajos que Obsidian le agrega a los elementos y que el código de Atlas usa (`obsidian-globals.d.ts`). Solo los que falten. */
function installElementShortcuts(): void {
  const proto = HTMLElement.prototype;
  const add = (name: string, descriptor: PropertyDescriptor): void => {
    if (!(name in proto)) Object.defineProperty(proto, name, { configurable: true, ...descriptor });
  };
  const create = <K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, info?: ObsidianElementInfo): HTMLElementTagNameMap[K] => {
    const element = parent.ownerDocument.createElement(tag);
    if (info?.cls) element.className = info.cls;
    if (info?.text !== undefined) element.textContent = info.text;
    for (const [name, value] of Object.entries(info?.attr ?? {})) element.setAttribute(name, value);
    parent.appendChild(element);
    return element;
  };
  add('createEl', { writable: true, value<K extends keyof HTMLElementTagNameMap>(this: HTMLElement, tag: K, info?: ObsidianElementInfo) { return create(this, tag, info); } });
  add('createDiv', { writable: true, value(this: HTMLElement, info?: ObsidianElementInfo) { return create(this, 'div', info); } });
  add('createSpan', { writable: true, value(this: HTMLElement, info?: ObsidianElementInfo) { return create(this, 'span', info); } });
  add('toggleClass', { writable: true, value(this: HTMLElement, cls: string, on: boolean) { this.classList.toggle(cls, on); } });
  add('setCssProps', { writable: true, value(this: HTMLElement, props: Record<string, string>) { for (const [name, value] of Object.entries(props)) this.style.setProperty(name, value); } });
  add('win', { get(this: HTMLElement) { return this.ownerDocument.defaultView ?? window; } });
}
