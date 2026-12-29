import { animalNamed, animals, drawAnimal, type Animal } from '../art/animals';
import { button, centerOf, el, replay } from '../lib/dom';
import { burst, celebrate, floatWord } from '../lib/effects';
import { onTouch } from '../lib/press';
import { sample, shuffle } from '../lib/random';
import { sound } from '../lib/sound';
import { after, whenIdle } from '../lib/time';
import { say, sayNext } from '../lib/voice';
import { INK, type Game } from './game';

const SPOTS = 6;
const HIDDEN = 3;

const drawBush = (leaf: string, dots: string) => `
  <svg class="bush" viewBox="0 0 160 100" aria-hidden="true">
    <g fill="${leaf}"><circle cx="34" cy="62" r="32"/><circle cx="80" cy="46" r="40"/><circle cx="126" cy="62" r="32"/><rect x="6" y="58" width="148" height="40" rx="20"/></g>
    <g fill="${dots}"><circle cx="38" cy="54" r="7"/><circle cx="80" cy="34" r="7"/><circle cx="118" cy="50" r="7"/><circle cx="62" cy="74" r="7"/><circle cx="102" cy="78" r="7"/></g>
  </svg>`;
const bushes = [
  drawBush('#3f9a57', '#ff86ae'),
  drawBush('#2f8a6b', '#ffd02e'),
  drawBush('#4aa54a', '#ffffff'),
];

const butterfly = `
  <svg viewBox="0 0 80 60" aria-hidden="true">
    <g fill="#ff8f2b"><ellipse cx="22" cy="22" rx="19" ry="17"/><ellipse cx="58" cy="22" rx="19" ry="17"/></g>
    <g fill="#ffd02e"><ellipse cx="26" cy="44" rx="13" ry="12"/><ellipse cx="54" cy="44" rx="13" ry="12"/></g>
    <path d="M40 14V50M40 14Q34 4 28 4M40 14Q46 4 52 4" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  </svg>`;

function mount(field: HTMLElement, signal: AbortSignal): void {
  let hidden: Animal[] = [];
  let showHint = () => {};

  const start = () => {
    hidden = sample(
      animals.filter((animal) => !hidden.includes(animal)),
      HIDDEN,
    );
    const meadow = el('div', 'meadow');
    const wanted = el('div', 'wanted', hidden.map((animal) => drawAnimal(animal)).join(''));
    const thicket = el('div', 'thicket');
    const waiting = new Set<HTMLElement>();
    const places = shuffle([...hidden, ...Array.from({ length: SPOTS - HIDDEN }, () => null)]);

    const reveal = (animal: Animal, spot: HTMLElement) => {
      waiting.delete(spot);
      spot.classList.add('is-found');
      spot.querySelector('.animal')!.classList.add('is-happy', 'is-open');
      wanted.children[hidden.indexOf(animal)]!.classList.add('is-found');
      const at = centerOf(spot);
      burst(field, at, '#ffc933');
      // 顔を隠さないよう、草むらの上に名前を出す。
      floatWord(field, centerOf(spot.querySelector('.bush')!), animal.name);
      sound.note((HIDDEN - waiting.size) * 2);
      say(`${animal.name}、みーつけた`);
      if (waiting.size > 0) return;
      after(1500, signal, () => {
        celebrate(field);
        sayNext('みんな みつけた');
        for (const found of thicket.querySelectorAll('.is-found .animal')) replay(found, 'is-jumping');
      });
      after(5200, signal, () => {
        meadow.remove();
        start();
      });
    };

    places.forEach((animal, i) => {
      const spot = button(
        'spot',
        'くさむら',
        `<span class="hider">${animal ? drawAnimal(animal) : butterfly}</span>${bushes[i % bushes.length]!}`,
      );
      if (animal) waiting.add(spot);
      else spot.classList.add('is-empty');
      const bush = spot.querySelector('.bush')!;
      onTouch(spot, signal, () => {
        sound.rustle();
        replay(bush, 'is-wiggling');
        if (animal && waiting.has(spot)) reveal(animal, spot);
        else if (animal) {
          say(animal.name);
          replay(spot.querySelector('.animal')!, 'is-jumping');
        } else {
          // いない草むらでも、ちょうちょが飛び出して楽しめるようにする。
          say('ちょうちょ');
          replay(spot, 'is-fluttering');
        }
      });
      thicket.append(spot);
    });

    meadow.append(wanted, thicket);
    field.prepend(meadow);
    sayNext('どこに いるかな');
    showHint = () => {
      const [next] = waiting;
      if (next) replay(next, 'is-peeking');
    };
  };

  start();
  whenIdle(field, 5000, signal, () => showHint());
}

export const hidingGame: Game = {
  id: 'hiding',
  title: 'かくれんぼ',
  color: '#d3e56f',
  textColor: INK,
  icon: `<span class="icon-hiding">${drawAnimal(animalNamed('ねこ'))}${bushes[0]!}</span>`,
  mount,
};
