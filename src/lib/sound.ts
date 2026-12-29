import { settings } from './settings';

let context: AudioContext | null = null;
let output: AudioNode | null = null;
let noise: AudioBuffer | null = null;

/** iOS は利用者の操作の中で呼ばれるまで音を出せない。割り込みで止まった後の再開も兼ねる。 */
export function unlockSound(): void {
  if (!context) {
    if (typeof AudioContext === 'undefined') return;
    context = new AudioContext();
    const volume = context.createGain();
    volume.gain.value = 0.55;
    const limiter = context.createDynamicsCompressor();
    volume.connect(limiter).connect(context.destination);
    output = volume;

    noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  if (context.state !== 'running') void context.resume().catch(() => {});
}

interface Tone {
  to?: number;
  seconds?: number;
  type?: OscillatorType;
  volume?: number;
  delay?: number;
}

function envelope(ctx: AudioContext, start: number, seconds: number, volume: number): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  gain.connect(output!);
  return gain;
}

function tone(frequency: number, options: Tone = {}): void {
  if (!context || !settings.sound) return;
  const { to = frequency, seconds = 0.2, type = 'sine', volume = 0.4, delay = 0 } = options;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
  oscillator.connect(envelope(context, start, seconds, volume));
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

function hiss(frequency: number, seconds: number, volume: number, delay = 0): void {
  if (!context || !settings.sound) return;
  const start = context.currentTime + delay;
  const source = context.createBufferSource();
  source.buffer = noise;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  source.connect(filter).connect(envelope(context, start, seconds, volume));
  source.start(start);
  source.stop(start + seconds);
}

/** ドから 1 オクターブ上のドまで。 */
export const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5] as const;

function mallet(frequency: number, volume = 0.45, delay = 0): void {
  tone(frequency, { seconds: 0.9, volume, delay });
  tone(frequency * 4, { seconds: 0.12, volume: volume * 0.3, delay });
}

export const sound = {
  pop() {
    hiss(1400, 0.09, 0.9);
    tone(420, { to: 1100, seconds: 0.1, volume: 0.5 });
  },
  boing() {
    tone(200, { to: 480, seconds: 0.22, type: 'triangle', volume: 0.45 });
  },
  grab() {
    tone(520, { to: 640, seconds: 0.07, volume: 0.25 });
  },
  munch() {
    for (const delay of [0, 0.22, 0.44]) hiss(700, 0.1, 0.8, delay);
  },
  sweep() {
    hiss(2200, 0.4, 0.5);
  },
  scrub() {
    hiss(3000, 0.1, 0.3);
  },
  splash() {
    hiss(1300, 0.3, 0.25);
  },
  sparkle() {
    [1568, 2093, 2637].forEach((frequency, i) => tone(frequency, { seconds: 0.25, volume: 0.16, delay: i * 0.06 }));
  },
  crack() {
    hiss(2600, 0.07, 0.9);
    tone(900, { to: 480, seconds: 0.07, type: 'triangle', volume: 0.4 });
  },
  rustle() {
    for (const delay of [0, 0.1, 0.2]) hiss(3600, 0.09, 0.4, delay);
  },
  launch() {
    tone(480, { to: 1500, seconds: 0.36, volume: 0.12 });
  },
  boom() {
    hiss(320, 0.6, 1);
    tone(240, { to: 80, seconds: 0.35, volume: 0.5 });
    hiss(4200, 0.5, 0.18, 0.12);
  },
  clatter() {
    hiss(520, 0.07, 0.6);
    hiss(700, 0.07, 0.5, 0.13);
  },
  whistle() {
    for (const frequency of [466, 587]) tone(frequency, { seconds: 0.7, type: 'triangle', volume: 0.22 });
  },
  engine() {
    tone(170, { to: 260, seconds: 0.16, type: 'triangle', volume: 0.3 });
  },
  horn() {
    for (const delay of [0, 0.24]) tone(415, { seconds: 0.18, type: 'square', volume: 0.12, delay });
  },
  siren() {
    tone(480, { to: 860, seconds: 0.5, type: 'triangle', volume: 0.25 });
    tone(860, { to: 480, seconds: 0.5, type: 'triangle', volume: 0.25, delay: 0.5 });
  },
  ambulance() {
    [960, 770, 960, 770].forEach((frequency, i) =>
      tone(frequency, { seconds: 0.34, type: 'triangle', volume: 0.22, delay: i * 0.34 }),
    );
  },
  note(index: number, volume?: number) {
    mallet(SCALE[Math.max(0, Math.min(SCALE.length - 1, index))]!, volume);
  },
  cheer() {
    [0, 2, 4, 7].forEach((step, i) => mallet(SCALE[step]!, 0.35, i * 0.11));
  },
};
