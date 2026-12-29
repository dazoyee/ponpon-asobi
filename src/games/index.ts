import { animalsGame } from './animals';
import { balloonsGame } from './balloons';
import { bathGame } from './bath';
import { countingGame } from './counting';
import { drawingGame } from './drawing';
import { drivingGame } from './driving';
import { feedingGame } from './feeding';
import { fireworksGame } from './fireworks';
import type { Game } from './game';
import { hatchingGame } from './hatching';
import { hidingGame } from './hiding';
import { musicGame } from './music';
import { peekabooGame } from './peekaboo';
import { shapesGame } from './shapes';
import { sortingGame } from './sorting';
import { teethGame } from './teeth';
import { trainGame } from './train';

/** 最初の画面に並ぶ順。遊びを増やすときは、ここに足す。4 列と 8 列のどちらでも、隣と似た色が続かないように並べる。 */
export const games: readonly Game[] = [
  balloonsGame,
  animalsGame,
  shapesGame,
  countingGame,
  peekabooGame,
  feedingGame,
  drawingGame,
  musicGame,
  trainGame,
  teethGame,
  drivingGame,
  sortingGame,
  hidingGame,
  bathGame,
  fireworksGame,
  hatchingGame,
];
