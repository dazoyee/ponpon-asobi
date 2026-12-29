import { centerOf, type Point } from './dom';

export function onKeyboardClick(node: HTMLElement, signal: AbortSignal, run: () => void): void {
  // 指やマウスの click は detail が 1 以上になる。0 はキーボードと支援技術による操作。
  node.addEventListener('click', (event) => event.detail === 0 && run(), { signal });
}

/** 触れた瞬間に反応する。幼児は指を離すのが遅く、click では反応が遅れて感じられるため。 */
export function onTouch(node: HTMLElement, signal: AbortSignal, run: (point: Point) => void): void {
  node.addEventListener('pointerdown', (event) => run({ x: event.clientX, y: event.clientY }), { signal });
  onKeyboardClick(node, signal, () => run(centerOf(node)));
}

/** 触れた要素の上で指を離したら反応する。画面を切り替える操作に使う。 */
export function onRelease(node: HTMLElement, signal: AbortSignal, run: (point: Point) => void): void {
  let active: number | null = null;
  node.addEventListener('pointerdown', (event) => (active = event.pointerId), { signal });
  node.addEventListener('pointercancel', () => (active = null), { signal });
  node.addEventListener(
    'pointerup',
    (event) => {
      const started = active === event.pointerId;
      active = null;
      const rect = node.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      if (started && inside) run({ x: event.clientX, y: event.clientY });
    },
    { signal },
  );
  onKeyboardClick(node, signal, () => run(centerOf(node)));
}

/** ms のあいだ押し続けたら反応する。幼児が保護者向けの画面を開くのを防ぐ。 */
export function onHold(node: HTMLElement, ms: number, signal: AbortSignal, run: () => void): void {
  let timer = 0;
  const stop = () => {
    clearTimeout(timer);
    node.classList.remove('is-holding');
  };
  node.style.setProperty('--hold', `${ms}ms`);
  node.addEventListener(
    'pointerdown',
    () => {
      stop();
      node.classList.add('is-holding');
      timer = window.setTimeout(() => {
        stop();
        run();
      }, ms);
    },
    { signal },
  );
  for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) {
    node.addEventListener(type, stop, { signal });
  }
  onKeyboardClick(node, signal, run);
}
