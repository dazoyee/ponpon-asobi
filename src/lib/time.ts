/** signal が中断されたら実行されないタイマー。 */
export function after(ms: number, signal: AbortSignal, run: () => void): () => void {
  if (signal.aborted) return () => {};
  const cancel = () => {
    clearTimeout(id);
    signal.removeEventListener('abort', cancel);
  };
  const id = setTimeout(() => {
    signal.removeEventListener('abort', cancel);
    run();
  }, ms);
  signal.addEventListener('abort', cancel, { once: true });
  return cancel;
}

/** 毎フレーム、前回からの経過秒を渡して呼ぶ。復帰直後の大きな飛びは抑える。 */
export function everyFrame(signal: AbortSignal, run: (seconds: number) => void): void {
  let previous = performance.now();
  let id = 0;
  const tick = (now: number) => {
    run(Math.min((now - previous) / 1000, 0.05));
    previous = now;
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  signal.addEventListener('abort', () => cancelAnimationFrame(id), { once: true });
}

/** area に触れない時間が ms 続くたびに hint を呼ぶ。 */
export function whenIdle(area: HTMLElement, ms: number, signal: AbortSignal, hint: () => void): void {
  let cancel = () => {};
  const restart = () => {
    cancel();
    cancel = after(ms, signal, () => {
      hint();
      restart();
    });
  };
  area.addEventListener('pointerdown', restart, { capture: true, signal });
  restart();
}
