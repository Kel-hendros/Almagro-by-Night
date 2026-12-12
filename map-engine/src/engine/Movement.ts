import type { App } from 'obsidian';
import { CreatureIndex } from '../atlas/creatures/CreatureIndex';
import type { SpeedToken } from '../atlas/creatures/statblockSpeeds';
import type { MeasurementSettings } from '../atlas/grid/measurementFormat';
import type { MovementRules } from '../atlas/measure/movementRules';
import { tokenMovement, type TokenMovement } from '../atlas/pixi/token-renderer/tokenMovement';
import type { MapToken, SceneState, SceneStore } from './sceneStore';

/**
 * Cómo se lee un movimiento en este mapa (`MovementRules` de Atlas, que allá da el sistema de
 * juego de la colección): un solo paso, lo que el token se mueve en un turno a la velocidad que
 * lleva, y más allá es pasarse. Quien no dice su velocidad (un token sin ficha) camina 7 metros,
 * como cualquiera en V20. No se suma por turno: acá el mapa no lleva los turnos.
 */
export const MOVEMENT_RULES: Readonly<MovementRules> = Object.freeze({
  steps: [{ name: 'Movimiento', multiple: 1, color: '#22c55e' }],
  countPerTurn: false,
  speed: 7,
});

/**
 * Un token como Atlas lee su velocidad (`SpeedToken`): la suya si se le escribió una, la que
 * eligió de las de su ficha, y su "statblock", que acá son las velocidades que su ficha le dio.
 */
export function speedTokenOf(token: Pick<MapToken, 'id' | 'speed' | 'speedKind' | 'speeds'>): SpeedToken & { speed?: number; speedKind?: string; statblockPath?: string } {
  return {
    ...(token.speed !== undefined && { speed: token.speed }),
    ...(token.speedKind !== undefined && { speedKind: token.speedKind }),
    ...(token.speeds !== undefined && { statblockPath: token.id }),
  };
}

/**
 * Las velocidades de una ficha como el renglón de velocidades de un statblock ("Caminar 7 m,
 * Trotar 14 m"), que es lo que Atlas sabe leer. Una ficha que no puede moverse lo dice ("0 m"):
 * no es lo mismo que no decir nada.
 */
const speedLine = (speeds: NonNullable<MapToken['speeds']>): string =>
  (speeds.length > 0 ? speeds.map(({ name, speed }) => `${name} ${speed} m`).join(', ') : '0 m');

/**
 * El movimiento de los tokens de una escena, con la pieza de Atlas (`tokenMovement`), que lee la
 * velocidad de cada token de su statblock. Acá el statblock de un token son las velocidades que
 * calculó su ficha (`MapToken.speeds`): se ponen en el índice de Atlas cada vez que cambian.
 */
export function sceneMovement(scene: SceneStore, settings: () => MeasurementSettings): { movement: TokenMovement; destroy(): void } {
  // Lo que Atlas usa como llave de su índice: una "aplicación" por escena abierta.
  const app = {} as App;
  const index = CreatureIndex.forApp(app);
  const known = new Map<string, string>();
  const follow = (tokens: SceneState['tokens']): void => {
    for (const id of known.keys()) {
      if (tokens[id]?.speeds !== undefined) continue;
      known.delete(id);
      index.set(id, null);
    }
    for (const token of Object.values(tokens)) {
      if (token.speeds === undefined) continue;
      const line = speedLine(token.speeds);
      if (known.get(token.id) === line) continue;
      known.set(token.id, line);
      index.set(token.id, { speed: line });
    }
  };
  follow(scene.getState().tokens);
  const unsubscribe = scene.subscribe((state, previous) => {
    if (state.tokens !== previous.tokens) follow(state.tokens);
  });
  return { movement: tokenMovement(app, () => MOVEMENT_RULES, settings), destroy: unsubscribe };
}
