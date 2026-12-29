import { drawFood, foodNamed } from '../art/foods';
import { button, centerOf, el, replay } from '../lib/dom';
import { glideTo } from '../lib/drag';
import { celebrate, floatWord } from '../lib/effects';
import { onTouch } from '../lib/press';
import { pickOther, sample } from '../lib/random';
import { sound } from '../lib/sound';
import { after, whenIdle } from '../lib/time';
import { say, sayNext } from '../lib/voice';
import { INK, type Game } from './game';

const NUMBERS = [
  { word: 'いち', total: 'いっこ' },
  { word: 'に', total: 'にこ' },
  { word: 'さん', total: 'さんこ' },
  { word: 'よん', total: 'よんこ' },
  { word: 'ご', total: 'ごこ' },
] as const;

const TOTALS = [1, 2, 3, 4, 5];
const FIRST_TOTALS = [2, 3];
const fruits = ['りんご', 'みかん'].map(foodNamed);
/** 木の絵に対する実の位置（%）。 */
const BRANCHES = [
  { x: 27, y: 38 },
  { x: 50, y: 20 },
  { x: 73, y: 38 },
  { x: 38, y: 58 },
  { x: 63, y: 58 },
] as const;

const tree = `
  <svg viewBox="0 0 300 300" aria-hidden="true">
    <path d="M132 190H168L178 300H122Z" fill="#8a5a35"/>
    <g fill="#2f9160"><circle cx="82" cy="122" r="66"/><circle cx="218" cy="122" r="66"/><circle cx="150" cy="82" r="76"/><circle cx="112" cy="172" r="58"/><circle cx="190" cy="172" r="58"/></g>
    <g fill="#3da773"><circle cx="118" cy="70" r="20"/><circle cx="64" cy="112" r="16"/><circle cx="206" cy="94" r="22"/></g>
  </svg>`;

const basket = `
  <svg viewBox="0 0 240 120" aria-hidden="true">
    <path d="M14 18H226L206 104Q203 116 190 116H50Q37 116 34 104Z" fill="#d99a4e"/>
    <path d="M30 48H210M36 78H204" stroke="#b87a32" stroke-width="7" stroke-linecap="round"/>
    <rect x="4" y="6" width="232" height="24" rx="12" fill="#b87a32"/>
  </svg>`;

function mount(field: HTMLElement, signal: AbortSignal): void {
  let round = 0;
  let total = 0;
  let fruit = fruits[1]!;
  let showHint = () => {};

  const start = () => {
    total = FIRST_TOTALS[round] ?? pickOther(TOTALS, total);
    fruit = pickOther(fruits, fruit);
    let count = 0;
    const orchard = el('div', 'orchard');
    const treeBox = el('div', 'tree', tree);
    const basketBox = el('div', 'basket', `${basket}<b class="basket-count"></b>`);
    const counter = basketBox.querySelector('b')!;

    const pickFruit = (node: HTMLElement) => {
      if (node.classList.contains('locked')) return;
      node.classList.add('locked');
      const number = NUMBERS[count]!;
      count += 1;

      // かごの縁から実が少しのぞく位置に、数えた順で並べる。
      const rim = basketBox.getBoundingClientRect();
      const slot = count - 1 - (total - 1) / 2;
      const landing = {
        x: rim.left + rim.width * (0.5 + slot * 0.17),
        y: rim.top - rim.height * 0.06,
      };
      floatWord(field, centerOf(node), number.word);
      void glideTo(node, landing, 0.8, 520);
      counter.textContent = String(count);
      replay(counter, 'is-bumping');
      sound.note(count - 1);
      say(number.word);

      if (count < total) return;
      sayNext(`ぜんぶで、${number.total}`);
      after(900, signal, () => celebrate(field));
      after(3600, signal, () => {
        orchard.remove();
        round += 1;
        start();
      });
    };

    const hanging = sample(BRANCHES, total).map((branch) => {
      const node = button('fruit', fruit.name, drawFood(fruit));
      node.style.left = `${branch.x}%`;
      node.style.top = `${branch.y}%`;
      onTouch(node, signal, () => pickFruit(node));
      return node;
    });

    treeBox.append(...hanging);
    orchard.append(treeBox, basketBox);
    field.prepend(orchard);
    showHint = () => {
      const left = hanging.find((node) => !node.classList.contains('locked'));
      if (left) replay(left.firstElementChild!, 'is-wiggling');
    };
  };

  start();
  whenIdle(field, 5000, signal, () => showHint());
}

export const countingGame: Game = {
  id: 'counting',
  title: 'かず',
  color: '#b8e6c4',
  textColor: INK,
  icon: `<span class="icon-counting">${[1, 2, 3]
    .map((number) => `<span>${drawFood(foodNamed('りんご'))}<b>${number}</b></span>`)
    .join('')}</span>`,
  mount,
};
