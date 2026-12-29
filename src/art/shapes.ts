export interface Shape {
  name: string;
  color: string;
  outline: string;
  /** 顔を描く中心の高さ。重心が図形ごとに違うため。 */
  faceY: number;
}

const INK = '#2b2440';

export const shapes: readonly Shape[] = [
  { name: 'まる', color: '#ffc933', faceY: 50, outline: '<circle cx="50" cy="50" r="42"/>' },
  { name: 'さんかく', color: '#4aa8e8', faceY: 60, outline: '<path d="M50 15L89 82H11Z"/>' },
  { name: 'しかく', color: '#6cbf5a', faceY: 50, outline: '<rect x="13" y="13" width="74" height="74"/>' },
  {
    name: 'ほし',
    color: '#ffe9a8',
    faceY: 52,
    outline: '<path d="M50 10L62 37L91 40L69 60L76 89L50 74L24 89L31 60L9 40L38 37Z"/>',
  },
  {
    name: 'はーと',
    color: '#ff9fc0',
    faceY: 46,
    outline: '<path d="M50 86C22 66 8 50 10 33C12 14 38 10 50 30C62 10 88 14 90 33C92 50 78 66 50 86Z"/>',
  },
];

const outlined = ({ outline }: Shape, color: string) =>
  `<g fill="${color}" stroke="${color}" stroke-width="8" stroke-linejoin="round">${outline}</g>`;

export function drawShape(shape: Shape): string {
  const y = shape.faceY;
  return `
    <svg class="shape" viewBox="0 0 100 100" aria-hidden="true">
      ${outlined(shape, shape.color)}
      <g fill="${INK}"><circle cx="40" cy="${y - 3}" r="3.8"/><circle cx="60" cy="${y - 3}" r="3.8"/></g>
      <path d="M44 ${y + 5}Q50 ${y + 12} 56 ${y + 5}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
}

export function drawHole(shape: Shape): string {
  return `<svg class="shape" viewBox="0 0 100 100" aria-hidden="true">${outlined(shape, '#b83f2b')}</svg>`;
}
