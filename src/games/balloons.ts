import { drawBalloon } from '../art/balloon';
import { colors, type NamedColor } from '../art/colors';
import { button, centerOf } from '../lib/dom';
import { burst, celebrate, floatWord } from '../lib/effects';
import { onTouch } from '../lib/press';
import { pickOther, randomBetween, shuffle } from '../lib/random';
import { sound } from '../lib/sound';
import { after, everyFrame } from '../lib/time';
import { say, sayNext } from '../lib/voice';
import { INK, type Game } from './game';

const LANES = 3;
const BALLOONS = 6;
const POPS_PER_CHEER = 10;
const palette = [colors.red, colors.yellow, colors.green, colors.pink, colors.purple, colors.orange];

interface Balloon {
  node: HTMLButtonElement;
  color: NamedColor;
  lane: number;
  shift: number;
  y: number;
  speed: number;
  phase: number;
  popped: boolean;
}

function mount(field: HTMLElement, signal: AbortSignal): void {
  let pops = 0;
  let clock = 0;

  const launch = (balloon: Balloon, y: number) => {
    balloon.shift = randomBetween(-0.12, 0.12);
    balloon.speed = randomBetween(45, 80);
    balloon.y = y;
    balloon.popped = false;
    balloon.node.innerHTML = drawBalloon(balloon.color.fill);
    balloon.node.setAttribute('aria-label', `${balloon.color.name}の ふうせん`);
    balloon.node.hidden = false;
  };

  const relaunch = (balloon: Balloon) => {
    balloon.color = pickOther(palette, balloon.color);
    launch(balloon, field.clientHeight + 20);
  };

  const pop = (balloon: Balloon) => {
    if (balloon.popped) return;
    balloon.popped = true;
    const at = centerOf(balloon.node);
    balloon.node.hidden = true;
    sound.pop();
    burst(field, at, balloon.color.fill);
    floatWord(field, at, balloon.color.name);
    say(balloon.color.name);
    pops += 1;
    if (pops % POPS_PER_CHEER === 0) {
      celebrate(field);
      sayNext('やったー');
    }
    after(500, signal, () => relaunch(balloon));
  };

  const firstColors = shuffle(palette);
  const balloons = Array.from({ length: BALLOONS }, (_, i): Balloon => {
    const node = button('balloon', '', '');
    field.append(node);
    const balloon: Balloon = {
      node,
      color: firstColors[i % firstColors.length]!,
      lane: i % LANES,
      shift: 0,
      y: 0,
      speed: 0,
      phase: randomBetween(0, Math.PI * 2),
      popped: false,
    };
    launch(balloon, field.clientHeight * (0.22 + (i / BALLOONS) * 0.75));
    onTouch(node, signal, () => pop(balloon));
    return balloon;
  });

  everyFrame(signal, (seconds) => {
    clock += seconds;
    const laneWidth = field.clientWidth / LANES;
    for (const balloon of balloons) {
      if (balloon.popped) continue;
      const { node } = balloon;
      balloon.y -= balloon.speed * seconds;
      if (balloon.y < -node.offsetHeight) relaunch(balloon);
      const sway = Math.sin(clock * 1.3 + balloon.phase);
      const x = laneWidth * (balloon.lane + 0.5 + balloon.shift) - node.offsetWidth / 2 + sway * 10;
      node.style.transform = `translate3d(${x}px, ${balloon.y}px, 0) rotate(${sway * 4}deg)`;
    }
  });
}

export const balloonsGame: Game = {
  id: 'balloons',
  title: 'ふうせん',
  color: '#4aa8e8',
  textColor: INK,
  icon: `<span class="icon-balloons">${[colors.yellow, colors.red, colors.green]
    .map(({ fill }) => drawBalloon(fill))
    .join('')}</span>`,
  mount,
};
