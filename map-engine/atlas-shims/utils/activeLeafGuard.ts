// NUESTRO, no de Atlas. Ocupa el lugar de `utils/activeLeafGuard.ts` de Atlas, que pregunta a
// Obsidian si la pestaña activa es la del mapa (ahí puede haber varios mapas abiertos a la vez).
//
// Acá el mapa es la página: siempre es el activo.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.

export function isActiveAtlasLeaf(_viewId?: string): boolean {
  return true;
}
