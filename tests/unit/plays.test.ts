import { describe, expect, it } from 'vitest';
import { statsOf, toCsv, type Play } from '../../src/lib/plays';

const play = (rest: Partial<Play>): Play => ({ game: 'shapes', start: 0, seconds: 60, touches: 5, cheers: 1, ...rest });

describe('statsOf', () => {
  it('回数・時間・できた回・すぐやめた回を数える', () => {
    const plays = [play({ cheers: 3 }), play({ seconds: 9, cheers: 0 }), play({ seconds: 10, cheers: 0 })];
    expect(statsOf(plays)).toEqual({ plays: 3, seconds: 79, cheered: 1, short: 1 });
  });

  it('記録がなければ、すべて 0 になる', () => {
    expect(statsOf([])).toEqual({ plays: 0, seconds: 0, cheered: 0, short: 0 });
  });
});

describe('toCsv', () => {
  const games = [
    { id: 'shapes', title: 'かたち' },
    { id: 'music', title: 'おんがく', endless: true },
  ];

  it('端末の時刻と遊びの名前で、1 行に 1 回分を書く', () => {
    const start = new Date(2027, 0, 2, 9, 5, 7).getTime();
    expect(toCsv([play({ start })], games)).toBe(
      '\uFEFF始めた時刻,遊び,遊んだ秒数,触った回数,できた回数\r\n2027-01-02 09:05:07,かたち,60,5,1\r\n',
    );
  });

  it('紙ふぶきのない遊びは、できた回数を空にする', () => {
    expect(toCsv([play({ game: 'music', cheers: 0 })], games)).toMatch(/おんがく,60,5,\r\n$/);
  });

  it('なくなった遊びの記録は、id で残す', () => {
    expect(toCsv([play({ game: 'old' })], games)).toContain(',old,60,5,1');
  });
});
