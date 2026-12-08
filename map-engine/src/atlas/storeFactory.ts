// NUESTRO, no de Atlas. Ocupa el lugar de `storeFactory.ts` de Atlas, que arma su estado completo
// y arrastra toda su aplicación (Obsidian, React, guardado en archivos).
//
// El código de Atlas que se trae sin tocar importa de acá el tipo de su estado. Este archivo se lo
// describe con los mismos tipos de Atlas, pero solo con las partes que nuestro motor le sabe dar:
// si una pieza de Atlas lee algo que no está en la lista, no compila, y ahí se ve qué falta atar.
//
// Se edita en `map-engine/atlas-shims/`; `scripts/lift_atlas.py` lo copia a `src/atlas/`.
// Sin esto `Mutate` no conoce a 'zustand/subscribeWithSelector'.
import type {} from 'zustand/middleware';
import type { Mutate, StoreApi } from 'zustand/vanilla';
import type { App } from 'obsidian';
import type { LevelView } from './levels/sceneLevels';
import type { FogLook } from './fog/fogLook';
import type { FogSlice } from './stores/fogSlice';
import type { MeasuresSlice } from './stores/measuresSlice';
import type { UISlice } from './stores/uiSlice';
import type { AddedKind, ObjectChanges, ObjectInputs, PatchedKind } from './stores/sceneObjectKinds';
import type { HistoryState } from './stores/history';
import type { RoomsSlice } from './stores/roomsSlice';
import type { ViewState } from './types/viewState';
import type { WallInput } from './types/wallTypes';
import type { TokenPlace } from './stores/tokenStacking';
import type { ArtFloors } from './levels/levelSurfaces';
import type { AnnotationsSlice } from './stores/annotationsSlice';
import type { DrawToolChoices } from './annotations/annotationTypes';
import type { MapObjectContent } from './clipboard/mapObjectContent';

/** Lo que nuestro motor le muestra a las piezas de Atlas de su estado (`engine/atlasStore.ts` lo arma). */
type ShownState = Pick<
  ViewState,
  // De la escena
  | 'objects' | 'grid' | 'lighting' | 'mapPath' | 'fogLook'
  // De quién mira: si la escena se está cargando, y si la vista es la del narrador o la de un jugador
  | 'isMapLoading' | 'isGMView' | 'isPlayerView'
  // De la pantalla: la herramienta en uso y lo que eligió en ella
  | 'activeTool' | 'lightingTool' | 'fogTool' | 'exploredBrush' | 'toolSwitches' | 'lightPopover' | 'lightZonePopover'
  // La selección de la herramienta Mover: qué está elegido, con recuadro o lazo, y si se arrastra algo
  | 'selectedIds' | 'selectionMode' | 'isDragging' | 'selectMore' | 'heldTokens'
  // Los pisos de la escena: acá hay uno solo, y nunca se dice
  | 'levels'
  // El lápiz: con qué modo, color y tamaño dibuja
  | 'drawTool'
  // Lo que en Atlas se abre encima del mapa y corta un dibujo en curso (su pantalla del narrador, su buscador): acá nunca hay
  | 'isDMScreenOpen' | 'isCommandPaletteOpen' | 'isAssetManagerOpen'
  // El panel de una escalera entre pisos: acá nunca hay
  | 'levelLinkPopover'
  // La regla: lo que eligió, si se mide con la tecla apretada (acá nunca), y cómo se dibujan los anillos de los tokens
  | 'measureTool' | 'heldRulerFrom' | 'tokenSettings'
>
  // El piso que se mira: acá hay uno solo, y nunca se dice cuál
  & Pick<LevelView, 'viewedLevel'>
  // El plugin de Obsidian, por donde Atlas lee imágenes de la bóveda: acá nunca hay
  & { plugin?: { app: App } | undefined }
  // Del modo salas: qué hace y con qué forma, y los tamaños propios de la escena (sin ellos, los da la cuadrícula)
  & Pick<RoomsSlice, 'roomTool' | 'roomSizes'>
  // La pelea en curso, por la que Atlas cuenta lo que un token se movió en su turno: acá nunca hay
  & { initiative: undefined };

/** Las acciones de Atlas que nuestro motor sabe hacer, con las firmas de Atlas (`SceneObjectsSlice`, `uiSlice`). */
interface ShownActions {
  addObject<K extends AddedKind>(kind: K, data: ObjectInputs[K]): string;
  patchObject<K extends PatchedKind>(kind: K, id: string, changes: ObjectChanges[K]): void;
  removeObjects(ids: readonly string[]): void;
  /** Deja de guardar mientras se arrastra una chincheta (`persistenceSlice` de Atlas). Acá no hace nada. */
  setPersistenceEnabled(enabled: boolean): void;
  editWalls(remove: readonly string[], add: readonly WallInput[]): string[];
  toggleDoor(id: string): void;
  setDoorLocked(id: string, locked: boolean): void;
  openLightPopover(lightId: string): void;
  closeLightPopover(): void;
  openLightZonePopover(zoneId: string): void;
  closeLightZonePopover(): void;
  setSelectionMode(mode: ViewState['selectionMode']): void;
  setSelection(ids: string[]): void;
  clearSelection(): void;
  setSelectMore(on: boolean): void;
  setHeldTokens(held: ViewState['heldTokens']): void;
  setTokenPositions(positions: Array<{ id: string; x: number; y: number }>): void;
  dropTokens(positions: readonly TokenPlace[], art?: ArtFloors): void;
  countTurnMove(tokenIds: readonly string[], distance: number): void;
  /** Lo que eligió el lápiz (`uiSlice` de Atlas). */
  setDrawTool(changes: Partial<DrawToolChoices>): void;
  /** Suma copias a la escena, las deja elegidas y devuelve sus ids (`mapObjectsSlice` de Atlas). Acá, las de dibujos y textos. */
  insertMapObjects(content: MapObjectContent): string[];
  /** Copia esos objetos una celda más allá (`mapObjectsSlice` de Atlas). Acá, los dibujos y textos. */
  duplicateMapObjects(ids: string[]): string[];
  /** Cómo se ve la niebla de la escena: lisa o con una imagen (`setFogLook` de `sceneSettingsSlice.ts`). */
  setFogLook(look: FogLook): void;
}

/** Las acciones de Atlas sobre la niebla (`FogSlice`) que nuestro motor sabe hacer. */
/** La regla: el panel de una medición conservada y lo que eligió la herramienta (`uiSlice`), y conservar y borrar mediciones (`MeasuresSlice`). */
type ShownMeasureActions = Pick<UISlice, 'measurePopover' | 'openMeasurePopover' | 'closeMeasurePopover' | 'setMeasureTool'> & Pick<MeasuresSlice, 'addMeasure' | 'clearMeasures'>;

type ShownFogActions = Pick<FogSlice, 'addFogOperation' | 'addFogOperations' | 'revealFogGround' | 'hideFogArea' | 'forgetFogArea' | 'hideRooms'>;

// Los dibujos y textos se escriben con las acciones de Atlas, todas (`createAnnotationsActions`).
export type ViewAtlasState = ShownState & ShownActions & ShownFogActions & ShownMeasureActions & AnnotationsSlice;

/**
 * El estado como lo leen las piezas de Atlas: leerlo, seguir sus cambios (enteros o de una parte),
 * y su historial de deshacer (`temporal`), que es el de nuestra escena.
 */
export type ViewAtlasStore = Mutate<StoreApi<ViewAtlasState>, [['zustand/subscribeWithSelector', never]]> & { temporal?: StoreApi<HistoryState> };
