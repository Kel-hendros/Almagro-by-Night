// Parte de ViewState que usan las herramientas y los objetos del mapa (Atlas, AGPL-3.0).
import type { TokenEntity, NotePin, TextElement, DrawingStroke } from '../types';
import type { FogOperation } from './fogTypes';
import type { WallSegment } from './wallTypes';
import type { LightSource, LightZone, SceneLighting } from './lightingTypes';
import type { AudioSource } from './audioTypes';
import type { GridState } from './gridTypes';
import type { ViewUIState } from './viewUIState';
import type { LevelAlignment, LevelLink, LevelSurface, SceneLevel } from './sceneLevelTypes';
import type { LiquidSurface } from './liquidTypes';
import type { MapFeature } from './mapFeatureTypes';
import type { KeptMeasure } from '../measure/measureTypes';
import type { FogLook } from '../fog/fogLook';
import type { SceneWeather } from '../lighting/sceneWeather';

export interface ViewState extends ViewUIState {
  mapPath: string | null;
  isMapLoading: boolean;
  background: string | null;
  levels?: SceneLevel[] | undefined;
  levelAlignments?: Record<string, LevelAlignment> | undefined;
  grid: GridState | null;
  lighting: SceneLighting;
  fogLook: FogLook;
  weather: SceneWeather | null;
  exploredMask: string | null;
  exploredMasks?: Record<string, string> | undefined;
  exploredEdits: number;
  exploredForgotten?: number | undefined;
  activeTool: 'move' | 'select' | 'fog' | 'draw' | 'measure' | 'eraser' | 'asset' | 'note-pin' | 'laser-pointer' | 'wall' | 'audio' | 'stairs';
  heldRulerFrom?: ViewState['activeTool'] | undefined;
  selectionMode: 'box' | 'lasso';
  selectedIds: string[];
  isDragging: boolean;
  isPlayerView: boolean;
  isGMView: boolean;
  objects: {
    tokens: Record<string, TokenEntity>;
    fog: Record<string, FogOperation>;
    pins: Record<string, NotePin>;
    texts: Record<string, TextElement>;
    drawings: Record<string, DrawingStroke>;
    walls: Record<string, WallSegment>;
    lights: Record<string, LightSource>;
    audios: Record<string, AudioSource>;
    lightZones?: Record<string, LightZone>;
    levelLinks?: Record<string, LevelLink>;
    levelSurfaces?: Record<string, LevelSurface>;
    mapFeatures?: Record<string, MapFeature>;
    liquids?: Record<string, LiquidSurface>;
    measures?: Record<string, KeptMeasure>;
  };
  tokenSettings: {
    showNameplates: boolean;
    /** Keys of the collection's resources this map does not show to the GM; see `resources/sceneVisibility.ts`. */
    hiddenResources: string[];
    showInstanceBadges: boolean;
    tokenRingSize: number;
  };
}

export const DEFAULT_TOKEN_SETTINGS: Readonly<ViewState['tokenSettings']> = {
  showNameplates: false,
  hiddenResources: [],
  showInstanceBadges: true,
  tokenRingSize: 1,
};
