import { describe, expect, it } from 'vitest';
import { pickOther, sample, shuffle } from '../../src/lib/random';

describe('random', () => {
  it('shuffle は中身を変えず、元の配列も壊さない', () => {
    const items = [1, 2, 3, 4, 5];
    expect(shuffle(items).toSorted()).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });

  it('sample は重複なしで選ぶ', () => {
    const chosen = sample(['a', 'b', 'c', 'd'], 3);
    expect(new Set(chosen).size).toBe(3);
  });

  it('pickOther は直前と同じものを選ばない', () => {
    for (let i = 0; i < 100; i++) expect(pickOther([1, 2, 3], 2)).not.toBe(2);
  });

  it('pickOther はほかに候補がなければ同じものを返す', () => {
    expect(pickOther(['only'], 'only')).toBe('only');
  });
});
