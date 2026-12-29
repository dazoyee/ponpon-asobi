import { animalNamed, animals, drawAnimal, type Animal } from '../art/animals';
import { colors, type NamedColor } from '../art/colors';
import { drawWagon } from '../art/vehicles';
import { button, centerOf, el, replay } from '../lib/dom';
import { draggable, glideTo } from '../lib/drag';
import { celebrate, floatWord } from '../lib/effects';
import { onTouch } from '../lib/press';
import { pickOther, sample } from '../lib/random';
import { sound } from '../lib/sound';
import { after, whenIdle } from '../lib/time';
import { say, sayNext } from '../lib/voice';
import { INK, type Game } from './game';

const WAGONS = 3;
const RIDE_MS = 5600;
const CLATTER_MS = 520;
const paints = [colors.red, colors.blue, colors.green, colors.orange];

const tree = (x: number, y: number) =>
  `<path d="M${x} ${y}v-22" stroke="#8a5a35" stroke-width="7"/><circle cx="${x}" cy="${y - 34}" r="19" fill="#3f9a57"/>`;
const house = (x: number, y: number, roof: string) =>
  `<path d="M${x} ${y}v-28h40v28Z" fill="#fff6e6"/><path d="M${x - 7} ${y - 26}L${x + 20} ${y - 50}L${x + 47} ${y - 26}Z" fill="${roof}"/><rect x="${x + 14}" y="${y - 17}" width="12" height="17" fill="#8a5a35"/>`;
/** 左右の端がつながる絵。並べて流すと、景色が続いて見える。 */
const hills = `
  <svg viewBox="0 0 480 170" aria-hidden="true">
    <g fill="#a9dc8f"><ellipse cx="0" cy="150" rx="120" ry="90"/><ellipse cx="240" cy="160" rx="150" ry="110"/><ellipse cx="480" cy="150" rx="120" ry="90"/></g>
    <path d="M0 128Q120 92 240 128T480 128V170H0Z" fill="#8ccb72"/>
    ${tree(60, 128)}${house(150, 126, '#f2694f')}${tree(228, 136)}${tree(300, 146)}${house(362, 142, '#4a7fd6')}${tree(440, 138)}
  </svg>`;

const clouds = `
  <svg class="clouds" viewBox="0 0 280 130" aria-hidden="true">
    <circle cx="236" cy="42" r="27" fill="#ffd94d"/>
    <g fill="#ffffff"><circle cx="40" cy="42" r="19"/><circle cx="66" cy="31" r="25"/><circle cx="94" cy="43" r="19"/><rect x="22" y="38" width="90" height="24" rx="12"/><circle cx="172" cy="100" r="14"/><circle cx="192" cy="92" r="19"/><circle cx="213" cy="101" r="14"/><rect x="159" y="97" width="67" height="18" rx="9"/></g>
  </svg>`;

function mount(field: HTMLElement, signal: AbortSignal): void {
  let riders: Animal[] = [];
  let paint: NamedColor | undefined;
  let round = 0;
  let showHint = () => {};

  const railway = el(
    'div',
    'railway',
    `<div class="sky">${clouds}<div class="hills">${hills.repeat(4)}</div></div><div class="track"></div><div class="platform"></div>`,
  );
  const sky = railway.querySelector<HTMLElement>('.sky')!;
  const platform = railway.querySelector<HTMLElement>('.platform')!;
  field.prepend(railway);

  const start = async () => {
    const color = (paint = pickOther(paints, paint));
    const waiting = sample(
      animals.filter((animal) => !riders.includes(animal)),
      WAGONS,
    );
    riders = waiting;
    let boarding = 0;
    let seated = 0;

    const train = button('train', `${color.name}の でんしゃ`, '');
    const seats = Array.from({ length: WAGONS }, (_, i) => {
      const wagon = el('span', 'wagon', drawWagon(color.fill, i === WAGONS - 1));
      const seat = el('span', 'seat');
      wagon.append(seat);
      train.append(wagon);
      return seat;
    });
    onTouch(train, signal, (at) => {
      sound.whistle();
      say('ぷっぷー');
      floatWord(field, at, 'ぷっぷー');
    });
    sky.append(train);

    const leave = async () => {
      await train
        .animate([{ translate: '0' }, { translate: '110vw' }], { duration: 1200, easing: 'ease-in', fill: 'forwards' })
        .finished.catch(() => {});
      train.remove();
      if (signal.aborted) return;
      round += 1;
      void start();
    };

    const arrive = () => {
      railway.classList.remove('is-running');
      say('とうちゃく');
      celebrate(field);
      for (const seat of seats) replay(seat.firstElementChild!, 'is-jumping');
      after(2600, signal, () => void leave());
    };

    const depart = () => {
      railway.classList.add('is-running');
      sound.whistle();
      say('しゅっぱつ、しんこう');
      sayNext('がたん、ごとん。がたん、ごとん');
      for (let ms = 700; ms < RIDE_MS; ms += CLATTER_MS) after(ms, signal, () => sound.clatter());
      after(RIDE_MS, signal, arrive);
    };

    const board = async (animal: Animal, node: HTMLElement) => {
      node.classList.add('locked');
      const seat = seats[WAGONS - 1 - boarding]!;
      boarding += 1;
      sound.note(boarding * 2 - 2);
      say(animal.name);
      await glideTo(node, centerOf(seat), seat.clientWidth / node.clientWidth, 420);
      if (signal.aborted) return;
      seat.innerHTML = drawAnimal(animal, { className: 'is-happy' });
      node.classList.add('is-aboard');
      seated += 1;
      if (seated === WAGONS) after(500, signal, depart);
    };

    if (round > 0) {
      await train
        .animate([{ translate: '-110vw' }, { translate: '0' }], { duration: 1100, easing: 'ease-out' })
        .finished.catch(() => {});
      if (signal.aborted) return;
    }

    const passengers = waiting.map((animal) => {
      const node = button('passenger', animal.name, drawAnimal(animal));
      draggable(node, {
        signal,
        onGrab: () => sound.grab(),
        onTap: () => void board(animal, node),
        onDrop: (center) => {
          // 電車のどこに運んでも乗れる。
          if (center.y < train.getBoundingClientRect().bottom + node.clientHeight * 0.3) {
            void board(animal, node);
            return true;
          }
          say(animal.name);
          return false;
        },
      });
      replay(node.firstElementChild!, 'is-jumping');
      return node;
    });
    platform.replaceChildren(...passengers);

    showHint = () => {
      const next = passengers.find((node) => !node.classList.contains('locked'));
      if (next) replay(next.firstElementChild!, 'is-wiggling');
    };
  };

  void start();
  sayNext('のせてね');
  whenIdle(field, 5000, signal, () => showHint());
}

export const trainGame: Game = {
  id: 'train',
  title: 'でんしゃ',
  color: '#9fdcf5',
  textColor: INK,
  icon: `<span class="icon-train"><span>${drawWagon(colors.red.fill, true)}${drawAnimal(animalNamed('いぬ'), { className: 'is-happy' })}</span></span>`,
  mount,
};
