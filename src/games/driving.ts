import { animals, drawAnimal, type Animal } from '../art/animals';
import { drawVehicle, vehicles, type Vehicle } from '../art/vehicles';
import { button, replay, type Point } from '../lib/dom';
import { celebrate, floatWord, sparkle } from '../lib/effects';
import { onKeyboardClick } from '../lib/press';
import { pickOther } from '../lib/random';
import { followRoute } from '../lib/route';
import { sound } from '../lib/sound';
import { trackStroke } from '../lib/stroke';
import { after, everyFrame, whenIdle } from '../lib/time';
import { say, sayNext } from '../lib/voice';
import { INK, type Game } from './game';

/** 道を細かく分けた点の数。 */
const STEPS = 160;
/** 触るだけのときに、車が自分で進む長さ。5 回触れば家に着く。 */
const TAP_STEPS = 34;
/** これより短い動きは、すべらせたのではなく触っただけとみなす。 */
const SLIDE_PX = 14;
/** すべらせてもこれだけ進まなかったときは、触ったときと同じだけ進める。 */
const ENOUGH_STEPS = 10;
const MAX_STEPS_PER_SECOND = 95;
const STARS_AT = [32, 64, 96, 128];
const ENGINE_INTERVAL_STEPS = 9;

interface Land {
  width: number;
  height: number;
  road: string;
  trees: readonly Point[];
}

/** 道は画面の端から離す。端から指を動かすと、iPhone の「戻る」操作になるため。 */
const PORTRAIT: Land = {
  width: 300,
  height: 480,
  road: 'M62 428H200C262 428 262 312 200 312H104C38 312 38 196 104 196H196C262 196 262 100 200 100',
  trees: [
    { x: 40, y: 372 },
    { x: 268, y: 262 },
    { x: 34, y: 150 },
    { x: 92, y: 74 },
  ],
};
const LANDSCAPE: Land = {
  width: 560,
  height: 250,
  road: 'M56 196H140C216 196 176 66 256 66H296C376 66 336 196 412 196H474',
  trees: [
    { x: 60, y: 96 },
    { x: 276, y: 206 },
    { x: 160, y: 40 },
    { x: 386, y: 60 },
  ],
};

const home = `
  <g><path d="M-34 0V-34H34V0Z" fill="#fff6e6"/><path d="M-46 -30L0 -72L46 -30Z" fill="#e8402f" stroke="#e8402f" stroke-width="6" stroke-linejoin="round"/>
  <rect x="-10" y="-24" width="20" height="24" rx="3" fill="#8a5a35"/><circle cx="0" cy="-44" r="7" fill="#dff3ff"/></g>`;
const tree = ({ x, y }: Point) =>
  `<g transform="translate(${x} ${y})"><path d="M0 18V-4" stroke="#8a5a35" stroke-width="8"/><circle cy="-16" r="21" fill="#3f8f4c"/><circle cx="-6" cy="-22" r="6" fill="#56a862"/></g>`;
const star =
  '<path d="M0 -13L4 -4L13 -3L6 3L8 13L0 8L-8 13L-6 3L-13 -3L-4 -4Z" fill="#fff27a" stroke="#fff27a" stroke-width="4" stroke-linejoin="round"/>';

function sampleRoad({ road, width }: Land, mirrored: boolean): Point[] {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', road);
  const length = path.getTotalLength();
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const { x, y } = path.getPointAtLength((length * i) / STEPS);
    return { x: mirrored ? width - x : x, y };
  });
}

function mount(field: HTMLElement, signal: AbortSignal): void {
  let vehicle: Vehicle | undefined;
  let driver: Animal | undefined;
  let round = 0;
  let tick = (_seconds: number) => {};
  let showHint = () => {};

  const start = () => {
    vehicle = round === 0 ? vehicles[0]! : pickOther(vehicles, vehicle);
    driver = pickOther(animals, driver);
    const { name, voice, sound: call, seat } = vehicle;
    const mirrored = round % 2 === 1;
    const land = field.clientWidth > field.clientHeight ? LANDSCAPE : PORTRAIT;
    const route = sampleRoad(land, mirrored);
    const goal = route[STEPS]!;
    const line = `M${route.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
    const place = ({ x, y }: Point) => ({ x: mirrored ? land.width - x : x, y });

    const town = button('town stroke-area', `${name}を おうちまで はしらせる`, '');
    town.innerHTML = `
      <span class="land" style="--width:${land.width};--height:${land.height}">
        <svg viewBox="0 0 ${land.width} ${land.height}" aria-hidden="true">
          ${land.trees.map((at) => tree(place(at))).join('')}
          <path d="${line}" fill="none" stroke="#6a6480" stroke-width="54" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="${line}" fill="none" stroke="#ffffff" stroke-width="4" stroke-dasharray="14 14" stroke-linecap="round"/>
          <g transform="translate(${goal.x} ${goal.y - 20})">${home}</g>
          ${STARS_AT.map((step) => `<g transform="translate(${route[step]!.x} ${route[step]!.y})"><g class="road-star">${star}</g></g>`).join('')}
        </svg>
        <span class="vehicle"><span class="vehicle-side">
          <span class="driver${seat.behind ? ' is-behind' : ''}" style="left:${(seat.x / 140) * 100}%;top:${seat.y}%;width:${(seat.size / 140) * 100}%">${drawAnimal(driver)}</span>
          ${drawVehicle(vehicle)}
        </span></span>
      </span>`;
    const map = town.querySelector<HTMLElement>('.land')!;
    const car = town.querySelector<HTMLElement>('.vehicle')!;
    const side = town.querySelector<HTMLElement>('.vehicle-side')!;
    const face = town.querySelector('.animal')!;
    const stars = [...town.querySelectorAll<SVGElement>('.road-star')];

    let target = 0;
    let shown = 0;
    let collected = 0;
    let engineAt = 0;
    let facing = mirrored ? -1 : 1;
    let arrived = false;

    const onScreen = (at: Point): Point => {
      const rect = map.getBoundingClientRect();
      return { x: rect.left + (at.x / land.width) * rect.width, y: rect.top + (at.y / land.height) * rect.height };
    };
    const onMap = (at: Point): Point => {
      const rect = map.getBoundingClientRect();
      return { x: ((at.x - rect.left) / rect.width) * land.width, y: ((at.y - rect.top) / rect.height) * land.height };
    };

    const honk = () => {
      sound[call]();
      say(voice);
      floatWord(field, onScreen(route[Math.round(shown)]!), voice);
    };

    const arrive = () => {
      arrived = true;
      face.classList.add('is-happy', 'is-open');
      say('おうちに ついた');
      celebrate(field);
      replay(side, 'is-hopping');
      after(1800, signal, () => sayNext(name));
      after(4200, signal, () => {
        town.remove();
        round += 1;
        start();
      });
    };

    const placeCar = () => {
      const index = Math.min(STEPS, Math.round(shown));
      const at = route[index]!;
      const ahead = route[Math.min(STEPS, index + 3)]!;
      const behind = route[Math.max(0, index - 3)]!;
      const slope = { x: ahead.x - behind.x, y: ahead.y - behind.y };
      // 曲がり角で細かく裏返らないよう、はっきり横へ進んだときだけ向きを変える。
      if (Math.abs(slope.x) > 3) facing = Math.sign(slope.x);
      const tilt = Math.max(-24, Math.min(24, (Math.atan2(slope.y, Math.abs(slope.x)) * 180) / Math.PI));
      car.style.left = `${(at.x / land.width) * 100}%`;
      car.style.top = `${(at.y / land.height) * 100}%`;
      side.style.transform = `scaleX(${facing}) rotate(${tilt}deg)`;
    };

    tick = (seconds) => {
      if (arrived || Math.abs(target - shown) < 0.01) return;
      const limit = MAX_STEPS_PER_SECOND * seconds;
      shown += Math.max(-limit, Math.min(limit, target - shown));
      placeCar();
      if (Math.abs(shown - engineAt) >= ENGINE_INTERVAL_STEPS) {
        engineAt = shown;
        sound.engine();
      }
      while (collected < STARS_AT.length && shown >= STARS_AT[collected]!) {
        stars[collected]!.classList.add('is-taken');
        sparkle(field, onScreen(route[STARS_AT[collected]!]!));
        sound.note(collected * 2);
        collected += 1;
      }
      if (shown >= STEPS - 1.5) arrive();
    };

    const drive = () => {
      target = Math.min(STEPS, Math.max(target, shown) + TAP_STEPS);
    };

    // 指が道から外れても、いちばん近い道の上を走る。どんな触り方でも、触るたびに必ず家へ近づく。
    let slide: { from: number; length: number } | null = null;
    trackStroke(town, {
      signal,
      onMove: (at, travelled) => {
        if (arrived) return;
        if (!slide) {
          slide = { from: target, length: 0 };
          honk();
          return;
        }
        slide.length += travelled;
        if (slide.length > SLIDE_PX) target = followRoute(route, Math.round(target), onMap(at));
      },
      onEnd: () => {
        if (slide && !arrived && target - slide.from < ENOUGH_STEPS) drive();
        slide = null;
      },
    });
    onKeyboardClick(town, signal, () => {
      if (arrived) return;
      honk();
      drive();
    });

    placeCar();
    field.prepend(town);
    sayNext(name);
    showHint = () => {
      if (!arrived) replay(side, 'is-hopping');
    };
  };

  start();
  everyFrame(signal, (seconds) => tick(seconds));
  whenIdle(field, 5000, signal, () => showHint());
}

export const drivingGame: Game = {
  id: 'driving',
  title: 'くるま',
  color: '#86c96b',
  textColor: INK,
  icon: drawVehicle(vehicles[2]!),
  mount,
};
