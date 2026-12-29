export function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** 重複なしで count 個を選ぶ。 */
export function sample<T>(items: readonly T[], count: number): T[] {
  return shuffle(items).slice(0, count);
}

/** except 以外から 1 つ選ぶ。同じものが続けて出るのを防ぐために使う。 */
export function pickOther<T>(items: readonly T[], except?: T): T {
  const candidates = items.filter((item) => item !== except);
  const pool = candidates.length > 0 ? candidates : items;
  return pool[Math.floor(Math.random() * pool.length)]!;
}
