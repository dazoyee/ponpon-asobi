import { animalNamed, animals, drawAnimal, type Animal } from '../art/animals';
import { button, centerOf, replay } from '../lib/dom';
import { burst, floatWord } from '../lib/effects';
import { onTouch } from '../lib/press';
import { pickOther } from '../lib/random';
import { sound } from '../lib/sound';
import { after } from '../lib/time';
import { say, sayNext } from '../lib/voice';
import { INK, type Game } from './game';

function mount(field: HTMLElement, signal: AbortSignal): void {
  let animal: Animal | undefined;
  let hiding = false;
  const theater = button('theater', 'いないいないばあ', '');
  const drawing = () => theater.querySelector('.animal')!;
  const caption = (text: string) => {
    theater.querySelector('b')!.textContent = text;
  };

  const hide = () => {
    animal = pickOther(animals, animal);
    theater.innerHTML = `${drawAnimal(animal, { paws: true, className: 'is-hiding' })}<b>いないいない</b>`;
    hiding = true;
    sayNext('いないいない');
  };

  const reveal = (shown: Animal) => {
    hiding = false;
    drawing().classList.remove('is-hiding');
    drawing().classList.add('is-happy', 'is-open');
    replay(drawing(), 'is-jumping');
    caption('ばあ！');
    burst(field, centerOf(drawing()), '#ffc933');
    sound.cheer();
    say('ばあ！');
    after(1300, signal, () => {
      caption(shown.name);
      sayNext(shown.name);
    });
    after(3600, signal, hide);
  };

  onTouch(theater, signal, (at) => {
    if (hiding && animal) {
      reveal(animal);
      return;
    }
    sound.boing();
    replay(drawing(), 'is-jumping');
    floatWord(field, at, 'ばあ');
  });

  field.prepend(theater);
  hide();
}

export const peekabooGame: Game = {
  id: 'peekaboo',
  title: 'ばあ',
  color: '#a98be8',
  textColor: INK,
  icon: drawAnimal(animalNamed('うさぎ'), { paws: true, className: 'is-hiding' }),
  endless: true,
  mount,
};
