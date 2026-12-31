import { registerSW } from 'virtual:pwa-register';

let updated = false;
let isIdle: () => boolean = () => false;

/** 新しい版が入っていれば読み込み直す。遊びを中断しないよう、最初の画面にいるときだけ働く。 */
export function applyUpdate(): void {
  if (updated && isIdle()) location.reload();
}

export function initUpdate(idle: () => boolean): void {
  isIdle = idle;
  registerSW({
    immediate: true,
    onNeedReload() {
      updated = true;
      applyUpdate();
    },
    onRegisteredSW(_url, registration) {
      // ホーム画面から開いたアプリは、戻ってきても読み込みが起きないため、そのたびに更新を確かめる。
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration?.update().catch(() => {});
      });
    },
  });
}
