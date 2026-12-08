// NUESTRO, no de Atlas. Ocupa el lugar de `links/atlasLinkTargets.ts` de Atlas.
//
// En Atlas dice si un enlace lleva a una carpeta de encuentros de la bóveda. Acá no hay bóveda.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.

export function isEncounterFolderLink(_linkpath: string): boolean {
  return false;
}
