import { distance, type Point } from './dom';

/**
 * 道の上で、いまの位置からたどって at にいちばん近づける点の番号を返す。
 * 道全体ではなく近くだけを探すので、折り返した先の道へ飛び移らない。
 */
export function followRoute(route: readonly Point[], from: number, at: Point, lookahead = 6): number {
  let best = from;
  for (;;) {
    let next = best;
    const last = Math.min(route.length - 1, best + lookahead);
    for (let i = Math.max(0, best - lookahead); i <= last; i++) {
      if (distance(route[i]!, at) < distance(route[next]!, at)) next = i;
    }
    if (next === best) return best;
    best = next;
  }
}
