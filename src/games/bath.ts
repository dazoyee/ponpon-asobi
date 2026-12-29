import { animalNamed, drawAnimal, type Animal } from '../art/animals';
import { button, centerOf, distance, el, replay, type Point } from '../lib/dom';
import { bubble, celebrate, floatWord, sparkle, waterDrop } from '../lib/effects';
import { onKeyboardClick } from '../lib/press';
import { pickOther, randomBetween } from '../lib/random';
import { sound } from '../lib/sound';
import { TAP_TRAVEL, trackStroke } from '../lib/stroke';
import { after, everyFrame, whenIdle } from '../lib/time';
import { say, sayNext } from '../lib/voice';
import { INK, type Game } from './game';

/** よごれ 1 つが消えるまでにこする長さ。触るだけなら 2 回で消える。 */
const RUB_PX = TAP_TRAVEL * 2;
const FOAM_EVERY_PX = 40;
const FOAM_LIMIT = 40;
/** 動物の大きさに対する、スポンジが届く距離。 */
const SPONGE_REACH = 0.24;
const SHOWER_REACH = 0.3;
const POUR_INTERVAL = 0.07;

/** 動物の絵に対するよごれの位置（%）。 */
const STAINS: readonly Point[] = [
  { x: 28, y: 34 },
  { x: 70, y: 30 },
  { x: 20, y: 60 },
  { x: 81, y: 58 },
  { x: 48, y: 76 },
];
const guests = ['くま', 'ぶた', 'いぬ', 'ぞう', 'うさぎ', 'らいおん', 'ひよこ', 'ぺんぎん'].map(animalNamed);

const stain =
  '<svg viewBox="0 0 60 50" aria-hidden="true"><path d="M10 26C4 14 18 4 28 10C36 0 54 6 51 20C62 28 52 44 40 40C32 50 16 48 16 38C6 38 4 32 10 26Z" fill="#5b3d28"/><circle cx="24" cy="20" r="4" fill="#7d583c"/></svg>';

const tub = `
  <svg viewBox="0 0 300 130" aria-hidden="true">
    <path d="M22 26H278L262 96Q258 116 236 116H64Q42 116 38 96Z" fill="#ffffff"/>
    <path d="M34 78H266L262 96Q258 116 236 116H64Q42 116 38 96Z" fill="#d9ecf7"/>
    <g fill="#e6b23c"><circle cx="72" cy="120" r="9"/><circle cx="228" cy="120" r="9"/></g>
    <rect x="6" y="12" width="288" height="26" rx="13" fill="#ffffff" stroke="#c6dfee" stroke-width="4"/>
  </svg>`;

const sponge =
  '<svg viewBox="0 0 100 70" aria-hidden="true"><rect x="5" y="8" width="90" height="54" rx="15" fill="#ffd02e"/><rect x="5" y="40" width="90" height="22" rx="11" fill="#4fb04a"/><g fill="#d99a14"><circle cx="28" cy="25" r="5"/><circle cx="52" cy="30" r="4"/><circle cx="73" cy="22" r="6"/></g></svg>';

const shower =
  '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 54V34Q50 12 72 12H96" fill="none" stroke="#8a93ad" stroke-width="13" stroke-linecap="round"/><path d="M14 84Q14 52 50 52Q86 52 86 84Z" fill="#b9c2d8"/><rect x="8" y="80" width="84" height="13" rx="6.5" fill="#8a93ad"/></svg>';

function mount(field: HTMLElement, signal: AbortSignal): void {
  let guest: Animal | undefined;
  let showHint = () => {};
  let pour = (_seconds: number) => {};

  const start = () => {
    guest = pickOther(guests, guest);
    const bathroom = button('bathroom stroke-area', `${guest.name}の おふろ`, '');
    const box = el('span', 'bather-box');
    const bather = el('span', 'bather', drawAnimal(guest));
    const drawing = bather.firstElementChild!;
    const foam = el('span', 'foam');
    const tool = el('span', 'bath-tool', sponge);
    bather.append(foam);
    box.append(bather, el('span', 'tub', tub));
    bathroom.append(box, tool);

    let stains = STAINS.map(({ x, y }) => {
      const node = el('span', 'stain', stain);
      node.style.left = `${x}%`;
      node.style.top = `${y}%`;
      bather.insertBefore(node, foam);
      return { node, rubbed: 0 };
    });
    let phase: 'scrub' | 'rinse' | 'done' = 'scrub';
    let sinceFoam = 0;
    let pouring: Point | null = null;
    let sincePour = 0;

    /** 動物の上に残る泡を足す。 */
    const lather = (at: Point) => {
      if (foam.childElementCount >= FOAM_LIMIT) return;
      const rect = bather.getBoundingClientRect();
      const x = (at.x - rect.left) / rect.width + randomBetween(-0.07, 0.07);
      const y = (at.y - rect.top) / rect.height + randomBetween(-0.07, 0.07);
      if (Math.hypot(x - 0.5, y - 0.52) > 0.46) return;
      const node = el('i', 'suds');
      node.style.left = `${x * 100}%`;
      node.style.top = `${y * 100}%`;
      node.style.scale = String(randomBetween(0.6, 1.25));
      foam.append(node);
    };

    const finish = () => {
      phase = 'done';
      pouring = null;
      drawing.classList.add('is-happy', 'is-open');
      say('さっぱり');
      floatWord(field, { x: centerOf(bather).x, y: bather.getBoundingClientRect().top }, 'さっぱり');
      for (const [i, { x, y }] of STAINS.entries()) {
        after(i * 120, signal, () => {
          const rect = bather.getBoundingClientRect();
          sparkle(field, { x: rect.left + (rect.width * x) / 100, y: rect.top + (rect.height * y) / 100 });
        });
      }
      after(700, signal, () => {
        celebrate(field);
        replay(drawing, 'is-jumping');
      });
      after(4000, signal, () => {
        bathroom.remove();
        start();
      });
    };

    const beginRinse = () => {
      phase = 'rinse';
      tool.innerHTML = shower;
      tool.classList.add('is-shower');
      sound.sparkle();
      say('しゃわーで ながそう');
    };

    const rinse = (at: Point) => {
      waterDrop(field, at);
      waterDrop(field, at);
      const reach = bather.clientWidth * SHOWER_REACH;
      // 水は下へ流れるので、指より下にある泡も流す。
      const washed = [...foam.children].filter((suds) => {
        const center = centerOf(suds);
        return Math.abs(center.x - at.x) < reach && center.y > at.y - reach;
      });
      // 動物から離れた所に水をかけても、少しずつ流れるようにする。
      for (const suds of (washed.length > 0 ? washed : [...foam.children]).slice(0, 3)) suds.remove();
      if (foam.childElementCount === 0) finish();
    };

    const scrub = (at: Point, travelled: number) => {
      sinceFoam += travelled;
      if (sinceFoam >= FOAM_EVERY_PX) {
        sinceFoam = 0;
        lather(at);
        bubble(field, at);
        sound.scrub();
      }
      const reach = bather.clientWidth * SPONGE_REACH;
      let near = stains.filter(({ node }) => distance(centerOf(node), at) < reach);
      // 動物から外れた所を触っただけでも、よごれが 1 つ薄くなる。
      if (near.length === 0 && travelled === TAP_TRAVEL) near = stains.slice(0, 1);
      for (const target of near) {
        target.rubbed += travelled;
        target.node.style.opacity = String(Math.max(0.15, 1 - (target.rubbed / RUB_PX) * 0.85));
        if (target.rubbed < RUB_PX) continue;
        const center = centerOf(target.node);
        for (let i = 0; i < 5; i++) lather(center);
        target.node.remove();
        stains = stains.filter((other) => other !== target);
        sound.pop();
        say('あわあわ');
      }
      if (stains.length === 0) beginRinse();
    };

    const use = (at: Point, travelled: number) => {
      tool.classList.add('is-held');
      tool.style.left = `${at.x}px`;
      tool.style.top = `${at.y}px`;
      if (phase === 'scrub') scrub(at, travelled);
      else if (phase === 'rinse') {
        if (!pouring) {
          sound.splash();
          rinse(at);
        }
        if (phase === 'rinse') pouring = at;
      }
    };

    // 指を動かさずに押さえているあいだも、水を出し続ける。
    pour = (seconds) => {
      if (!pouring) return;
      sincePour += seconds;
      if (sincePour < POUR_INTERVAL) return;
      sincePour = 0;
      if (Math.random() < 0.35) sound.splash();
      rinse(pouring);
    };

    trackStroke(bathroom, { signal, onMove: use, onEnd: () => (pouring = null) });
    onKeyboardClick(bathroom, signal, () => {
      use(centerOf(stains[0]?.node ?? foam.firstElementChild ?? bather), TAP_TRAVEL);
      pouring = null;
    });

    field.prepend(bathroom);
    sayNext('あわあわ、ごしごし');
    showHint = () => {
      replay(tool.firstElementChild!, 'is-wiggling');
      for (const { node } of stains) replay(node.firstElementChild!, 'is-calling');
    };
  };

  start();
  everyFrame(signal, (seconds) => pour(seconds));
  whenIdle(field, 5000, signal, () => showHint());
}

export const bathGame: Game = {
  id: 'bath',
  title: 'おふろ',
  color: '#5cc8c4',
  textColor: INK,
  icon: `<span class="icon-bath">${drawAnimal(animalNamed('ぶた'), { className: 'is-happy' })}${tub}</span>`,
  mount,
};
