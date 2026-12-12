// De los sistemas de juego de Atlas, la visión solo consulta los sentidos.
import type { SenseDefinition } from './senseTypes';

export interface SystemPreset {
  id: string;
  rules: { senses?: readonly SenseDefinition[] };
}
