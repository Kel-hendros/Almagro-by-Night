// Lo que Obsidian le agrega al navegador y que el código de Atlas usa sin importarlas.
// `host.ts` las pone al instalar el host.

/** El documento de la ventana en foco (en Obsidian puede haber varias); en la web, `document`. */
declare var activeDocument: Document;
/** La ventana en foco; en la web, `window`. */
declare var activeWindow: Window;

interface Node {
  /** `instanceof` que funciona entre ventanas. */
  instanceOf<T>(type: { new (): T }): this is T;
}

/** Con qué se arma un elemento con los atajos de Obsidian (`DomElementInfo`): sus clases, su texto y sus atributos. */
interface ObsidianElementInfo {
  cls?: string;
  text?: string;
  attr?: Record<string, string>;
}

interface HTMLElement {
  /** Crea un elemento adentro de este y lo devuelve. */
  createEl<K extends keyof HTMLElementTagNameMap>(tag: K, info?: ObsidianElementInfo): HTMLElementTagNameMap[K];
  createDiv(info?: ObsidianElementInfo): HTMLDivElement;
  createSpan(info?: ObsidianElementInfo): HTMLSpanElement;
  /** Pone o saca una clase. */
  toggleClass(cls: string, on: boolean): void;
  /** Pone propiedades de CSS (`--nombre`) en el elemento. */
  setCssProps(props: Record<string, string>): void;
  /** La ventana del elemento. */
  readonly win: Window;
}
