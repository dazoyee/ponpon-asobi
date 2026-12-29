import { animalsGame } from './animals';
import { balloonsGame } from './balloons';
import { countingGame } from './counting';
import { drawingGame } from './drawing';
import { feedingGame } from './feeding';
import type { Game } from './game';
import { musicGame } from './music';
import { peekabooGame } from './peekaboo';
import { shapesGame } from './shapes';

/** 最初の画面に並ぶ順。遊びを増やすときは、ここに足す。 */
export const games: readonly Game[] = [
  balloonsGame,
  animalsGame,
  shapesGame,
  countingGame,
  peekabooGame,
  feedingGame,
  drawingGame,
  musicGame,
];
