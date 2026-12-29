import { describe, expect, it } from 'vitest';
import { followRoute } from '../../src/lib/route';

/** 右へ 100 進み、上へ折り返して、左へ 100 戻る道。1 つの番号が 10 に当たる。 */
const route = [
  ...Array.from({ length: 11 }, (_, i) => ({ x: i * 10, y: 100 })),
  ...Array.from({ length: 9 }, (_, i) => ({ x: 100, y: 90 - i * 10 })),
  ...Array.from({ length: 11 }, (_, i) => ({ x: 100 - i * 10, y: 0 })),
];

describe('followRoute', () => {
  it('指に合わせて、道の上を前にも後ろにも動く', () => {
    expect(followRoute(route, 0, { x: 52, y: 100 }, 3)).toBe(5);
    expect(followRoute(route, 5, { x: 18, y: 100 }, 3)).toBe(2);
  });

  it('指が道から外れても、いちばん近い道の上に置く', () => {
    expect(followRoute(route, 0, { x: 40, y: 160 }, 3)).toBe(4);
  });

  it('折り返した先の道に指を置いても、途中を飛ばさない', () => {
    expect(followRoute(route, 2, { x: 20, y: 0 }, 3)).toBe(2);
  });

  it('道の終わりを越えない', () => {
    expect(followRoute(route, route.length - 2, { x: -80, y: 0 }, 6)).toBe(route.length - 1);
  });
});
