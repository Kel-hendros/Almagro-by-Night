// El proyecto vive en iCloud Drive, que sincronizaría los miles de archivos de node_modules.
// iCloud ignora lo que termina en ".nosync": después de cada `npm install` la carpeta real pasa
// a llamarse node_modules.nosync y node_modules queda como un enlace a ella.
import { lstatSync, renameSync, rmSync, symlinkSync } from 'node:fs';

const stat = lstatSync('node_modules', { throwIfNoEntry: false });
if (stat?.isDirectory()) {
  rmSync('node_modules.nosync', { recursive: true, force: true });
  renameSync('node_modules', 'node_modules.nosync');
  symlinkSync('node_modules.nosync', 'node_modules');
}
