import { animalNamed, animals, drawAnimal, type Animal } from '../art/animals';
import { button, centerOf, el, replay } from '../lib/dom';
import { celebrate, floatWord } from '../lib/effects';
import { onTouch } from '../lib/press';
import { shuffle } from '../lib/random';
import { sound } from '../lib/sound';
import { after } from '../lib/time';
import { say } from '../lib/voice';
import { INK, type Game } from './game';

const PER_PAGE = 4;

function mount(field: HTMLElement, signal: AbortSignal): void {
  let queue: Animal[] = [];

  /** 全部の動物が順に出るように、山札から配る。足りなくなったら、直前に出ていない動物を足す。 */
  const deal = (shown: readonly Animal[]): Animal[] => {
    if (queue.length < PER_PAGE) {
      const rest = animals.filter((animal) => !queue.includes(animal) && !shown.includes(animal));
      queue = [...queue, ...shuffle(rest)];
    }
    return queue.splice(0, PER_PAGE);
  };

  const showPage = (page: readonly Animal[]) => {
    const met = new Set<Animal>();
    let leaving = false;
    const quilt = el('div', 'quilt');

    for (const animal of page) {
      const patch = button('patch', animal.name, `${drawAnimal(animal)}<b>${animal.name}</b>`);
      patch.style.background = animal.ground;
      const drawing = patch.querySelector('.animal')!;
      let settle = () => {};
      onTouch(patch, signal, () => {
        settle();
        drawing.classList.add('is-open');
        replay(drawing, 'is-jumping');
        settle = after(900, signal, () => drawing.classList.remove('is-open', 'is-jumping'));
        sound.boing();
        say(`${animal.name}、${animal.cry}`);
        const at = centerOf(patch);
        floatWord(field, { x: at.x, y: at.y - patch.clientHeight * 0.22 }, animal.cry);

        met.add(animal);
        if (met.size < page.length || leaving) return;
        leaving = true;
        after(2400, signal, () => {
          celebrate(field);
          quilt.remove();
          showPage(deal(page));
        });
      });
      quilt.append(patch);
    }
    field.prepend(quilt);
  };

  showPage(deal([]));
}

export const animalsGame: Game = {
  id: 'animals',
  title: 'どうぶつ',
  color: '#ffc933',
  textColor: INK,
  icon: drawAnimal(animalNamed('ぞう')),
  mount,
};
