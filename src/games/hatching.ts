import { animalNamed, drawAnimal } from '../art/animals';
import { drawEgg, drawShellBottom, drawShellTop, eggs, type Egg } from '../art/eggs';
import { button, centerOf, el, replay } from '../lib/dom';
import { burst, celebrate, floatWord } from '../lib/effects';
import { onTouch } from '../lib/press';
import { shuffle } from '../lib/random';
import { sound } from '../lib/sound';
import { after, whenIdle } from '../lib/time';
import { say, sayNext } from '../lib/voice';
import { INK, type Game } from './game';

/** 生まれるまでに触る回数。 */
const TOUCHES = 4;
const KNOCKS = ['こん', 'こんこん', 'ぱきっ'] as const;

const nest = `
  <svg viewBox="0 0 260 90" aria-hidden="true">
    <path d="M10 26H250Q244 84 190 86H70Q16 84 10 26Z" fill="#b87a32"/>
    <g fill="none" stroke="#8a5a28" stroke-width="6" stroke-linecap="round"><path d="M30 42L84 52M70 74L128 62M112 44L172 54M160 76L216 60M196 38L232 44"/></g>
    <g fill="none" stroke="#d99a4e" stroke-width="7" stroke-linecap="round"><path d="M6 24L60 34M44 18L112 32M98 34L164 20M150 18L214 34M204 34L254 20M50 60L100 70M136 72L190 66"/></g>
  </svg>`;

function mount(field: HTMLElement, signal: AbortSignal): void {
  let queue: Egg[] = [];
  let showHint = () => {};

  const coop = el('div', 'coop');
  const nestBox = el('div', 'nest', `<span class="nest-front">${nest}</span>`);
  const family = el('div', 'family');
  coop.append(nestBox, family);
  field.prepend(coop);

  /** 生まれる前は影だけを並べて、あと何匹かが分かるようにする。 */
  const regroup = () => {
    queue = shuffle(eggs);
    family.innerHTML = queue.map(({ animal }) => drawAnimal(animalNamed(animal))).join('');
  };

  const layEgg = () => {
    if (queue.length === 0) regroup();
    const order = eggs.length - queue.length;
    const egg = queue.shift()!;
    const animal = animalNamed(egg.animal);
    let touches = 0;
    const node = button('egg', 'たまご', `<span class="egg-whole">${drawEgg(egg)}</span>`);

    const hatch = () => {
      node.setAttribute('aria-label', animal.name);
      node.innerHTML = `
        <span class="egg-baby">${drawAnimal(animal, { className: 'is-happy is-open' })}</span>
        <span class="egg-bottom">${drawShellBottom(egg)}</span>
        <span class="egg-top">${drawShellTop(egg)}</span>`;
      node.classList.add('is-hatched');
      sound.cheer();
      burst(field, centerOf(node), egg.spots);
      say(`${animal.name}が うまれた`);
      floatWord(field, { x: centerOf(node).x, y: node.getBoundingClientRect().top }, animal.name);
      const last = queue.length === 0;
      after(1700, signal, () => {
        sayNext(animal.cry);
        const member = family.children[order]!;
        member.classList.add('is-born');
        replay(member, 'is-jumping');
        sound.note(order + 1);
        if (!last) return;
        celebrate(field);
        sayNext('みんな うまれた');
      });
      after(last ? 5600 : 3800, signal, () => {
        node.remove();
        layEgg();
      });
    };

    onTouch(node, signal, () => {
      if (node.classList.contains('is-hatched')) {
        sound.boing();
        say(animal.cry);
        replay(node.querySelector('.animal')!, 'is-jumping');
        return;
      }
      touches += 1;
      if (touches === TOUCHES) {
        hatch();
        return;
      }
      const knock = KNOCKS[touches - 1]!;
      sound.crack();
      say(knock);
      const { left, width, top } = node.getBoundingClientRect();
      floatWord(field, { x: left + width / 2, y: top }, knock);
      node.firstElementChild!.innerHTML = drawEgg(egg, touches);
      replay(node.firstElementChild!, 'is-wiggling');
    });

    nestBox.prepend(node);
    showHint = () => {
      if (!node.classList.contains('is-hatched')) replay(node.firstElementChild!, 'is-wiggling');
    };
  };

  layEgg();
  sayNext('とんとん してね');
  whenIdle(field, 5000, signal, () => showHint());
}

export const hatchingGame: Game = {
  id: 'hatching',
  title: 'たまご',
  color: '#ffc98a',
  textColor: INK,
  icon: drawEgg({ animal: 'ひよこ', shell: '#fffaf0', spots: '#ff86ae' }, 2),
  mount,
};
