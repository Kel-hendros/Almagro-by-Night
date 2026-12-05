// NUESTRO, no de Atlas. Los íconos de Atlas son los de Lucide, en la versión que usa Atlas
// (lucide-react 1.79). La aplicación carga una mucho más vieja, sin varios de ellos (el muro, el
// pico, la casa): la pantalla del mapa dibuja los suyos con esta. Se marcan con `data-atlas-icon`
// y no con `data-lucide`, así la versión de la aplicación no los toca.
import { createIcons, icons } from 'lucide';

/** Dibuja los íconos marcados con `data-atlas-icon` que haya dentro de `root`. */
export function drawAtlasIcons(root: Element | Document = document): void {
  createIcons({ icons, nameAttr: 'data-atlas-icon', root });
}
