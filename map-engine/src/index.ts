/**
 * Lo que la app usa del motor de mapa. El build lo deja en `window.ABNMapEngine`.
 */
import './ui/atlas-ui.scss';

export { MapView, type MapViewOptions } from './engine/MapView';
export type { MapMenuEntry } from './engine/atlasStore';
export type { LightPanel, LightPanelAction, LightPanelField, LightPanelKind, LightPanelRange, LightPanelSlider } from './engine/LightPanel';
export type { LightingSettings } from './engine/LightingSettings';
export type { PinIconChoice, PinNote, PinNoteValues } from './engine/Pins';
export type { TokenDialog, TokenDialogNumber, TokenDialogRow, TokenDialogSection } from './engine/TokenDialog';
export type { FogChoice, MemoryChoice, RoomChoice, SceneTool } from './engine/SceneTools';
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
export type { FogOperation, MapLight, MapToken, MapWall, SceneGrid, SceneLight, SceneState, SceneStore, TokenChanges, TokenCopy } from './engine/sceneStore';
export { drawAtlasIcons } from './ui/icons';
export { WEATHER_START } from './atlas/lighting/sceneWeather';
export type { SceneWeather, WeatherKind } from './atlas/lighting/sceneWeather';
