// NUESTRO, no de Atlas. Ocupa el lugar de `services/sceneLinks.ts` de Atlas, que sabe de las
// colecciones de escenas de su bóveda y arrastra toda su aplicación.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.

/** Si una escena puede enlazar a otra. Acá una escena no enlaza a ninguna: lo que se pega nunca trae un enlace que sacar. */
export function mayLinkFromScene(_mapPath: string | null | undefined, _link: string): boolean {
  return true;
}
