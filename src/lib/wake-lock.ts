import { after } from './time';

const IDLE_MS = 120_000;

/** 遊んでいるあいだは画面を消さない。触らない時間が続いたら端末の自動ロックに任せる。 */
export function keepAwake(area: HTMLElement, signal: AbortSignal): void {
  if (!('wakeLock' in navigator)) return;
  let lock: WakeLockSentinel | null = null;
  let requesting = false;
  let cancel = () => {};

  const release = () => {
    void lock?.release().catch(() => {});
    lock = null;
  };
  const acquire = async () => {
    if (requesting || (lock && !lock.released) || document.visibilityState !== 'visible') return;
    requesting = true;
    try {
      lock = await navigator.wakeLock.request('screen');
      if (signal.aborted) release();
    } catch {
      // 省電力モードなどで拒否されても、遊びは続けられる。
    } finally {
      requesting = false;
    }
  };
  const touched = () => {
    cancel();
    cancel = after(IDLE_MS, signal, release);
    void acquire();
  };
  area.addEventListener('pointerdown', touched, { capture: true, signal });
  signal.addEventListener('abort', release, { once: true });
  touched();
}
