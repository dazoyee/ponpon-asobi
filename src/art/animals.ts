const INK = '#2b2440';

/** 顔の中での口の位置（viewBox 0 0 120 120）。食べ物を運ぶ先に使う。 */
interface Mouth {
  x: number;
  y: number;
  size: number;
}

export interface Animal {
  name: string;
  cry: string;
  /** 1 匹ずつ見せるときの背景色。体の色と見分けがつく色にする。 */
  ground: string;
  paw: string;
  mouth: Mouth;
  eyes: { left: number; right: number; y: number };
  /** 目と口より奥に描く部分。 */
  body: string;
  /** 目と口より手前に描く部分。 */
  front?: string;
}

const mirror = (part: string) => `${part}<g transform="matrix(-1 0 0 1 120 0)">${part}</g>`;
const cheeks = (x: number, y: number, color = '#ff8f9f') =>
  mirror(`<ellipse cx="${x}" cy="${y}" rx="7" ry="5" fill="${color}" opacity=".7"/>`);

export const animals: readonly Animal[] = [
  {
    name: 'いぬ',
    cry: 'わんわん',
    ground: '#4aa8e8',
    paw: '#e3ab6a',
    mouth: { x: 60, y: 82, size: 9 },
    eyes: { left: 45, right: 75, y: 58 },
    body: `
      <ellipse cx="60" cy="64" rx="41" ry="38" fill="#f6c98f"/>
      <ellipse cx="77" cy="54" rx="15" ry="18" fill="#a8683f" transform="rotate(12 77 54)"/>
      <ellipse cx="60" cy="81" rx="22" ry="16" fill="#fff6e6"/>
      ${mirror('<path d="M31 28Q6 32 9 76Q18 92 30 76Q38 52 31 28Z" fill="#a8683f"/>')}
      <ellipse cx="60" cy="72" rx="7" ry="5" fill="${INK}"/>`,
  },
  {
    name: 'ねこ',
    cry: 'にゃーにゃー',
    ground: '#8f6fd6',
    paw: '#ffb35c',
    mouth: { x: 60, y: 82, size: 8 },
    eyes: { left: 42, right: 78, y: 62 },
    body: `
      ${mirror(`<path d="M22 56L25 18L54 36Z" fill="#f79a3b" stroke="#f79a3b" stroke-width="8" stroke-linejoin="round"/>
        <path d="M29 42L30 27L43 36Z" fill="#ffd2c2"/>`)}
      <ellipse cx="60" cy="68" rx="44" ry="37" fill="#f79a3b"/>
      <path d="M60 33v13M47 36v9M73 36v9" stroke="#cf6f1c" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="60" cy="82" rx="19" ry="13" fill="#fff1dc"/>
      ${mirror('<path d="M30 74L10 70M30 81L11 84" stroke="#fff1dc" stroke-width="2.5" stroke-linecap="round"/>')}
      <path d="M55 73h10l-5 6z" fill="#e8647a" stroke="#e8647a" stroke-width="2" stroke-linejoin="round"/>`,
  },
  {
    name: 'うさぎ',
    cry: 'ぴょんぴょん',
    ground: '#f2694f',
    paw: '#efe6f2',
    mouth: { x: 60, y: 90, size: 8 },
    eyes: { left: 45, right: 75, y: 72 },
    body: `
      ${mirror(`<ellipse cx="43" cy="32" rx="12" ry="30" fill="#ffffff" transform="rotate(-8 43 32)"/>
        <ellipse cx="43" cy="34" rx="6" ry="21" fill="#ffb3c1" transform="rotate(-8 43 34)"/>`)}
      <ellipse cx="60" cy="80" rx="39" ry="33" fill="#ffffff"/>
      ${cheeks(33, 84)}
      <ellipse cx="60" cy="81" rx="5" ry="3.5" fill="#ff7f96"/>`,
  },
  {
    name: 'ぞう',
    cry: 'ぱおーん',
    ground: '#ffc933',
    paw: '#7199c4',
    mouth: { x: 47, y: 82, size: 5 },
    eyes: { left: 44, right: 76, y: 52 },
    body: `
      ${mirror(`<ellipse cx="24" cy="56" rx="23" ry="28" fill="#7ea6d0"/>
        <ellipse cx="25" cy="58" rx="14" ry="18" fill="#f6bfcb"/>`)}
      <ellipse cx="60" cy="56" rx="35" ry="36" fill="#94b9de"/>
      ${cheeks(38, 68)}`,
    front: `
      <path d="M60 64Q60 104 78 104Q88 103 87 94" fill="none" stroke="#7ea6d0" stroke-width="17" stroke-linecap="round"/>
      <path d="M53 78h14M54 88h15" stroke="#6389b5" stroke-width="3" stroke-linecap="round"/>`,
  },
  {
    name: 'ぶた',
    cry: 'ぶーぶー',
    ground: '#3f9c8f',
    paw: '#ee8ca0',
    mouth: { x: 60, y: 93, size: 8 },
    eyes: { left: 41, right: 79, y: 58 },
    body: `
      ${mirror('<path d="M50 32Q38 14 20 15Q12 32 22 54Q34 38 50 32Z" fill="#ee8ca0" stroke="#ee8ca0" stroke-width="5" stroke-linejoin="round"/>')}
      <ellipse cx="60" cy="66" rx="43" ry="39" fill="#f9b3c0"/>
      ${cheeks(29, 76, '#ee6f88')}
      <ellipse cx="60" cy="73" rx="18" ry="13" fill="#ee8ca0"/>
      ${mirror('<ellipse cx="53" cy="73" rx="3" ry="4.5" fill="#a8405a"/>')}`,
  },
  {
    name: 'ひよこ',
    cry: 'ぴよぴよ',
    ground: '#6cbf5a',
    paw: '#f0b51d',
    mouth: { x: 60, y: 75, size: 8 },
    eyes: { left: 40, right: 80, y: 58 },
    body: `
      <path d="M60 26Q50 12 58 6M60 26Q62 12 72 10" fill="none" stroke="#f0b51d" stroke-width="6" stroke-linecap="round"/>
      ${mirror('<ellipse cx="17" cy="76" rx="12" ry="18" fill="#f0b51d" transform="rotate(24 17 76)"/>')}
      <circle cx="60" cy="66" r="43" fill="#ffd940"/>
      ${cheeks(31, 73)}
      <path d="M47 67Q60 56 73 67Q60 80 47 67Z" fill="#f2792b" stroke="#f2792b" stroke-width="4" stroke-linejoin="round"/>`,
  },
  {
    name: 'かえる',
    cry: 'けろけろ',
    ground: '#ff9f45',
    paw: '#3f9c4a',
    mouth: { x: 60, y: 80, size: 13 },
    eyes: { left: 36, right: 84, y: 34 },
    body: `
      ${mirror(`<circle cx="36" cy="35" r="19" fill="#5cb85a"/><circle cx="36" cy="34" r="12" fill="#ffffff"/>`)}
      <ellipse cx="60" cy="72" rx="48" ry="35" fill="#5cb85a"/>
      <ellipse cx="60" cy="90" rx="32" ry="15" fill="#c9ecae"/>
      ${cheeks(26, 72)}
      ${mirror('<circle cx="56" cy="62" r="1.8" fill="#2c7038"/>')}`,
  },
  {
    name: 'くま',
    cry: 'がおー',
    ground: '#8ed8c0',
    paw: '#7c4a2d',
    mouth: { x: 60, y: 86, size: 9 },
    eyes: { left: 42, right: 78, y: 58 },
    body: `
      ${mirror('<circle cx="25" cy="31" r="17" fill="#9a6240"/><circle cx="26" cy="32" r="9" fill="#d9a77c"/>')}
      <ellipse cx="60" cy="66" rx="44" ry="40" fill="#9a6240"/>
      <ellipse cx="60" cy="82" rx="22" ry="17" fill="#f0d2ae"/>
      <ellipse cx="60" cy="74" rx="8" ry="5.5" fill="${INK}"/>`,
  },
  {
    name: 'らいおん',
    cry: 'がおがお',
    ground: '#5b7fe0',
    paw: '#f0b04a',
    mouth: { x: 60, y: 84, size: 9 },
    eyes: { left: 45, right: 75, y: 58 },
    body: `
      <g fill="#c8641f">${Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        const x = 60 + Math.cos(angle) * 41;
        const y = 62 + Math.sin(angle) * 41;
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15"/>`;
      }).join('')}</g>
      ${mirror('<circle cx="30" cy="35" r="10" fill="#ffcf6b"/>')}
      <circle cx="60" cy="64" r="37" fill="#ffcf6b"/>
      <ellipse cx="60" cy="81" rx="19" ry="13" fill="#fff3d6"/>
      <path d="M53 69h14l-7 8z" fill="#8a3f16" stroke="#8a3f16" stroke-width="3" stroke-linejoin="round"/>`,
  },
  {
    name: 'うし',
    cry: 'もーもー',
    ground: '#e87fa0',
    paw: '#d9d4e4',
    mouth: { x: 60, y: 97, size: 8 },
    eyes: { left: 43, right: 77, y: 56 },
    body: `
      ${mirror(`<path d="M35 26Q22 22 25 8" fill="none" stroke="#e8c583" stroke-width="9" stroke-linecap="round"/>
        <ellipse cx="15" cy="46" rx="15" ry="9" fill="${INK}" transform="rotate(18 15 46)"/>`)}
      <path d="M60 20C86 20 98 38 96 62C95 88 82 108 60 108C38 108 25 88 24 62C22 38 34 20 60 20Z" fill="#ffffff"/>
      <path d="M66 20C88 21 98 38 96 62Q94 76 82 74Q64 70 63 46Q62 30 66 20Z" fill="${INK}"/>
      <circle cx="77" cy="56" r="8.5" fill="#ffffff"/>
      <ellipse cx="60" cy="86" rx="29" ry="20" fill="#f7b6c2"/>
      ${mirror('<ellipse cx="49" cy="81" rx="3.5" ry="4.5" fill="#b85a70"/>')}`,
  },
  {
    name: 'ぺんぎん',
    cry: 'ぺたぺた',
    ground: '#9fdcf5',
    paw: '#2f3d6e',
    mouth: { x: 60, y: 80, size: 7 },
    eyes: { left: 44, right: 76, y: 58 },
    body: `
      <ellipse cx="60" cy="64" rx="46" ry="44" fill="#3f5191"/>
      ${mirror('<ellipse cx="45" cy="62" rx="20" ry="23" fill="#ffffff"/>')}
      <ellipse cx="60" cy="82" rx="31" ry="22" fill="#ffffff"/>
      ${cheeks(34, 77)}
      <path d="M49 72Q60 62 71 72Q60 83 49 72Z" fill="#ff9f2b" stroke="#ff9f2b" stroke-width="4" stroke-linejoin="round"/>`,
  },
  {
    name: 'かめ',
    cry: 'のそのそ',
    ground: '#ffb37a',
    paw: '#7dbb58',
    mouth: { x: 60, y: 90, size: 9 },
    eyes: { left: 45, right: 75, y: 72 },
    body: `
      <path d="M8 70C6 30 32 8 60 8C88 8 114 30 112 70Z" fill="#3f8a58"/>
      <g fill="#6bb57c"><path d="M48 18H72L80 36L60 46L40 36Z"/><path d="M36 26L30 42L14 54Q16 36 36 26Z"/><path d="M84 26L90 42L106 54Q104 36 84 26Z"/></g>
      <ellipse cx="60" cy="78" rx="39" ry="33" fill="#9bd673"/>
      ${cheeks(33, 85)}
      ${mirror('<circle cx="56" cy="79" r="1.8" fill="#4f7f35"/>')}`,
  },
  {
    name: 'きょうりゅう',
    cry: 'ぎゃおー',
    ground: '#ffd46b',
    paw: '#3a9c8c',
    mouth: { x: 60, y: 92, size: 12 },
    eyes: { left: 40, right: 80, y: 54 },
    body: `
      <g fill="#f2694f" stroke="#f2694f" stroke-width="4" stroke-linejoin="round"><path d="M50 26L60 6L70 26Z"/><path d="M26 38L28 16L46 28Z"/><path d="M94 38L92 16L74 28Z"/></g>
      <ellipse cx="60" cy="62" rx="44" ry="38" fill="#4fb5a4"/>
      <ellipse cx="60" cy="86" rx="37" ry="25" fill="#8edccd"/>
      ${mirror('<ellipse cx="52" cy="74" rx="3" ry="4" fill="#2f7d70"/>')}
      ${cheeks(26, 76)}`,
  },
  {
    name: 'わに',
    cry: 'ぱくぱく',
    ground: '#c9b2f2',
    paw: '#2f7d45',
    mouth: { x: 60, y: 98, size: 14 },
    eyes: { left: 38, right: 82, y: 32 },
    body: `
      ${mirror('<circle cx="38" cy="33" r="18" fill="#3f9a57"/><circle cx="38" cy="32" r="11" fill="#ffffff"/>')}
      <ellipse cx="60" cy="58" rx="42" ry="26" fill="#3f9a57"/>
      <rect x="14" y="54" width="92" height="60" rx="28" fill="#57b56d"/>
      ${mirror('<ellipse cx="49" cy="66" rx="4" ry="3" fill="#256b39"/>')}
      <path d="M26 84H94" stroke="#2f7d45" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M30 84L35 94L40 84ZM80 84L85 94L90 84Z" fill="#ffffff" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>`,
  },
];

export function animalNamed(name: string): Animal {
  const found = animals.find((animal) => animal.name === name);
  if (!found) throw new Error(`unknown animal: ${name}`);
  return found;
}

function face({ eyes: { left, right, y }, mouth }: Animal): string {
  const { x, y: my, size } = mouth;
  const arc = (cx: number) => `M${cx - 6} ${y + 2}Q${cx} ${y - 7} ${cx + 6} ${y + 2}`;
  const line = `fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"`;
  return `
    <g class="eyes" fill="${INK}"><circle cx="${left}" cy="${y}" r="5"/><circle cx="${right}" cy="${y}" r="5"/></g>
    <path class="eyes-happy" d="${arc(left)}${arc(right)}" ${line}/>
    <path class="mouth-closed" d="M${x - size} ${my}Q${x} ${my + size} ${x + size} ${my}" ${line}/>
    <g class="mouth-open">
      <ellipse cx="${x}" cy="${my + 3}" rx="${size + 4}" ry="${size + 3}" fill="#7a2036"/>
      <ellipse cx="${x}" cy="${my + size * 0.9 + 3}" rx="${size * 0.8}" ry="${size * 0.5}" fill="#ff7b8a"/>
    </g>`;
}

function paws({ paw, eyes }: Animal): string {
  const one = (x: number, tilt: number, side: string) => `
    <g class="paw paw-${side}"><g transform="translate(${x} ${eyes.y + 2}) rotate(${tilt})">
      <path d="M-14 42L-20 2Q-21 -14 -11 -15Q-7 -22 0 -21Q7 -22 11 -15Q21 -14 20 2L14 42Q0 50 -14 42Z"
        fill="${paw}" stroke="${INK}" stroke-opacity=".28" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M-6.5 -17V-5M6.5 -17V-5" stroke="${INK}" stroke-opacity=".4" stroke-width="2.5" stroke-linecap="round"/>
    </g></g>`;
  return one(eyes.left - 3, 14, 'left') + one(eyes.right + 3, -14, 'right');
}

/** 状態は SVG のクラスで切り替える。is-happy: 笑顔、is-open: 口を開ける、is-hiding: 手で顔を隠す。 */
export function drawAnimal(animal: Animal, options: { paws?: boolean; className?: string } = {}): string {
  return `
    <svg class="animal ${options.className ?? ''}" viewBox="0 0 120 120" aria-hidden="true">
      ${animal.body}${face(animal)}${animal.front ?? ''}${options.paws ? paws(animal) : ''}
    </svg>`;
}
