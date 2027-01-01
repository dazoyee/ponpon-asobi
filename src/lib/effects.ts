import { el, type Point } from './dom';
import { randomBetween } from './random';
import { sound } from './sound';

const PAPER = ['#ef5b45', '#ffc933', '#4aa8e8', '#6cbf5a', '#ffffff', '#8f6fd6'];
/** 端末の「視差効果を減らす」が入っているか。 */
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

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

/** こすったときに浮かぶ泡。 */
export function bubble(field: HTMLElement, at: Point): void {
  const node = el('i', 'bubble');
  const size = randomBetween(0.6, 1.3);
  node.style.left = `${at.x + randomBetween(-22, 22)}px`;
  node.style.top = `${at.y + randomBetween(-16, 16)}px`;
  fly(
    field,
    node,
    [
      { translate: '0 0', scale: size * 0.4, opacity: 0.95 },
      { translate: `${randomBetween(-24, 24)}px ${randomBetween(-90, -50)}px`, scale: size, opacity: 0 },
    ],
    800,
  );
}

/** きれいになった場所で光る星。 */
export function sparkle(field: HTMLElement, at: Point): void {
  const node = el(
    'i',
    'sparkle',
    '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 0Q22 18 40 20Q22 22 20 40Q18 22 0 20Q18 18 20 0Z" fill="#fff27a" stroke="#ffffff" stroke-width="2"/></svg>',
  );
  node.style.left = `${at.x}px`;
  node.style.top = `${at.y}px`;
  fly(
    field,
    node,
    [
      { scale: 0, rotate: '-40deg', opacity: 1 },
      { scale: 1.2, rotate: '10deg', opacity: 1, offset: 0.4 },
      { scale: 0, rotate: '50deg', opacity: 1 },
    ],
    700,
  );
}

/** 上から落ちる水のつぶ。 */
export function waterDrop(field: HTMLElement, at: Point): void {
  const node = el('i', 'water-drop');
  node.style.left = `${at.x + randomBetween(-46, 46)}px`;
  node.style.top = `${at.y + randomBetween(0, 20)}px`;
  fly(field, node, [{ translate: '0 0', opacity: 0.95 }, { translate: '0 170px', opacity: 0.2 }], 380, 'ease-in');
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

/** できたときの紙ふぶき。遊んだ記録が数えられるように、field に celebrate イベントも送る。 */
export function celebrate(field: HTMLElement): void {
  field.dispatchEvent(new Event('celebrate'));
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
  // 続けて触ったときに文字が重なって読めなくならないよう、同じ場所の前の言葉は消す。
  for (const other of field.querySelectorAll<HTMLElement>('.float-word')) {
    const near =
      Math.abs(other.offsetLeft - node.offsetLeft) < (other.offsetWidth + node.offsetWidth) / 2 &&
      Math.abs(other.offsetTop - node.offsetTop) < node.offsetHeight;
    if (other !== node && near) other.remove();
  }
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
