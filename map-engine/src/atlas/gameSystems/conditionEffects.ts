// La visión consulta efectos, sin importar los sistemas de juego completos de Atlas.
// Conservamos los ids de las condiciones que tenían efecto antes de poder configurarlo.
import type { ConditionDefinition, ConditionEffect } from '../types/collectionSettingsTypes';

const defaults = new Map<string, ConditionEffect>();
for (const system of ['dnd5e', 'ose', 'pathfinder2e', 'shadowdark']) {
  defaults.set(`${system}-blinded`, 'blinded');
  defaults.set(`${system}-invisible`, 'invisible');
}
defaults.set('pathfinder2e-undetected', 'undetected');
defaults.set('pathfinder2e-unnoticed', 'undetected');

export function conditionEffect(condition: Pick<ConditionDefinition, 'id' | 'effect'>): ConditionEffect | undefined {
  return condition.effect === 'none' ? undefined : condition.effect ?? defaults.get(condition.id);
}
