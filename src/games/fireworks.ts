import { animalNamed, drawAnimal } from '../art/animals';
import { button, centerOf, el, type Point } from '../lib/dom';
import { calm } from '../lib/effects';
import { onKeyboardClick } from '../lib/press';
import { randomBetween, sample } from '../lib/random';
import { sound } from '../lib/sound';
import { TAP_TRAVEL, trackStroke } from '../lib/stroke';
import { after, everyFrame, whenIdle } from '../lib/time';
import { say } from '../lib/voice';
import { PAPER, type Game } from './game';

const RISE_SECONDS = 0.42;
const BLOOM_SECONDS = 1.7;
/**
 * 光の点滅で気分が悪くならないように、開く間隔と同時に開く数を抑える。
 * 画面全体を光らせる演出も使わない（WCAG 2.3.1 は 1 秒に 3 回を超える閃光を避けるよう求めている）。
 */
const BLOOM_INTERVAL = 0.4;
const MAX_BLOOMS = 4;
const MAX_WAITING = 3;
const SPARK_EVERY_PX = 30;
const MAX_SPARKS = 24;
const CHEER_EVERY = 5;

const palette = ['#ff6b5e', '#ffd02e', '#7de07a', '#6cc9ff', '#d59bff', '#ff9fc6', '#ffb35c'];
const watchers = ['くま', 'うさぎ', 'ひよこ'].map(animalNamed);

/** 開いたときの粒の向きと速さ。1 がいちばん外側。 */
type Pattern = readonly Point[];

const circle = (count: number, size: number): Pattern =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return { x: Math.cos(angle) * size, y: Math.sin(angle) * size };
  });
const heart: Pattern = Array.from({ length: 34 }, (_, i) => {
  const t = (i / 34) * Math.PI * 2;
  return {
    x: (16 * Math.sin(t) ** 3) / 17,
    y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17,
  };
});
const star: Pattern = Array.from({ length: 40 }, (_, i) => {
  const corner = (index: number): Point => {
    const angle = (index / 10) * Math.PI * 2 - Math.PI / 2;
    const size = index % 2 ? 0.42 : 1;
    return { x: Math.cos(angle) * size, y: Math.sin(angle) * size };
  };
  const from = corner(Math.floor(i / 4));
  const to = corner(Math.floor(i / 4) + 1);
  const part = (i % 4) / 4;
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
});
const patterns: readonly Pattern[][] = [
  [circle(26, 1), circle(16, 0.58)],
  [circle(18, 1), circle(18, 0.7), circle(10, 0.36)],
  [heart],
  [star, circle(8, 0.2)],
];

interface Rocket {
  from: Point;
  to: Point;
  age: number;
}
interface Bloom {
  at: Point;
  rings: { pattern: Pattern; color: string }[];
  reach: number;
  age: number;
}
interface Spark {
  at: Point;
  go: Point;
  color: string;
  age: number;
}

function mount(field: HTMLElement, signal: AbortSignal): void {
  const sky = button('night stroke-area', 'はなびを うちあげる', '');
  const canvas = el('canvas', 'paper');
  const audience = el('span', 'audience', watchers.map((animal) => drawAnimal(animal)).join(''));
  sky.append(canvas, audience);
  field.prepend(sky);
  const brush = canvas.getContext('2d');
  if (!brush) return;

  let rockets: Rocket[] = [];
  let blooms: Bloom[] = [];
  let sparks: Spark[] = [];
  let sinceBloom = BLOOM_INTERVAL;
  let sinceSpark = 0;
  let count = 0;
  let settle = () => {};

  const fitToScreen = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(field.clientWidth * ratio);
    canvas.height = Math.round(field.clientHeight * ratio);
    brush.scale(ratio, ratio);
    brush.lineCap = 'round';
  };
  fitToScreen();
  addEventListener('resize', fitToScreen, { signal });

  const launch = (to: Point) => {
    sound.launch();
    // 連打で打ち上げ待ちがたまりすぎないようにする。そのあいだも、音と広がる輪で反応を返す。
    if (rockets.length >= MAX_WAITING) return;
    const drift = (to.x - field.clientWidth / 2) * 0.12;
    rockets.push({ from: { x: to.x - drift, y: field.clientHeight + 10 }, to, age: 0 });
  };

  const bloom = ({ to }: Rocket) => {
    const pattern = patterns[count % patterns.length]!;
    const tints = sample(palette, pattern.length);
    blooms.push({
      at: to,
      rings: pattern.map((ring, i) => ({ pattern: ring, color: tints[i]! })),
      reach: Math.min(field.clientWidth, field.clientHeight) * randomBetween(0.3, 0.4) * (calm.matches ? 0.6 : 1),
      age: 0,
    });
    blooms = blooms.slice(-MAX_BLOOMS);
    count += 1;
    sinceBloom = 0;
    sound.boom();
    if (count % CHEER_EVERY === 1) say(count % 2 ? 'どーん' : 'きれいだね');
    settle();
    for (const watcher of audience.children) watcher.classList.add('is-happy', 'is-open');
    settle = after(1100, signal, () => {
      for (const watcher of audience.children) watcher.classList.remove('is-happy', 'is-open');
    });
  };

  /** 同じ色の線をまとめて描く。1 本ずつ描くより軽く、古い端末でも動きが遅くならない。 */
  const streak = (lines: readonly (readonly [Point, Point])[], width: number, color: string, alpha: number) => {
    brush.globalAlpha = Math.max(0, Math.min(1, alpha));
    brush.strokeStyle = color;
    brush.lineWidth = width;
    brush.beginPath();
    for (const [from, to] of lines) {
      brush.moveTo(from.x, from.y);
      brush.lineTo(to.x, to.y);
    }
    brush.stroke();
  };

  const riseAt = ({ from, to, age }: Rocket): Point => {
    const part = Math.min(1, age / RISE_SECONDS);
    const eased = 1 - (1 - part) ** 2;
    return { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased };
  };
  const spreadAt = ({ at, reach }: Bloom, go: Point, age: number): Point => {
    const spread = reach * (1 - Math.exp(-3.6 * age));
    return { x: at.x + go.x * spread, y: at.y + go.y * spread + 34 * age * age };
  };

  everyFrame(signal, (seconds) => {
    sinceBloom += seconds;
    brush.clearRect(0, 0, field.clientWidth, field.clientHeight);

    for (const rocket of rockets) {
      const before = riseAt(rocket);
      rocket.age += seconds;
      const now = riseAt(rocket);
      streak([[{ x: before.x, y: before.y + 16 }, now]], 6, '#ffe9a8', 1);
    }
    const ready = rockets.find((rocket) => rocket.age >= RISE_SECONDS);
    if (ready && sinceBloom >= BLOOM_INTERVAL) {
      rockets = rockets.filter((rocket) => rocket !== ready);
      bloom(ready);
    }

    for (const flower of blooms) {
      flower.age += seconds;
      const alpha = 1.15 - (flower.age / BLOOM_SECONDS) ** 2 * 1.15;
      const tail = Math.max(0, flower.age - 0.15);
      for (const { pattern, color } of flower.rings) {
        const lines = pattern.map((go) => [spreadAt(flower, go, tail), spreadAt(flower, go, flower.age)] as const);
        streak(lines, 7, color, alpha);
      }
    }
    blooms = blooms.filter(({ age }) => age < BLOOM_SECONDS);

    for (const spark of sparks) {
      spark.age += seconds;
      const x = spark.at.x + spark.go.x * spark.age;
      const y = spark.at.y + spark.go.y * spark.age + 120 * spark.age ** 2;
      const tail = { x: x - spark.go.x * 0.03, y: y - spark.go.y * 0.03 };
      streak([[tail, { x, y }]], 5, spark.color, 1 - spark.age / 0.6);
    }
    sparks = sparks.filter(({ age }) => age < 0.6);
  });

  // 触った場所へ打ち上げ、指をすべらせると手持ち花火のような火花を出す。
  trackStroke(sky, {
    signal,
    onMove: (at, travelled) => {
      if (travelled === TAP_TRAVEL) {
        launch(at);
        return;
      }
      sinceSpark += travelled;
      if (sinceSpark < SPARK_EVERY_PX) return;
      sinceSpark = 0;
      const color = palette[Math.floor(Math.random() * palette.length)]!;
      for (let i = 0; i < 3; i++) {
        sparks.push({ at, go: { x: randomBetween(-110, 110), y: randomBetween(-120, 40) }, color, age: 0 });
      }
      sparks = sparks.slice(-MAX_SPARKS);
    },
  });

  const launchSomewhere = () => {
    const middle = centerOf(sky);
    launch({
      x: middle.x + field.clientWidth * randomBetween(-0.25, 0.25),
      y: middle.y - field.clientHeight * randomBetween(0.05, 0.25),
    });
  };
  onKeyboardClick(sky, signal, launchSomewhere);
  after(600, signal, launchSomewhere);
  whenIdle(field, 5000, signal, launchSomewhere);
}

const petals = (count: number, inner: number, outer: number, color: string) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const at = (size: number) => `${(50 + Math.cos(angle) * size).toFixed(1)} ${(50 + Math.sin(angle) * size).toFixed(1)}`;
    return `<path d="M${at(inner)}L${at(outer)}" stroke="${color}" stroke-width="6" stroke-linecap="round"/>`;
  }).join('');

export const fireworksGame: Game = {
  id: 'fireworks',
  title: 'はなび',
  color: '#33246b',
  textColor: PAPER,
  icon: `
    <svg viewBox="0 0 100 100" aria-hidden="true">
      ${petals(12, 34, 46, '#ffd02e')}${petals(12, 20, 28, '#ff86ae')}${petals(6, 7, 12, '#6cc9ff')}
    </svg>`,
  endless: true,
  mount,
};
