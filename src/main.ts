import './style.css';
import { games } from './games';
import type { Game } from './games/game';
import { button, centerOf, el, type Point } from './lib/dom';
import { ripple } from './lib/effects';
import { trackPlay } from './lib/plays';
import { onHold, onRelease } from './lib/press';
import { unlockSound } from './lib/sound';
import { applyUpdate, initUpdate } from './lib/update';
import { hush, say, unlockVoice } from './lib/voice';
import { keepAwake } from './lib/wake-lock';
import { createParentDialog } from './parent';

const HOLD_MS = 1500;
const houseIcon = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3.5 11.5L12 4l8.5 7.5V20a1 1 0 0 1-1 1H15v-6H9v6H4.500a1 1 0 0 1-1-1Z"
      fill="currentColor" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/>
  </svg>`;

const app = document.querySelector<HTMLElement>('#app')!;
const forever = new AbortController().signal;

let playing = false;

/** 触れた場所から色が広がるように画面を開閉する。 */
function wipe(stage: HTMLElement, at: Point, direction: 'open' | 'close'): Promise<unknown> {
  const spot = `at ${at.x}px ${at.y}px`;
  const frames = [{ clipPath: `circle(0% ${spot})` }, { clipPath: `circle(150% ${spot})` }];
  return stage
    .animate(direction === 'open' ? frames : frames.reverse(), {
      duration: 420,
      easing: 'cubic-bezier(.4,0,.2,1)',
      fill: direction === 'open' ? 'none' : 'forwards',
    })
    .finished.catch(() => {});
}

function openGame(game: Game, tile: HTMLElement, at: Point): void {
  if (playing) return;
  playing = true;
  const controller = new AbortController();
  const { signal } = controller;

  const stage = el('section', `stage stage-${game.id}`);
  stage.setAttribute('aria-label', game.title);
  stage.style.background = game.color;
  const field = el('div', 'field');
  const back = button('back', 'もどる', houseIcon);
  stage.append(field, back);
  app.append(stage);
  home.inert = true;

  field.addEventListener('pointerdown', (event) => ripple(field, { x: event.clientX, y: event.clientY }), {
    signal,
  });
  trackPlay(field, game.id, signal);
  say(game.title);
  game.mount(field, signal);
  keepAwake(stage, signal);
  void wipe(stage, at, 'open');
  // 指で開いたときにフォーカス枠を出さないよう、キーボード操作のときだけ移す。
  const byKeyboard = tile.matches(':focus-visible');
  if (byKeyboard) back.focus({ preventScroll: true });

  onRelease(back, signal, () => {
    controller.abort();
    hush();
    stage.classList.add('is-closing');
    home.inert = false;
    if (byKeyboard) tile.focus({ preventScroll: true });
    void wipe(stage, centerOf(tile), 'close').then(() => {
      stage.remove();
      playing = false;
      applyUpdate();
    });
  });
}

function createHome(): HTMLElement {
  const screen = el('main', 'home');
  const strip = el('header', 'strip', '<h1>ぽんぽんあそび</h1>');
  const parentButton = button('parent-button', 'おうちの方へ（長押しで開く）', '<span>おうちのひと</span>');
  const { dialog, open } = createParentDialog(forever);
  dialog.addEventListener('close', applyUpdate);
  onHold(parentButton, HOLD_MS, forever, open);
  strip.append(parentButton);

  const tiles = el('div', 'tiles');
  for (const game of games) {
    const tile = button('tile', game.title, `<span class="tile-art">${game.icon}</span><b>${game.title}</b>`);
    tile.style.background = game.color;
    tile.style.color = game.textColor;
    onRelease(tile, forever, (at) => openGame(game, tile, at));
    tiles.append(tile);
  }
  screen.append(strip, tiles, dialog);
  return screen;
}

const home = createHome();
app.append(home);
initUpdate(() => !playing && !document.querySelector('dialog[open]'));

for (const type of ['pointerup', 'touchend', 'click', 'keydown'] as const) {
  document.addEventListener(
    type,
    () => {
      unlockSound();
      unlockVoice();
    },
    { capture: true },
  );
}

// 拡大・長押しメニュー・画面の引っぱりなど、遊びを中断させる標準の操作を止める。
for (const type of ['contextmenu', 'dragstart', 'dblclick', 'gesturestart']) {
  document.addEventListener(type, (event) => event.preventDefault());
}
document.addEventListener(
  'touchmove',
  (event) => {
    if (!(event.target instanceof Element && event.target.closest('dialog'))) event.preventDefault();
  },
  { passive: false },
);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') hush();
});
