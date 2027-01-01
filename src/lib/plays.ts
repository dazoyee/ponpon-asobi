import type { Game } from '../games/game';
import { settings } from './settings';

const KEY = 'ponpon-asobi:plays';
/** 1 回分は 80 文字ほどなので、localStorage の上限には十分に余裕がある。 */
const MAX_PLAYS = 5000;
/** 触らない時間は、ここまでを遊んだ時間に数える。置いたままの時間を含めないため。 */
const IDLE_MS = 30_000;
/** ほかのアプリや画面の消灯から、これより後に戻ってきたら、別の回として数える。 */
const SAME_PLAY_MS = 300_000;
/** 遊んだ時間がこれより短い回は、すぐやめたとみなす。 */
export const SHORT_SECONDS = 10;

/** 遊びを開いてから離れるまでの 1 回分。 */
export interface Play {
  /** 遊びの id。 */
  game: string;
  /** 始めた時刻（ミリ秒）。回の見分けにも使う。 */
  start: number;
  seconds: number;
  touches: number;
  /** できたときの紙ふぶきが出た回数。 */
  cheers: number;
}

function isPlay(value: unknown): value is Play {
  if (typeof value !== 'object' || value === null) return false;
  const { game, start, seconds, touches, cheers } = value as Record<keyof Play, unknown>;
  return typeof game === 'string' && [start, seconds, touches, cheers].every(Number.isFinite);
}

export function loadPlays(): Play[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter(isPlay) : [];
  } catch {
    return [];
  }
}

/** 同じ回が保存済みなら置き換える。 */
function savePlay(play: Play): void {
  const plays = loadPlays();
  const index = plays.findLastIndex(({ start }) => start === play.start);
  if (index >= 0) plays[index] = play;
  else plays.push(play);
  try {
    localStorage.setItem(KEY, JSON.stringify(plays.slice(-MAX_PLAYS)));
  } catch {
    // 保存できない環境では記録をあきらめる。遊びは続けられる。
  }
}

export function erasePlays(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 保存できない環境には、消す記録もない。
  }
}

/** field での遊びを、signal が中断されるまで記録する。「もどる」を押さずに終えた回も残す。 */
export function trackPlay(field: HTMLElement, game: string, signal: AbortSignal): void {
  if (!settings.record) return;
  const begin = (): Play => ({ game, start: Date.now(), seconds: 0, touches: 0, cheers: 0 });
  let play: Play | null = begin();
  let last = Date.now();

  const addTime = () => {
    const now = Date.now();
    if (play) play.seconds += Math.min(now - last, IDLE_MS) / 1000;
    last = now;
  };
  const save = () => {
    addTime();
    if (play) savePlay({ ...play, seconds: Math.round(play.seconds) });
  };

  field.addEventListener(
    'pointerdown',
    () => {
      addTime();
      play ??= begin();
      play.touches += 1;
    },
    { capture: true, signal },
  );
  // 長く描き続けた線の時間も数える。
  field.addEventListener('pointerup', addTime, { capture: true, signal });
  field.addEventListener('celebrate', () => play && (play.cheers += 1), { signal });
  // そのままアプリを終了されることがあるので、画面が隠れるたびに残す。
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState === 'hidden') {
        save();
        return;
      }
      if (Date.now() - last > SAME_PLAY_MS) play = null;
      last = Date.now();
    },
    { signal },
  );
  signal.addEventListener('abort', save, { once: true });
}

export interface Stats {
  plays: number;
  seconds: number;
  /** 1 度でも紙ふぶきが出た回の数。 */
  cheered: number;
  /** すぐやめた回の数。 */
  short: number;
}

export function statsOf(plays: readonly Play[]): Stats {
  return {
    plays: plays.length,
    seconds: plays.reduce((sum, { seconds }) => sum + seconds, 0),
    cheered: plays.filter(({ cheers }) => cheers > 0).length,
    short: plays.filter(({ seconds }) => seconds < SHORT_SECONDS).length,
  };
}

/** 端末の時刻で YYYY-MM-DD HH:MM:SS と書く。sv-SE の表記がこの形になる。 */
const timestamp = (ms: number) => new Date(ms).toLocaleString('sv-SE');
export const dateOf = (ms: number): string => timestamp(ms).slice(0, 10);

/** 1 行に 1 回分を書く。紙ふぶきのない遊びは、できた回数を空にする。 */
export function toCsv(plays: readonly Play[], games: readonly Pick<Game, 'id' | 'title' | 'endless'>[]): string {
  const rows = plays.map(({ game: id, start, seconds, touches, cheers }) => {
    const game = games.find((other) => other.id === id);
    return [timestamp(start), game?.title ?? id, seconds, touches, game?.endless ? '' : cheers];
  });
  const lines = [['始めた時刻', '遊び', '遊んだ秒数', '触った回数', 'できた回数'], ...rows];
  // 表計算ソフトで文字化けしないように、先頭に BOM を付ける。
  return `\uFEFF${lines.map((line) => `${line.join(',')}\r\n`).join('')}`;
}
