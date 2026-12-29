import { animalNamed, drawAnimal } from '../art/animals';
import { button, centerOf, distance, el, replay, type Point } from '../lib/dom';
import { bubble, celebrate, floatWord, sparkle } from '../lib/effects';
import { onKeyboardClick } from '../lib/press';
import { pickOther, sample } from '../lib/random';
import { sound } from '../lib/sound';
import { TAP_TRAVEL, trackStroke } from '../lib/stroke';
import { after, whenIdle } from '../lib/time';
import { say, sayNext } from '../lib/voice';
import { INK, type Game } from './game';

const GERMS = 5;
/** ばいきん 1 匹が消えるまでにこする長さ。触るだけなら 2 回で消える。 */
const RUB_PX = TAP_TRAVEL * 2;
/** 歯の大きさに対する、歯ブラシが届く距離。 */
const REACH = 1.1;
const BUBBLE_EVERY_PX = 45;

const patients = [
  { animal: animalNamed('くま'), skin: '#9a6240' },
  { animal: animalNamed('らいおん'), skin: '#ffcf6b' },
  { animal: animalNamed('いぬ'), skin: '#f6c98f' },
  { animal: animalNamed('かえる'), skin: '#5cb85a' },
  { animal: animalNamed('ねこ'), skin: '#f79a3b' },
  { animal: animalNamed('きょうりゅう'), skin: '#4fb5a4' },
];
type Patient = (typeof patients)[number];

/** 歯の位置（viewBox 0 0 120 160）。 */
const TOOTH = { width: 16, height: 21 };
const teeth: readonly Point[] = [91, 125].flatMap((y) => [26, 43, 61, 78].map((x) => ({ x, y })));

const drawJaw = ({ skin }: Patient) => `
  <svg viewBox="0 0 120 160" aria-hidden="true">
    <rect x="8" y="80" width="104" height="78" rx="36" fill="${skin}"/>
    <rect x="17" y="86" width="86" height="66" rx="27" fill="#7a2036"/>
    <ellipse cx="60" cy="130" rx="25" ry="17" fill="#ff7b8a"/>
    ${teeth
      .map(
        ({ x, y }, i) =>
          `<rect class="tooth" data-tooth="${i}" x="${x}" y="${y}" width="${TOOTH.width}" height="${TOOTH.height}" rx="5"/>`,
      )
      .join('')}
  </svg>`;

const germ = (color: string) => `
  <svg viewBox="0 0 60 60" aria-hidden="true">
    <g stroke="${color}" stroke-width="6" stroke-linecap="round"><path d="M30 6V54M6 30H54M13 13L47 47M47 13L13 47"/></g>
    <circle cx="30" cy="30" r="18" fill="${color}"/>
    <g fill="#ffffff"><circle cx="23" cy="27" r="5.5"/><circle cx="37" cy="27" r="5.5"/></g>
    <g fill="${INK}"><circle cx="24" cy="28" r="2.6"/><circle cx="36" cy="28" r="2.6"/></g>
    <path d="M23 38Q30 33 37 38" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
  </svg>`;

const toothbrush = `
  <svg viewBox="0 0 200 60" aria-hidden="true">
    <path d="M12 30H192" stroke="#e8402f" stroke-width="15" stroke-linecap="round"/>
    <path d="M10 30H52" stroke="#ffffff" stroke-width="15" stroke-linecap="round"/>
    <g fill="#8ed6f2"><rect x="6" y="4" width="11" height="22" rx="3"/><rect x="20" y="4" width="11" height="22" rx="3"/><rect x="34" y="4" width="11" height="22" rx="3"/></g>
  </svg>`;

function mount(field: HTMLElement, signal: AbortSignal): void {
  let patient: Patient | undefined;
  let showHint = () => {};

  const start = () => {
    patient = pickOther(patients, patient);
    const { animal } = patient;
    const clinic = button('clinic stroke-area', `${animal.name}の はみがき`, '');
    const head = el('span', 'patient', `${drawAnimal(animal)}${drawJaw(patient)}`);
    const brush = el('span', 'toothbrush', toothbrush);
    clinic.append(head, brush);
    const face = head.querySelector('.animal')!;

    const germs = sample([...teeth.keys()], GERMS).map((index, i) => {
      const { x, y } = teeth[index]!;
      const node = el('span', 'germ', germ(['#8a55cc', '#4a9e46', '#5a6fd0'][i % 3]!));
      node.style.left = `${((x + TOOTH.width / 2) / 120) * 100}%`;
      node.style.top = `${((y + TOOTH.height / 2) / 160) * 100}%`;
      head.append(node);
      const tooth = head.querySelector(`[data-tooth="${index}"]`)!;
      tooth.classList.add('is-dirty');
      return { node, tooth, rubbed: 0 };
    });
    let left = [...germs];
    let sinceBubble = 0;

    const finish = () => {
      face.classList.add('is-happy');
      say('ぴかぴか');
      floatWord(field, { x: centerOf(head).x, y: head.getBoundingClientRect().top }, 'ぴかぴか');
      head.querySelectorAll('.tooth').forEach((tooth, i) => {
        after(i * 90, signal, () => sparkle(field, centerOf(tooth)));
      });
      after(700, signal, () => {
        celebrate(field);
        replay(head, 'is-jumping');
      });
      after(4000, signal, () => {
        clinic.remove();
        start();
      });
    };

    const rub = (target: (typeof germs)[number], travelled: number) => {
      target.rubbed += travelled;
      target.node.style.scale = String(Math.max(0.35, 1 - (target.rubbed / RUB_PX) * 0.65));
      if (target.rubbed < RUB_PX) return;
      left = left.filter((other) => other !== target);
      target.node.classList.add('is-gone');
      target.tooth.classList.remove('is-dirty');
      sound.pop();
      sparkle(field, centerOf(target.tooth));
      if (left.length === 0) finish();
      else say('ぴかっ');
    };

    const scrub = (at: Point, travelled: number) => {
      brush.classList.add('is-held');
      brush.style.left = `${at.x}px`;
      brush.style.top = `${at.y}px`;
      if (left.length === 0) return;
      sinceBubble += travelled;
      if (sinceBubble >= BUBBLE_EVERY_PX) {
        sinceBubble = 0;
        bubble(field, at);
        sound.scrub();
      }
      const reach = (head.clientWidth * TOOTH.width * REACH) / 120;
      const near = left.filter(({ node }) => distance(centerOf(node), at) < reach);
      if (near.length > 0) near.forEach((target) => rub(target, travelled));
      // 歯から外れた所を触っただけでも、いちばん近いばいきんを少し小さくする。
      else if (travelled === TAP_TRAVEL) rub(nearest(left, at), travelled);
    };

    trackStroke(clinic, { signal, onMove: scrub });
    onKeyboardClick(clinic, signal, () => {
      const [next] = left;
      if (next) scrub(centerOf(next.node), TAP_TRAVEL);
    });

    field.prepend(clinic);
    sayNext('ごしごし してね');
    showHint = () => {
      for (const { node } of left) replay(node.firstElementChild!, 'is-wiggling');
      if (left.length > 0) replay(brush.firstElementChild!, 'is-wiggling');
    };
  };

  start();
  whenIdle(field, 5000, signal, () => showHint());
}

function nearest<T extends { node: Element }>(items: readonly T[], at: Point): T {
  return items.reduce((best, item) =>
    distance(centerOf(item.node), at) < distance(centerOf(best.node), at) ? item : best,
  );
}

export const teethGame: Game = {
  id: 'teeth',
  title: 'はみがき',
  color: '#ffb0c8',
  textColor: INK,
  icon: `
    <svg viewBox="0 0 110 100" aria-hidden="true">
      <path d="M20 30C20 12 40 14 52 20C64 14 84 12 84 32C84 50 76 60 73 80C71 92 61 92 59 80C57 68 47 68 45 80C43 92 33 92 31 80C28 60 20 50 20 30Z" fill="#ffffff"/>
      <g fill="${INK}"><circle cx="42" cy="38" r="4"/><circle cx="62" cy="38" r="4"/></g>
      <path d="M45 48Q52 55 59 48" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
      <g transform="translate(66 62) rotate(-52) scale(.42)">${toothbrush.replace(/<\/?svg[^>]*>/g, '')}</g>
    </svg>`,
  mount,
};
