// NUESTRO, no de Atlas. Ocupa el lugar de `creatures/CreatureIndex.ts` de Atlas, que lee los
// statblocks de las notas de Obsidian y arrastra su lector de plantillas entero.
//
// Para Atlas, un token enlaza un statblock (`statblockPath`) y de ahí se lee, entre otras cosas, a
// qué velocidad se mueve. Acá el statblock de un token es su ficha de personaje: nuestro motor
// pone en este índice lo que cada ficha dice (`set`), y las piezas de Atlas que se traen sin tocar
// (`tokenMovement.ts`, `statblockSpeeds.ts`) lo leen como leen un statblock.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.
import type { App } from 'obsidian';
import { NO_MEANINGS, type FieldMeanings } from '../statblocks/resolve/fieldMeanings';

/** Un statblock enlazado, como lo leen las piezas de Atlas. */
export interface IndexedCreature {
  /** Por dónde lo enlaza el token: acá, el id de su ficha. */
  path: string;
  /** Sus campos; `speed` es su renglón de velocidades ("Caminar 7 m, Trotar 14 m"). */
  fields: Readonly<Record<string, unknown>>;
  templateId: string | null;
  meanings: FieldMeanings;
  lookName: string | null;
}

export class CreatureIndex {
  private static readonly instances = new WeakMap<object, CreatureIndex>();

  /** El índice de esa aplicación: acá, el de una escena abierta. */
  static forApp(app: App): CreatureIndex {
    let index = CreatureIndex.instances.get(app);
    if (!index) {
      index = new CreatureIndex();
      CreatureIndex.instances.set(app, index);
    }
    return index;
  }

  private readonly entries = new Map<string, IndexedCreature>();

  /** Lo que dice esa ficha; null si no dice nada (Atlas da `undefined` mientras lee la nota: acá nunca se espera). */
  get(path: string): IndexedCreature | null | undefined {
    return this.entries.get(path) ?? null;
  }

  /** Atlas pide por adelantado los statblocks que va a leer; acá ya están. */
  request(_paths: Iterable<string>): void {}

  /** Lo que dice la ficha `path`; `null` la saca. */
  set(path: string, fields: Readonly<Record<string, unknown>> | null): void {
    if (fields) this.entries.set(path, { path, fields, templateId: null, meanings: NO_MEANINGS, lookName: null });
    else this.entries.delete(path);
  }
}
