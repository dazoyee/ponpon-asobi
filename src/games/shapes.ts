import { drawHole, drawShape, shapes, type Shape } from '../art/shapes';
import { button, centerOf, distance, el, replay } from '../lib/dom';
import { draggable, glideTo } from '../lib/drag';
import { burst, celebrate } from '../lib/effects';
import { sample, shuffle } from '../lib/random';
import { sound } from '../lib/sound';
import { after, whenIdle } from '../lib/time';
import { say, sayNext } from '../lib/voice';
import { INK, type Game } from './game';

/** 遊び始めは 1 つだけにして、置き方が分かってから増やす。 */
const PIECES_BY_ROUND = [1, 2, 2, 3];
/** 穴の大きさに対する、はまったとみなす距離。多少ずれても成功にする。 */
const SNAP = 0.75;

function mount(field: HTMLElement, signal: AbortSignal): void {
  let round = 0;
  let showHint = () => {};

  const start = () => {
    const chosen = sample(shapes, PIECES_BY_ROUND[Math.min(round, PIECES_BY_ROUND.length - 1)]!);
    const board = el('div', 'shape-board');
    const holeRow = el('div', 'shape-row');
    const pieceRow = el('div', 'shape-row');
    const holes = new Map<Shape, HTMLElement>();
    const waiting = new Map<Shape, HTMLElement>();

    for (const shape of chosen) {
      const hole = el('div', 'shape-slot', drawHole(shape));
      holes.set(shape, hole);
      holeRow.append(hole);
    }

    const pointOut = (shape: Shape, piece: HTMLElement) => {
      replay(holes.get(shape)!, 'is-calling');
      replay(piece.firstElementChild!, 'is-wiggling');
    };

    const fit = async (shape: Shape, piece: HTMLElement) => {
      piece.classList.add('locked');
      waiting.delete(shape);
      const target = centerOf(holes.get(shape)!);
      sound.note((chosen.length - waiting.size) * 2);
      say(shape.name);
      await glideTo(piece, target);
      if (signal.aborted) return;
      burst(field, target, shape.color);
      if (waiting.size > 0 || board.classList.contains('is-done')) return;
      board.classList.add('is-done');
      sayNext('ぴったり');
      celebrate(field);
      after(2400, signal, () => {
        board.remove();
        round += 1;
        start();
      });
    };

    for (const shape of shuffle(chosen)) {
      const piece = button('shape-slot shape-piece', shape.name, drawShape(shape));
      waiting.set(shape, piece);
      draggable(piece, {
        signal,
        onGrab: () => sound.grab(),
        onTap: () => {
          say(shape.name);
          pointOut(shape, piece);
        },
        onDrop: (center) => {
          const hole = holes.get(shape)!;
          if (distance(center, centerOf(hole)) < hole.clientWidth * SNAP) {
            void fit(shape, piece);
            return true;
          }
          sound.boing();
          replay(hole, 'is-calling');
          return false;
        },
      });
      pieceRow.append(piece);
    }

    showHint = () => {
      const [next] = waiting;
      if (next) pointOut(...next);
    };
    board.append(holeRow, pieceRow);
    field.prepend(board);
  };

  start();
  whenIdle(field, 5000, signal, () => showHint());
}

export const shapesGame: Game = {
  id: 'shapes',
  title: 'かたち',
  color: '#f2694f',
  textColor: INK,
  icon: `<span class="icon-shapes">${shapes.slice(0, 3).map(drawShape).join('')}</span>`,
  mount,
};
