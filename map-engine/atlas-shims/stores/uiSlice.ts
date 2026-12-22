// NUESTRO, no de Atlas. Ocupa el lugar de `stores/uiSlice.ts` de Atlas, que arma todo el estado de
// su pantalla (sus paneles, su bandeja de dados, su barra) y no compila sin él.
//
// Las piezas de Atlas que se traen sin tocar importan de acá solo el tipo de algunas acciones.
// Este archivo se las describe con las firmas de Atlas; las hace `engine/atlasStore.ts`.
import type { MeasureToolOptions } from '../measure/measureTypes';

export interface UISlice {
  /** La medición conservada cuyo panel está abierto, o ninguna. */
  measurePopover: string | null;
  openMeasurePopover: (measureId: string) => void;
  closeMeasurePopover: () => void;
  setMeasureTool: (changes: Partial<MeasureToolOptions>) => void;
}
