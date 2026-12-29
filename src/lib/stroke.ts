import { distance, type Point } from './dom';

/** 触っただけでも、これだけこすったことにする。指をすべらせる操作がまだ難しい子でも進めるため。 */
export const TAP_TRAVEL = 100;

interface StrokeOptions {
  signal: AbortSignal;
  /** travelled は、前回からこすった長さ（px）。 */
  onMove: (at: Point, travelled: number) => void;
  onEnd?: () => void;
}

/**
 * area の上を動く指を追う。
 * 触り始めた子要素が途中で消えても追い続けられるように、area には stroke-area クラスを付けて、
 * 子要素が指を受け取らないようにする。
 */
export function trackStroke(area: HTMLElement, { signal, onMove, onEnd }: StrokeOptions): void {
  const last = new Map<number, Point>();
  area.addEventListener(
    'pointerdown',
    (event) => {
      area.setPointerCapture(event.pointerId);
      const at = { x: event.clientX, y: event.clientY };
      last.set(event.pointerId, at);
      onMove(at, TAP_TRAVEL);
    },
    { signal },
  );
  area.addEventListener(
    'pointermove',
    (event) => {
      const from = last.get(event.pointerId);
      if (!from) return;
      const at = { x: event.clientX, y: event.clientY };
      last.set(event.pointerId, at);
      onMove(at, distance(from, at));
    },
    { signal },
  );
  for (const type of ['pointerup', 'pointercancel'] as const) {
    area.addEventListener(type, (event) => last.delete(event.pointerId) && last.size === 0 && onEnd?.(), { signal });
  }
}
