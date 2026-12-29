export interface Egg {
  /** 生まれてくる動物の名前。 */
  animal: string;
  shell: string;
  spots: string;
}

export const eggs: readonly Egg[] = [
  { animal: 'ひよこ', shell: '#fffaf0', spots: '#ffd940' },
  { animal: 'ぺんぎん', shell: '#d5efff', spots: '#4a63a8' },
  { animal: 'かめ', shell: '#e3f6c9', spots: '#4fa35a' },
  { animal: 'きょうりゅう', shell: '#ffe1ea', spots: '#e8647a' },
  { animal: 'わに', shell: '#e9e0ff', spots: '#8a55cc' },
];

/** 割れ目より上と下で別の図形にして、割れたときに離せるようにする。 */
const EDGE = 'L99 78L86 92L73 78L60 92L47 78L34 92L21 78L8 88';
const TOP = `M8 88C8 56 28 8 60 8C92 8 112 56 112 88${EDGE}Z`;
const BOTTOM = `M8 88C8 122 30 144 60 144C90 144 112 122 112 88${EDGE}Z`;

/** 割れる前の殻。cracked の数だけ、ひびを重ねる。 */
export function drawEgg({ shell, spots }: Egg, cracked = 0): string {
  const cracks = ['M60 92L47 78L34 92', 'M60 92L73 78L86 92L99 78', 'M34 92L21 78L8 88M73 78L78 58L68 46'];
  return `
    <svg class="egg-art" viewBox="0 0 120 150" aria-hidden="true">
      <path d="${TOP}" fill="${shell}" stroke="${shell}" stroke-width="1"/>
      <path d="${BOTTOM}" fill="${shell}" stroke="${shell}" stroke-width="1"/>
      <g fill="${spots}"><circle cx="42" cy="46" r="9"/><circle cx="76" cy="34" r="6"/><circle cx="84" cy="62" r="8"/><circle cx="34" cy="112" r="8"/><circle cx="66" cy="122" r="10"/><circle cx="90" cy="106" r="6"/></g>
      <ellipse cx="38" cy="30" rx="6" ry="12" fill="#ffffff" opacity=".7" transform="rotate(28 38 30)"/>
      <path d="${cracks.slice(0, cracked).join('')}" fill="none" stroke="#2b2440" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
}

export function drawShellTop({ shell, spots }: Egg): string {
  return `
    <svg viewBox="0 0 120 150" aria-hidden="true">
      <path d="${TOP}" fill="${shell}"/>
      <g fill="${spots}"><circle cx="42" cy="46" r="9"/><circle cx="76" cy="34" r="6"/><circle cx="84" cy="62" r="8"/></g>
    </svg>`;
}

export function drawShellBottom({ shell, spots }: Egg): string {
  return `
    <svg viewBox="0 0 120 150" aria-hidden="true">
      <path d="${BOTTOM}" fill="${shell}"/>
      <g fill="${spots}"><circle cx="34" cy="112" r="8"/><circle cx="66" cy="122" r="10"/><circle cx="90" cy="106" r="6"/></g>
    </svg>`;
}
