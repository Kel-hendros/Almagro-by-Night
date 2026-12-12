// NUESTRO, no de Atlas. Ocupa el lugar de `react/root/ContextMenuContext.tsx` de Atlas, que dibuja
// sus menús contextuales con React.
//
// Las piezas de Atlas que se traen sin tocar arman acá sus menús (qué ofrece cada entrada y qué
// hace). Este archivo le pasa el menú a quien use el motor, que lo dibuja con lo suyo.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.

/** Algo que se elige en un menú de Atlas. */
export interface ContextMenuItem {
  type: 'item';
  label: string;
  /** El nombre de un ícono de Lucide. */
  icon?: string;
  /** Un color que se muestra como un punto antes del texto (en Atlas, `leading`). */
  swatch?: string;
  /** Borra algo: se muestra distinta. */
  destructive?: boolean;
  /** Es la opción que está en uso. */
  checked?: boolean;
  /** Solo parte de la selección tiene esta opción. */
  indeterminate?: boolean;
  /** La acción puede cambiar mientras se usa un submenú. */
  visible?: () => boolean;
  /** No se puede elegir ahora. */
  disabled?: boolean;
  /** Elegirla no cierra el menú. */
  keepOpen?: boolean;
  /** Un dato al final de la fila (la velocidad de un movimiento). */
  detail?: string;
  /** Un valor con su − y su + después del texto; las teclas + y - también lo cambian. */
  stepper?: MenuStepper;
  /** Qué hace elegirla, en una o dos oraciones. */
  description?: string;
  /** En Atlas, un elemento de React antes del texto: acá no hay (el punto de color es `swatch`). */
  leading?: never;
  onClick: () => unknown;
}

/** Un valor que sube y baja de a pasos en una fila del menú (`MenuStepper` de Atlas). */
export interface MenuStepper {
  value: string;
  /** Qué es lo que sube y baja, para quien no ve la pantalla. */
  label: string;
  onDecrement: () => unknown;
  onIncrement: () => unknown;
  canDecrement: boolean;
}

/** Un grupo de opciones bajo un nombre. */
export interface ContextMenuSubmenu {
  type: 'submenu';
  label: string;
  icon?: string;
  /** Una función se lee de nuevo cada vez que `subscribe` avisa de un cambio: el submenú abierto se mantiene al día. */
  children: ContextMenuEntry[] | (() => ContextMenuEntry[]);
  subscribe?: (onChange: () => void) => () => void;
}

/** Una fila que no es una opción (en Atlas, una hecha con React): acá, solo la línea entre dos grupos. */
export interface ContextMenuCustom {
  type: 'custom';
  separator: true;
}

/** Una entrada de un menú de Atlas: lo que usan las piezas que se traen (de `AtlasContextMenu`). */
export type ContextMenuEntry = ContextMenuItem | ContextMenuSubmenu | ContextMenuCustom;

export interface GlobalContextMenuOptions {
  /** Se llama cuando el menú se cierra, como sea que se cierre. */
  onClose?: (() => void) | undefined;
}

/** Abre un menú en un punto de la pantalla. Devuelve si lo abrió. */
export type ContextMenuHost = (entries: ContextMenuEntry[], position: { x: number; y: number }, options?: GlobalContextMenuOptions) => boolean;

let host: ContextMenuHost | null = null;

/** Quién dibuja los menús de Atlas. Sin nadie, no se abren. Devuelve cómo dejar de dibujarlos ahí. */
export function setContextMenuHost(opens: ContextMenuHost): () => void {
  host = opens;
  return () => {
    if (host === opens) host = null;
  };
}

export function openContextMenuGlobal(entries: ContextMenuEntry[], position: { x: number; y: number }, options?: GlobalContextMenuOptions): boolean {
  return host?.(entries, position, options) ?? false;
}
