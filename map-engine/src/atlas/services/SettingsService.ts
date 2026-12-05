// NUESTRO, no de Atlas. Ocupa el lugar de `services/SettingsService.ts` de Atlas, que guarda los
// ajustes del plugin en Obsidian.
//
// Las piezas de Atlas que se traen sin tocar solo lo nombran como tipo, para leer de ahí los
// atajos de teclado que eligió el narrador. Acá no hay ajustes: valen los atajos de fábrica.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.
import type { MapHotkeys } from '../keyboard/mapHotkeys';

export interface SettingsService {
  getHotkeys(): MapHotkeys;
}
