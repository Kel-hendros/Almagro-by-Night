// NUESTRO, no de Atlas. Ocupa el lugar de `stores/sceneObjectsSlice.ts` de Atlas, que escribe los
// objetos de la escena sobre su propio estado.
//
// Las piezas de Atlas que se traen sin tocar importan de acá solo el tipo de estas acciones. Este
// archivo se las describe con las firmas de Atlas; las hace `engine/atlasStore.ts` sobre nuestra escena.
import type { AddedKind, ObjectChanges, ObjectInputs, PatchedKind } from './sceneObjectKinds';

export interface SceneObjectsSlice {
  addObject: <K extends AddedKind>(kind: K, data: ObjectInputs[K]) => string;
  patchObject: <K extends PatchedKind>(kind: K, id: string, changes: ObjectChanges[K]) => void;
  removeObjects: (ids: readonly string[]) => void;
}
