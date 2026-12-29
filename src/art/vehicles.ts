const DARK = '#3a3357';
const GLASS = '#dff3ff';

/** 絵の中での運転手の場所（viewBox 0 0 140 100）。 */
interface Seat {
  x: number;
  y: number;
  size: number;
  /** 屋根のない車は、車体の後ろに座らせる。 */
  behind?: boolean;
}

export interface Vehicle {
  name: string;
  voice: string;
  sound: 'horn' | 'siren' | 'ambulance';
  seat: Seat;
  body: string;
}

const wheels = (...xs: number[]) =>
  xs
    .map((x) => `<circle cx="${x}" cy="84" r="13" fill="${DARK}"/><circle cx="${x}" cy="84" r="5" fill="#cfc9e0"/>`)
    .join('');
const lamp = '<circle cx="130" cy="64" r="5" fill="#fff27a"/>';

/** どれも右を向いた横からの絵。 */
export const vehicles: readonly Vehicle[] = [
  {
    name: 'くるま',
    voice: 'ぶっぶー',
    sound: 'horn',
    seat: { x: 60, y: 28, size: 62, behind: true },
    body: `
      <path d="M96 50L108 28" stroke="${DARK}" stroke-width="5" stroke-linecap="round"/>
      <path d="M8 58Q8 48 20 48H98Q126 50 134 64V76Q134 84 126 84H16Q8 84 8 76Z" fill="#e8402f"/>
      <path d="M14 66H128" stroke="#ffffff" stroke-width="5" opacity=".8"/>
      ${lamp}${wheels(36, 104)}`,
  },
  {
    name: 'ばす',
    voice: 'ぷっぷー',
    sound: 'horn',
    seat: { x: 108, y: 38, size: 44 },
    body: `
      <rect x="4" y="10" width="132" height="74" rx="13" fill="#ffd02e"/>
      <path d="M4 66H136" stroke="#e8402f" stroke-width="7"/>
      <g fill="${GLASS}"><rect x="13" y="20" width="30" height="34" rx="6"/><rect x="49" y="20" width="30" height="34" rx="6"/><rect x="85" y="18" width="46" height="38" rx="8"/></g>
      ${wheels(34, 106)}`,
  },
  {
    name: 'しょうぼうしゃ',
    voice: 'うーうー',
    sound: 'siren',
    seat: { x: 110, y: 42, size: 42 },
    body: `
      <rect x="98" y="4" width="22" height="14" rx="6" fill="#ff8f2b"/>
      <path d="M4 38H82V84H12Q4 84 4 76Z" fill="#d8321f"/>
      <path d="M82 26Q82 16 92 16H124Q136 16 136 30V76Q136 84 128 84H82Z" fill="#e8402f"/>
      <rect x="90" y="24" width="40" height="36" rx="7" fill="${GLASS}"/>
      <g stroke="#f3f0fa" stroke-width="5" stroke-linecap="round"><path d="M6 18H82M6 31H82M18 18V31M34 18V31M50 18V31M66 18V31"/></g>
      <rect x="14" y="50" width="26" height="18" rx="3" fill="#ffffff" opacity=".85"/>
      <rect x="47" y="50" width="26" height="18" rx="3" fill="#ffffff" opacity=".85"/>
      ${wheels(30, 108)}`,
  },
  {
    name: 'きゅうきゅうしゃ',
    voice: 'ぴーぽー',
    sound: 'ambulance',
    seat: { x: 104, y: 42, size: 42 },
    body: `
      <rect x="62" y="2" width="30" height="14" rx="6" fill="#e8402f"/>
      <path d="M4 26Q4 14 16 14H104Q112 14 117 22L134 52V76Q134 84 126 84H12Q4 84 4 76Z" fill="#ffffff"/>
      <path d="M4 64H134" stroke="#e8402f" stroke-width="7"/>
      <path d="M82 24H103Q107 24 109 28L123 54H82Z" fill="${GLASS}" stroke="${GLASS}" stroke-width="6" stroke-linejoin="round"/>
      <rect x="18" y="26" width="46" height="26" rx="6" fill="${GLASS}"/>
      ${wheels(32, 106)}`,
  },
];

export function drawVehicle(vehicle: Vehicle): string {
  return `<svg class="vehicle-art" viewBox="0 0 140 100" aria-hidden="true">${vehicle.body}</svg>`;
}

/** 電車の 1 両（viewBox 0 0 120 110）。先頭は右を向く。 */
export function drawWagon(color: string, front: boolean): string {
  const shell = front
    ? 'M2 22Q2 8 16 8H78Q104 10 116 46Q120 62 118 78Q117 88 106 88H10Q2 88 2 80Z'
    : 'M2 22Q2 8 16 8H104Q118 8 118 22V80Q118 88 110 88H10Q2 88 2 80Z';
  return `
    <svg class="wagon-art" viewBox="0 0 120 110" aria-hidden="true">
      <path d="M-4 82H124" stroke="${DARK}" stroke-width="7"/>
      <path d="${shell}" fill="${color}"/>
      <rect x="${front ? 12 : 17}" y="18" width="${front ? 78 : 86}" height="50" rx="10" fill="${GLASS}"/>
      <path d="M3 77H117" stroke="#ffffff" stroke-width="6" opacity=".85"/>
      ${front ? '<circle cx="109" cy="66" r="5" fill="#fff27a"/>' : ''}
      <g fill="${DARK}"><circle cx="30" cy="94" r="12"/><circle cx="90" cy="94" r="12"/></g>
      <g fill="#cfc9e0"><circle cx="30" cy="94" r="4.5"/><circle cx="90" cy="94" r="4.5"/></g>
    </svg>`;
}
