import { button, centerOf, el, replay } from '../lib/dom';
import { burst, floatWord } from '../lib/effects';
import { sound } from '../lib/sound';
import { PAPER, type Game } from './game';

const BARS = [
  { name: 'ど', color: '#ef4a3c' },
  { name: 'れ', color: '#ff8f2b' },
  { name: 'み', color: '#ffd02e' },
  { name: 'ふぁ', color: '#8fd14a' },
  { name: 'そ', color: '#35b37e' },
  { name: 'ら', color: '#3fb2ee' },
  { name: 'し', color: '#a98be8' },
  { name: 'ど', color: '#ff86ae' },
] as const;

function mount(field: HTMLElement, signal: AbortSignal): void {
  const xylophone = el('div', 'xylophone');
  const bars = BARS.map(({ name, color }, i) => {
    const bar = button('bar', name, `<b>${name}</b>`);
    bar.style.background = color;
    bar.style.setProperty('--step', String(i));
    xylophone.append(bar);
    return bar;
  });

  const hit = (index: number) => {
    const { name, color } = BARS[index]!;
    const at = centerOf(bars[index]!);
    sound.note(index);
    replay(bars[index]!, 'is-ringing');
    burst(field, at, color);
    floatWord(field, at, name);
  };

  // 指をすべらせても鳴るように、要素ごとではなく全体で指の位置を追う。
  const touching = new Map<number, number>();
  const follow = (event: PointerEvent) => {
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.bar');
    const index = bars.findIndex((bar) => bar === target);
    if (index === touching.get(event.pointerId)) return;
    touching.set(event.pointerId, index);
    if (index >= 0) hit(index);
  };
  field.addEventListener(
    'pointerdown',
    (event) => {
      touching.delete(event.pointerId);
      follow(event);
    },
    { signal },
  );
  field.addEventListener('pointermove', (event) => touching.has(event.pointerId) && follow(event), { signal });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    field.addEventListener(type, (event) => touching.delete(event.pointerId), { signal });
  }
  bars.forEach((bar, i) => bar.addEventListener('click', (event) => event.detail === 0 && hit(i), { signal }));

  field.prepend(xylophone);
}

export const musicGame: Game = {
  id: 'music',
  title: 'おんがく',
  color: '#2f3f94',
  textColor: PAPER,
  icon: `
    <svg viewBox="0 0 120 100" aria-hidden="true">
      <rect x="6" y="8" width="20" height="84" rx="7" fill="${BARS[0].color}"/>
      <rect x="31" y="15" width="20" height="70" rx="7" fill="${BARS[2].color}"/>
      <rect x="56" y="22" width="20" height="56" rx="7" fill="${BARS[4].color}"/>
      <rect x="81" y="29" width="20" height="42" rx="7" fill="${BARS[5].color}"/>
      <path d="M114 94L68 52" stroke="#e8c583" stroke-width="6" stroke-linecap="round"/>
      <circle cx="66" cy="50" r="11" fill="#ffffff"/>
    </svg>`,
  endless: true,
  mount,
};
