// NUESTRO. Ocupa el lugar del paquete `obsidian` para el código de Atlas que se trae sin tocar
// (`vite.config.ts` y `tsconfig.json` apuntan `obsidian` acá).
//
// Tiene solo lo que ese código nombra, y dice que no hay Obsidian: ni dispositivo móvil ni
// archivos de bóveda. Si una pieza de Atlas pide de Obsidian algo que no está acá, no compila,
// y ahí se ve que esa pieza depende de Obsidian de verdad.

/** En qué corre: acá, nunca en la app móvil de Obsidian. */
export const Platform = { isMobile: false, isPhone: false } as const;

/** Un archivo de la bóveda. Acá no hay bóveda: nunca existe uno. */
export class TFile {
  readonly extension: string = '';
  private constructor() {}
}

/** La aplicación de Obsidian, por lo que de ella se lee: su bóveda. */
export interface App {
  readonly vault: {
    getAbstractFileByPath(path: string): unknown;
    readBinary(file: TFile): Promise<ArrayBuffer>;
  };
}
