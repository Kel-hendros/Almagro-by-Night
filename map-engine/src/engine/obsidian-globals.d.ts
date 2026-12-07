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
