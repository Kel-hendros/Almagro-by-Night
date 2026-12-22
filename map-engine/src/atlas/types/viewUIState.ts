// Controles y herramientas que lee el motor de mapa.
import type { ExploredBrushOptions } from '../lighting/exploredEdits';
import type { LightingToolOptions } from '../lighting/lightingTool';
import type { ToolSwitches } from './toolSwitches';
import type { DrawToolChoices } from '../annotations/annotationTypes';
import type { FogToolChoices } from '../fog/fogToolChoices';
import type { MeasureToolOptions } from '../measure/measureTypes';
import type { Point } from './visionTypes';

/** The tokens held at their starting positions. */
export type HeldTokens = Readonly<Record<string, Point>>;

export interface ViewUIState {
  isDMScreenOpen: boolean;
  isAssetManagerOpen: boolean;
  isCommandPaletteOpen: boolean;
  lightPopover: string | null;
  lightZonePopover: string | null;
  levelLinkPopover: string | null;
  measurePopover: string | null;
  measureTool: MeasureToolOptions;
  drawTool: DrawToolChoices;
  fogTool: FogToolChoices;
  lightingTool: LightingToolOptions;
  toolSwitches: ToolSwitches;
  heldTokens: HeldTokens;
  exploredBrush: ExploredBrushOptions;
  viewedLevel?: string | null | undefined;
  selectMore: boolean;
  roofsHidden: boolean;
}
