import { centerOf, type Point } from './dom';

const TAP_SLOP = 10;

interface DragOptions {
  signal: AbortSignal;
  onGrab?: () => void;
  /** 受け入れたら true を返す。false なら元の位置へ戻る。 */
  onDrop: (center: Point) => boolean;
  onTap: () => void;
}

/** 動いている途中なら、その時点の見た目の位置を返す。 */
function offsetOf(node: HTMLElement): Point {
  const [x = 0, y = 0] = getComputedStyle(node).translate.split(' ').map(parseFloat);
  return { x: x || 0, y: y || 0 };
}

function moveTo(node: HTMLElement, offset: Point): void {
  node.style.translate = `${offset.x}px ${offset.y}px`;
}

async function animateTo(node: HTMLElement, offset: Point, scale: number, ms: number): Promise<void> {
  const from = { translate: node.style.translate || '0px 0px', scale: node.style.scale || '1' };
  moveTo(node, offset);
  node.style.scale = String(scale);
  const to = { translate: node.style.translate, scale: node.style.scale };
  await node
    .animate([from, to], { duration: ms, easing: 'cubic-bezier(.3,1.3,.5,1)' })
    .finished.catch(() => {});
}

/** 要素の中心を画面上の target へ動かす。 */
export function glideTo(node: HTMLElement, target: Point, scale = 1, ms = 320): Promise<void> {
  const center = centerOf(node);
  const offset = offsetOf(node);
  return animateTo(
    node,
    { x: offset.x + target.x - center.x, y: offset.y + target.y - center.y },
    scale,
    ms,
  );
}

/** locked クラスが付いた要素はつかめない。 */
export function draggable(node: HTMLElement, options: DragOptions): void {
  const { signal, onGrab, onDrop, onTap } = options;
  let pointer: number | null = null;
  let start: Point = { x: 0, y: 0 };
  let origin: Point = { x: 0, y: 0 };
  let moved = false;

  node.addEventListener(
    'pointerdown',
    (event) => {
      if (pointer !== null || node.classList.contains('locked')) return;
      pointer = event.pointerId;
      start = { x: event.clientX, y: event.clientY };
      moved = false;
      // 元の位置へ戻る途中でも、つかんだ場所からそのまま動かせるようにする。
      origin = offsetOf(node);
      for (const animation of node.getAnimations()) animation.cancel();
      moveTo(node, origin);
      node.setPointerCapture(event.pointerId);
      node.classList.add('is-dragging');
      onGrab?.();
    },
    { signal },
  );

  node.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerId !== pointer) return;
      const delta = { x: event.clientX - start.x, y: event.clientY - start.y };
      moved ||= Math.hypot(delta.x, delta.y) > TAP_SLOP;
      if (moved) moveTo(node, { x: origin.x + delta.x, y: origin.y + delta.y });
    },
    { signal },
  );

  const finish = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    node.classList.remove('is-dragging');
    if (!moved) onTap();
    const accepted = node.classList.contains('locked') || (moved && onDrop(centerOf(node)));
    if (!accepted) void animateTo(node, { x: 0, y: 0 }, 1, 320);
  };
  node.addEventListener('pointerup', finish, { signal });
  node.addEventListener('pointercancel', finish, { signal });
  node.addEventListener(
    'click',
    (event) => {
      if (event.detail === 0 && !node.classList.contains('locked')) onTap();
    },
    { signal },
  );
}
