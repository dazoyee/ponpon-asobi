export interface NamedColor {
  name: string;
  fill: string;
}

export const colors = {
  red: { name: 'あか', fill: '#e8402f' },
  orange: { name: 'おれんじ', fill: '#ff8f2b' },
  yellow: { name: 'きいろ', fill: '#ffd02e' },
  green: { name: 'みどり', fill: '#4fb04a' },
  blue: { name: 'あお', fill: '#2f62d9' },
  purple: { name: 'むらさき', fill: '#8a55cc' },
  pink: { name: 'ぴんく', fill: '#ff86ae' },
} as const satisfies Record<string, NamedColor>;
