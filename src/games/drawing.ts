import { colors } from '../art/colors';
import { button, el, type Point } from '../lib/dom';
import { onTouch } from '../lib/press';
import { sound } from '../lib/sound';
import { say } from '../lib/voice';
import { INK, type Game } from './game';

const LINE_WIDTH = 22;
const NOTE_INTERVAL_MS = 140;
/** どの順に鳴っても濁らない音だけを使う（ドレミソラド）。 */
const GENTLE_NOTES = [0, 1, 2, 4, 5, 7];

const RAINBOW = 'conic-gradient(#e8402f,#ff8f2b,#ffd02e,#4fb04a,#2f62d9,#8a55cc,#e8402f)';
const crayons = [colors.red, colors.yellow, colors.green, colors.blue];

const sponge = `
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <rect x="12" y="36" width="76" height="46" rx="12" fill="#ffd02e" stroke="${INK}" stroke-width="6"/>
    <g fill="#d99a14"><circle cx="32" cy="54" r="5"/><circle cx="52" cy="66" r="6"/><circle cx="70" cy="52" r="4"/></g>
    <g fill="#ffffff" stroke="${INK}" stroke-width="5"><circle cx="30" cy="28" r="10"/><circle cx="52" cy="21" r="12"/><circle cx="73" cy="29" r="9"/></g>
  </svg>`;

function copyOf(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const copy = el('canvas', canvas.className);
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext('2d')?.drawImage(canvas, 0, 0);
  return copy;
}

function mount(field: HTMLElement, signal: AbortSignal): void {
  const canvas = el('canvas', 'paper');
  const brush = canvas.getContext('2d');
  if (!brush) return;
  const box = el('div', 'crayon-box');
  field.prepend(canvas, box);

  /** null は虹色。 */
  let color: string | null = null;
  let hue = 0;
  let lastNoteAt = 0;
  const strokes = new Map<number, Point>();

  // 大きさを変えると canvas の中身が消えるので、描いた絵を写し直す。
  const fitToScreen = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(field.clientWidth * ratio);
    const height = Math.round(field.clientHeight * ratio);
    if (canvas.width === width && canvas.height === height) return;
    const picture = copyOf(canvas);
    canvas.width = width;
    canvas.height = height;
    brush.drawImage(picture, 0, 0);
    brush.scale(ratio, ratio);
    brush.lineCap = 'round';
    brush.lineJoin = 'round';
    brush.lineWidth = LINE_WIDTH;
  };
  fitToScreen();
  addEventListener('resize', fitToScreen, { signal });

  const draw = (from: Point, to: Point) => {
    hue = (hue + 3) % 360;
    brush.strokeStyle = color ?? `hsl(${hue} 85% 58%)`;
    brush.beginPath();
    brush.moveTo(from.x, from.y);
    brush.lineTo(to.x, to.y);
    brush.stroke();

    const now = performance.now();
    if (now - lastNoteAt < NOTE_INTERVAL_MS) return;
    lastNoteAt = now;
    const height = 1 - to.y / field.clientHeight;
    const step = Math.max(0, Math.min(GENTLE_NOTES.length - 1, Math.floor(height * GENTLE_NOTES.length)));
    sound.note(GENTLE_NOTES[step]!, 0.18);
  };

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      canvas.setPointerCapture(event.pointerId);
      const at = { x: event.clientX, y: event.clientY };
      strokes.set(event.pointerId, at);
      draw(at, at);
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (event) => {
      let from = strokes.get(event.pointerId);
      if (!from) return;
      const steps = event.getCoalescedEvents?.() ?? [];
      for (const step of steps.length > 0 ? steps : [event]) {
        const to = { x: step.clientX, y: step.clientY };
        draw(from, to);
        from = to;
      }
      strokes.set(event.pointerId, from);
    },
    { signal },
  );
  for (const type of ['pointerup', 'pointercancel'] as const) {
    canvas.addEventListener(type, (event) => strokes.delete(event.pointerId), { signal });
  }

  const addCrayon = (name: string, background: string, value: string | null) => {
    const crayon = button('crayon', name, '');
    crayon.style.background = background;
    crayon.setAttribute('aria-pressed', String(value === color));
    onTouch(crayon, signal, () => {
      color = value;
      for (const other of box.querySelectorAll('.crayon')) {
        other.setAttribute('aria-pressed', String(other === crayon));
      }
      sound.grab();
      say(name);
    });
    box.append(crayon);
  };
  addCrayon('にじ', RAINBOW, null);
  for (const { name, fill } of crayons) addCrayon(name, fill, fill);

  const eraser = button('eraser', 'けす', sponge);
  onTouch(eraser, signal, () => {
    sound.sweep();
    say('ごしごし');
    const old = copyOf(canvas);
    canvas.after(old);
    brush.clearRect(0, 0, field.clientWidth, field.clientHeight);
    const drop = () => old.remove();
    old
      .animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], {
        duration: 450,
        easing: 'ease-in-out',
      })
      .finished.then(drop, drop);
  });
  box.append(eraser);
}

export const drawingGame: Game = {
  id: 'drawing',
  title: 'おえかき',
  color: '#ffffff',
  textColor: INK,
  icon: `
    <svg viewBox="0 0 120 100" aria-hidden="true">
      <g fill="none" stroke-width="9" stroke-linecap="round">
        <path d="M10 88C10 22 98 22 98 88" stroke="${colors.red.fill}"/>
        <path d="M21 88C21 37 87 37 87 88" stroke="${colors.orange.fill}"/>
        <path d="M32 88C32 52 76 52 76 88" stroke="${colors.yellow.fill}"/>
        <path d="M43 88C43 67 65 67 65 88" stroke="${colors.green.fill}"/>
      </g>
      <g transform="rotate(38 98 34)">
        <path d="M89 44H107L98 62Z" fill="${colors.blue.fill}"/>
        <rect x="88" y="4" width="20" height="40" rx="3" fill="${colors.blue.fill}"/>
        <rect x="88" y="13" width="20" height="21" fill="#ffffff" opacity=".45"/>
      </g>
    </svg>`,
  endless: true,
  mount,
};
