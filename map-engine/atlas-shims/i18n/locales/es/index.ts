// Solo los grupos de mensajes que usa el mapa. De los paneles de Atlas, solo estas tres etiquetas.
import type { Translation } from '../../types';
import { color } from './color';
import { common } from './common';
import { draw } from './draw';
import { editToken } from './editToken';
import { fog } from './fog';
import { laser } from './laser';
import { levels } from './levels';
import { light } from './light';
import { mapIcon } from './mapIcon';
import { measure } from './measure';
import { menu } from './menu';
import { notice } from './notice';
import { pin } from './pin';
import { pinMenu } from './pinMenu';
import { rooms } from './rooms';
import { sceneLight } from './sceneLight';
import { selection } from './selection';
import { token } from './token';
import { vision } from './vision';
import { wall } from './wall';

export const es: Translation = {
  ...color,
  ...common,
  ...draw,
  ...editToken,
  ...fog,
  ...laser,
  ...levels,
  ...light,
  ...mapIcon,
  ...measure,
  ...menu,
  ...notice,
  ...pin,
  ...pinMenu,
  ...rooms,
  ...sceneLight,
  ...selection,
  ...token,
  ...vision,
  ...wall,
  'initiative.token': 'Token',
  'toolbar.colour': 'Color',
  'toolbar.measurePlayers': 'Visible para jugadores',
};
