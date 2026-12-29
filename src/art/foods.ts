export interface Food {
  name: string;
  body: string;
}

const leaf = '#4a9e46';

export const foods: readonly Food[] = [
  {
    name: 'りんご',
    body: `
      <path d="M50 28Q49 16 57 8" fill="none" stroke="#7c4a2d" stroke-width="6" stroke-linecap="round"/>
      <path d="M56 21Q66 6 82 13Q74 29 56 21Z" fill="${leaf}"/>
      <path d="M50 31C36 19 11 27 12 53C13 78 33 95 50 87C67 95 87 78 88 53C89 27 64 19 50 31Z" fill="#e2392d"/>
      <ellipse cx="28" cy="48" rx="6" ry="11" fill="#ffffff" opacity=".4" transform="rotate(18 28 48)"/>`,
  },
  {
    name: 'ばなな',
    body: `
      <path d="M20 19C12 60 44 92 85 82C91 80 91 71 85 70C58 68 42 50 37 18C34 11 22 11 20 19Z" fill="#ffd42e"/>
      <path d="M28 24C26 54 48 78 80 77" fill="none" stroke="#e0a912" stroke-width="4" stroke-linecap="round"/>
      <path d="M23 15L25 7L34 7L35 15Z" fill="#7c4a2d" stroke="#7c4a2d" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="87" cy="76" r="5" fill="#7c4a2d"/>`,
  },
  {
    name: 'いちご',
    body: `
      <path d="M50 93C28 84 9 56 16 38C22 22 78 22 84 38C91 56 72 84 50 93Z" fill="#ee3f4d"/>
      <g fill="#ffe08a"><ellipse cx="33" cy="48" rx="2.6" ry="4"/><ellipse cx="50" cy="45" rx="2.6" ry="4"/><ellipse cx="67" cy="48" rx="2.6" ry="4"/><ellipse cx="41" cy="61" rx="2.6" ry="4"/><ellipse cx="59" cy="61" rx="2.6" ry="4"/><ellipse cx="50" cy="76" rx="2.6" ry="4"/></g>
      <path d="M50 10L56 24L76 20L66 33L74 40L56 36L50 46L44 36L26 40L34 33L24 20L44 24Z" fill="${leaf}" stroke="${leaf}" stroke-width="4" stroke-linejoin="round"/>`,
  },
  {
    name: 'にんじん',
    body: `
      <g fill="${leaf}"><ellipse cx="50" cy="17" rx="7" ry="15"/><ellipse cx="37" cy="21" rx="6" ry="14" transform="rotate(-32 37 21)"/><ellipse cx="63" cy="21" rx="6" ry="14" transform="rotate(32 63 21)"/></g>
      <path d="M50 96C40 86 24 50 28 38C32 27 68 27 72 38C76 50 60 86 50 96Z" fill="#f7822b"/>
      <path d="M31 48h14M56 58h11M39 70h10" stroke="#cf5d10" stroke-width="4" stroke-linecap="round"/>`,
  },
  {
    name: 'おにぎり',
    body: `
      <path d="M50 11C59 11 64 17 68 25L91 68C97 81 90 90 77 90H23C10 90 3 81 9 68L32 25C36 17 41 11 50 11Z" fill="#ffffff"/>
      <path d="M31 58H69V90H31Z" fill="#24382f"/>
      <g fill="#d8d3e2"><circle cx="44" cy="28" r="2.4"/><circle cx="57" cy="36" r="2.4"/><circle cx="37" cy="46" r="2.4"/><circle cx="21" cy="72" r="2.4"/><circle cx="79" cy="74" r="2.4"/></g>`,
  },
  {
    name: 'ぶどう',
    body: `
      <path d="M50 24V8" stroke="#7c4a2d" stroke-width="6" stroke-linecap="round"/>
      <path d="M52 19Q62 3 80 11Q74 29 52 19Z" fill="${leaf}"/>
      <g fill="#7b4fc0"><circle cx="26" cy="36" r="13"/><circle cx="50" cy="33" r="13"/><circle cx="74" cy="36" r="13"/><circle cx="38" cy="56" r="13"/><circle cx="62" cy="56" r="13"/><circle cx="50" cy="78" r="13"/></g>
      <g fill="#ffffff" opacity=".4"><circle cx="22" cy="32" r="3.5"/><circle cx="46" cy="29" r="3.5"/><circle cx="70" cy="32" r="3.5"/><circle cx="34" cy="52" r="3.5"/><circle cx="58" cy="52" r="3.5"/><circle cx="46" cy="74" r="3.5"/></g>`,
  },
  {
    name: 'みかん',
    body: `
      <ellipse cx="50" cy="56" rx="42" ry="36" fill="#ff9a1f"/>
      <path d="M50 24Q60 8 78 15Q70 33 50 24Z" fill="${leaf}"/>
      <circle cx="50" cy="25" r="5" fill="#3a7d38"/>
      <g fill="#dd7a0a"><circle cx="30" cy="66" r="2.4"/><circle cx="45" cy="78" r="2.4"/><circle cx="68" cy="70" r="2.4"/><circle cx="74" cy="52" r="2.4"/></g>
      <ellipse cx="27" cy="46" rx="6" ry="9" fill="#ffffff" opacity=".4" transform="rotate(30 27 46)"/>`,
  },
  {
    name: 'ぱん',
    body: `
      <path d="M14 46C2 34 12 14 32 14H68C88 14 98 34 86 46V80Q86 88 78 88H22Q14 88 14 80Z" fill="#c67a35"/>
      <path d="M23 43C12 36 20 23 33 23H67C80 23 88 36 77 43V74Q77 79 72 79H28Q23 79 23 74Z" fill="#ffe7bd"/>`,
  },
];

export function foodNamed(name: string): Food {
  const found = foods.find((food) => food.name === name);
  if (!found) throw new Error(`unknown food: ${name}`);
  return found;
}

export function drawFood(food: Food): string {
  return `<svg class="food" viewBox="0 0 100 100" aria-hidden="true">${food.body}</svg>`;
}
