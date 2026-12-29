import { el, type Point } from './dom';
import { randomBetween } from './random';
import { sound } from './sound';

const PAPER = ['#ef5b45', '#ffc933', '#4aa8e8', '#6cbf5a', '#ffffff', '#8f6fd6'];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function fly(field: HTMLElement, node: HTMLElement, frames: Keyframe[], ms: number, easing = 'ease-out'): void {
  field.append(node);
  node.animate(frames, { duration: ms, easing, fill: 'forwards' }).finished.then(
    () => node.remove(),
    () => node.remove(),
  );
}

/** 触れた場所に広がる輪。何もない所を触っても反応を返す。 */
export function ripple(field: HTMLElement, at: Point): void {
  const node = el('i', 'ripple');
  node.style.left = `${at.x}px`;
  node.style.top = `${at.y}px`;
  fly(field, node, [{ scale: 0.2, opacity: 0.8 }, { scale: 1, opacity: 0 }], 450);
}

export function burst(field: HTMLElement, at: Point, color: string): void {
  const count = calm.matches ? 4 : 10;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const reach = randomBetween(60, 110);
    const node = el('i', 'scrap');
    node.style.left = `${at.x}px`;
    node.style.top = `${at.y}px`;
    node.style.background = i % 3 === 0 ? '#ffffff' : color;
    fly(
      field,
      node,
      [
        { translate: '0 0', scale: 1.2, opacity: 1 },
        { translate: `${Math.cos(angle) * reach}px ${Math.sin(angle) * reach}px`, scale: 0.4, opacity: 0 },
      ],
      520,
    );
  }
}

/** できたときの紙ふぶき。 */
export function celebrate(field: HTMLElement): void {
  sound.cheer();
  const count = calm.matches ? 8 : 36;
  for (let i = 0; i < count; i++) {
    const node = el('i', i % 2 ? 'scrap' : 'scrap scrap-square');
    node.style.left = `${randomBetween(0, 100)}%`;
    node.style.top = '-24px';
    node.style.background = PAPER[i % PAPER.length]!;
    fly(
      field,
      node,
      [
        { translate: '0 0', rotate: '0deg' },
        {
          translate: `${randomBetween(-60, 60)}px ${field.clientHeight + 60}px`,
          rotate: `${randomBetween(-540, 540)}deg`,
        },
      ],
      randomBetween(1300, 2300),
      'cubic-bezier(.3,.2,.7,1)',
    );
  }
}

/** 触れた物の名前をかなで浮かべる。画面の端で切れないように寄せる。 */
export function floatWord(field: HTMLElement, at: Point, word: string): void {
  const node = el('b', 'float-word');
  node.textContent = word;
  field.append(node);
  const half = node.offsetWidth / 2 + 8;
  node.style.left = `${Math.max(half, Math.min(field.clientWidth - half, at.x))}px`;
  node.style.top = `${Math.max(90, at.y)}px`;
  fly(
    field,
    node,
    [
      { translate: '-50% -30%', scale: 0.5, opacity: 0 },
      { translate: '-50% -70%', scale: 1.1, opacity: 1, offset: 0.2 },
      { translate: '-50% -80%', scale: 1, opacity: 1, offset: 0.7 },
      { translate: '-50% -120%', scale: 1, opacity: 0 },
    ],
    1300,
  );
}
