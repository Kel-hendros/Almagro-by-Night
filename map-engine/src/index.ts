/**
 * Lo que la app usa del motor de mapa. El build lo deja en `window.ABNMapEngine`.
 */
export { MapView, type MapViewOptions } from './engine/MapView';
export type { SceneTool } from './engine/SceneTools';
export type { RoomChoice } from './engine/RoomTool';
export type { FogChoice } from './engine/FogTool';
export type { MemoryChoice } from './engine/MemoryTool';
export type { MeasureMode } from './engine/Measuring';
export type { AlignmentWay, GridAlignment, GridAlignmentState } from './engine/GridAlignment';
export {
  openScene,
  SceneUnavailableError,
  type NewToken,
  type OpenScene,
  type OpenSceneOptions,
  type SceneInfo,
  type ScenePatch,
  type SceneRole,
  type SceneStatus,
} from './engine/sceneDb';
export type { FogOperation, MapLight, MapToken, MapWall, SceneGrid, SceneLight, SceneState, SceneStore } from './engine/sceneStore';
