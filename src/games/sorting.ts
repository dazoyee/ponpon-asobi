import { colors, type NamedColor } from '../art/colors';
import { button, centerOf, distance, el, replay } from '../lib/dom';
import { draggable, glideTo } from '../lib/drag';
import { burst, celebrate, floatWord } from '../lib/effects';
import { onTouch } from '../lib/press';
import { sample, shuffle } from '../lib/random';
import { sound } from '../lib/sound';
import { after, whenIdle } from '../lib/time';
import { say, sayNext } from '../lib/voice';
import { INK, type Game } from './game';

const BALLS_PER_COLOR = 2;
/** 遊び始めは 2 色だけにして、分け方が分かってから増やす。 */
const COLORS_BY_ROUND = [2, 2, 3];
/** 箱の大きさに対する、入ったとみなす距離。多少ずれても成功にする。 */
const SNAP = 0.75;
const palette = [colors.red, colors.yellow, colors.green, colors.blue];

const drawBall = (fill: string) => `
  <svg class="ball-art" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="45" fill="${fill}"/>
    <path d="M7 38Q50 62 93 38M7 62Q50 86 93 62" fill="none" stroke="#ffffff" stroke-width="7" opacity=".75"/>
    <ellipse cx="34" cy="24" rx="12" ry="7" fill="#ffffff" opacity=".6" transform="rotate(-28 34 24)"/>
  </svg>`;

const boxBack = (fill: string) =>
  `<svg viewBox="0 0 140 110" aria-hidden="true"><path d="M8 26H132V60H8Z" fill="${fill}"/><path d="M8 26H132V60H8Z" fill="${INK}" opacity=".35"/></svg>`;
const boxFront = (fill: string) => `
  <svg viewBox="0 0 140 110" aria-hidden="true">
    <path d="M4 42H136L128 102Q127 108 120 108H20Q13 108 12 102Z" fill="${fill}"/>
    <rect x="0" y="36" width="140" height="16" rx="8" fill="${fill}"/><rect x="0" y="36" width="140" height="16" rx="8" fill="#ffffff" opacity=".35"/>
    <g fill="${INK}"><circle cx="54" cy="72" r="5"/><circle cx="86" cy="72" r="5"/></g>
    <path d="M60 82Q70 92 80 82" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  </svg>`;

function mount(field: HTMLElement, signal: AbortSignal): void {
  let round = 0;
  let showHint = () => {};

  const start = () => {
    const chosen = sample(palette, COLORS_BY_ROUND[Math.min(round, COLORS_BY_ROUND.length - 1)]!);
    const room = el('div', 'playroom');
    const pile = el('div', 'ball-pile');
    const shelf = el('div', 'box-shelf');
    const boxes = new Map<NamedColor, HTMLElement>();
    const stored = new Map<NamedColor, number>();
    const waiting = new Map<HTMLElement, NamedColor>();

    for (const color of chosen) {
      const box = button(
        'toy-box',
        `${color.name}の はこ`,
        `<span class="box-back">${boxBack(color.fill)}</span><span class="box-front">${boxFront(color.fill)}</span>`,
      );
      onTouch(box, signal, () => {
        sound.boing();
        say(color.name);
        replay(box, 'is-calling');
      });
      boxes.set(color, box);
      shelf.append(box);
    }

    const pointOut = (ball: HTMLElement, color: NamedColor) => {
      replay(boxes.get(color)!, 'is-calling');
      replay(ball.firstElementChild!, 'is-wiggling');
    };

    const store = async (ball: HTMLElement, color: NamedColor) => {
      ball.classList.add('locked');
      waiting.delete(ball);
      const box = boxes.get(color)!;
      const order = stored.get(color) ?? 0;
      stored.set(color, order + 1);
      const rect = box.getBoundingClientRect();
      // 箱の縁から、入れたボールが少しのぞくように並べる。
      const landing = {
        x: rect.left + rect.width * (0.5 + (order - (BALLS_PER_COLOR - 1) / 2) * 0.36),
        y: rect.top + rect.height * 0.3,
      };
      say(color.name);
      floatWord(field, { x: rect.left + rect.width / 2, y: rect.top }, color.name);
      await glideTo(ball, landing, (rect.width * 0.38) / ball.clientWidth, 340);
      if (signal.aborted) return;
      sound.note((chosen.length * BALLS_PER_COLOR - waiting.size) % 8);
      burst(field, landing, color.fill);
      replay(box, 'is-bumping');
      if (waiting.size > 0 || room.classList.contains('is-done')) return;
      room.classList.add('is-done');
      sayNext('おかたづけ できた');
      celebrate(field);
      after(3200, signal, () => {
        room.remove();
        round += 1;
        start();
      });
    };

    const balls = shuffle(chosen.flatMap((color) => Array.from({ length: BALLS_PER_COLOR }, () => color)));
    pile.style.setProperty('--count', String(balls.length));
    for (const color of balls) {
      const ball = button('ball', `${color.name}の ぼーる`, drawBall(color.fill));
      waiting.set(ball, color);
      draggable(ball, {
        signal,
        onGrab: () => sound.grab(),
        // 引っぱる操作がまだ難しい子でも遊べるように、触るだけでも箱へ入れる。
        onTap: () => void store(ball, color),
        onDrop: (center) => {
          const box = boxes.get(color)!;
          if (distance(center, centerOf(box)) < box.clientWidth * SNAP) {
            void store(ball, color);
            return true;
          }
          sound.boing();
          say(color.name);
          pointOut(ball, color);
          return false;
        },
      });
      pile.append(ball);
    }

    showHint = () => {
      const [next] = waiting;
      if (next) pointOut(...next);
    };
    room.append(pile, shelf);
    field.prepend(room);
    sayNext('おなじ いろは どこかな');
  };

  start();
  whenIdle(field, 5000, signal, () => showHint());
}

export const sortingGame: Game = {
  id: 'sorting',
  title: 'いろわけ',
  color: '#fff1d6',
  textColor: INK,
  icon: `<span class="icon-sorting">${[colors.yellow, colors.blue]
    .map(({ fill }) => `<span>${drawBall(fill)}${boxFront(fill)}</span>`)
    .join('')}</span>`,
  mount,
};
