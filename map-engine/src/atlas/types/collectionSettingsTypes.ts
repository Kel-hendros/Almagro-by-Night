// Las mediciones y la visión usan estos campos de la colección de Atlas.
import type { AreaCellRule, ConeEnd } from '../measure/areaRules';

export interface RangeBand {
  name: string;
  maxSquares: number;
}

export type ConditionEffect = 'blinded' | 'invisible' | 'airborne' | 'undetected';
export interface ConditionDefinition {
  id: string;
  name: string;
  color: string;
  effect?: ConditionEffect | 'none';
}

export type MeasurementMode = 'metric' | 'abstract';
export type GridUnitType = 'feet' | 'yards' | 'meters' | 'units' | 'custom';
export type DiagonalRule = 'equidistant' | 'alternating' | 'euclidean' | 'manhattan';
export type DifficultTerrainRule = 'double' | 'none';

export interface CollectionGridDefaults {
  unitType: GridUnitType;
  unitName?: string;
  unitDistance: number;
  measurementMode: MeasurementMode;
  abstractRangeBands?: RangeBand[];
  diagonalRule?: DiagonalRule;
  difficultTerrain?: DifficultTerrainRule;
  coneAngle?: number;
  areaCellRule?: AreaCellRule;
  coneEnd?: ConeEnd;
}
