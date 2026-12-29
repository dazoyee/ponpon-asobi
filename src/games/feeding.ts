import { animalNamed, drawAnimal, type Animal } from '../art/animals';
import { drawFood, foodNamed, foods, type Food } from '../art/foods';
import { button, distance, el, replay, type Point } from '../lib/dom';
import { draggable, glideTo } from '../lib/drag';
import { celebrate, floatWord } from '../lib/effects';
import { pickOther, sample } from '../lib/random';
import { sound } from '../lib/sound';
import { after, whenIdle } from '../lib/time';
import { say, sayNext } from '../lib/voice';
import { INK, type Game } from './game';

const FOODS_PER_GUEST = 3;
/** 動物の大きさに対する、口に届いたとみなす距離。 */
const REACH = 0.5;
const guests = ['うさぎ', 'くま', 'かえる', 'ぶた', 'いぬ', 'うし', 'ひよこ'].map(animalNamed);

function mount(field: HTMLElement, signal: AbortSignal): void {
  let guest: Animal | undefined;
  let menu: Food[] = [];
  let showHint = () => {};

  const start = () => {
    guest = pickOther(guests, guest);
    menu = sample(
      foods.filter((food) => !menu.includes(food)),
      FOODS_PER_GUEST,
    );
    const { mouth, name } = guest;
    let eaten = 0;
    let settle = () => {};
    const table = el('div', 'table');
    const seat = el('div', 'guest', drawAnimal(guest));
    const tray = el('div', 'tray');
    const drawing = seat.querySelector('.animal')!;

    const mouthPoint = (): Point => {
      const rect = seat.getBoundingClientRect();
      return { x: rect.left + (rect.width * mouth.x) / 120, y: rect.top + (rect.height * mouth.y) / 120 };
    };

    const finishMeal = () => {
      sayNext('ごちそうさま');
      after(1500, signal, () => {
        celebrate(field);
        replay(drawing, 'is-jumping');
      });
      after(4000, signal, () => {
        table.remove();
        start();
      });
    };

    const eat = async (food: Food, node: HTMLElement) => {
      node.classList.add('locked');
      settle();
      drawing.classList.remove('is-chewing');
      drawing.classList.add('is-open');
      await glideTo(node, mouthPoint(), 0.15, 380);
      if (signal.aborted) return;
      node.classList.add('is-eaten');
      eaten += 1;
      const full = eaten === FOODS_PER_GUEST;
      drawing.classList.remove('is-open');
      drawing.classList.add('is-happy', 'is-chewing');
      sound.munch();
      say(`${food.name}、もぐもぐ`);
      const { left, width, top } = seat.getBoundingClientRect();
      floatWord(field, { x: left + width / 2, y: top }, 'もぐもぐ');
      settle = after(1300, signal, () => {
        drawing.classList.remove('is-chewing');
        if (!full) drawing.classList.remove('is-happy');
      });
      if (full) finishMeal();
    };

    const servings = menu.map((food) => {
      const node = button('serving', food.name, drawFood(food));
      draggable(node, {
        signal,
        onGrab: () => {
          sound.grab();
          drawing.classList.add('is-open');
        },
        // 引っぱる操作がまだ難しい子でも遊べるように、触るだけでも口へ運ぶ。
        onTap: () => void eat(food, node),
        onDrop: (center) => {
          if (distance(center, mouthPoint()) < seat.clientWidth * REACH) {
            void eat(food, node);
            return true;
          }
          drawing.classList.remove('is-open');
          say(food.name);
          return false;
        },
      });
      return node;
    });

    tray.append(...servings);
    table.append(seat, tray);
    field.prepend(table);
    sayNext(`${name}さん、どうぞ`);
    showHint = () => {
      const left = servings.find((node) => !node.classList.contains('locked'));
      if (!left) return;
      replay(left.firstElementChild!, 'is-wiggling');
      drawing.classList.add('is-open');
      after(900, signal, () => drawing.classList.remove('is-open'));
    };
  };

  start();
  whenIdle(field, 5000, signal, () => showHint());
}

export const feedingGame: Game = {
  id: 'feeding',
  title: 'ごはん',
  color: '#ff9f45',
  textColor: INK,
  icon: `<span class="icon-feeding">${drawAnimal(animalNamed('くま'), { className: 'is-open' })}${drawFood(foodNamed('おにぎり'))}</span>`,
  mount,
};
