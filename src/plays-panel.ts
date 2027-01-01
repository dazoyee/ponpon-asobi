import { games } from './games';
import { el } from './lib/dom';
import { dateOf, erasePlays, loadPlays, SHORT_SECONDS, statsOf, toCsv, type Play } from './lib/plays';

function duration(seconds: number): string {
  if (seconds < 60) return `${seconds}秒`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes}分` : `${Math.floor(minutes / 60)}時間${minutes % 60}分`;
}

function summary(plays: readonly Play[]): string {
  if (plays.length === 0) return 'まだ記録はありません。';
  const first = new Date(Math.min(...plays.map(({ start }) => start)));
  const since = first.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' });
  const days = new Set(plays.map(({ start }) => dateOf(start))).size;
  return `${since}から、遊んだ日は ${days}日、合わせて ${plays.length}回、${duration(statsOf(plays).seconds)}。`;
}

/** 長く遊んだ順に並べる。一度も遊んでいない遊びも、気づけるように残す。 */
function rows(plays: readonly Play[]): string {
  return games
    .map((game) => ({ game, stats: statsOf(plays.filter((play) => play.game === game.id)) }))
    .sort((a, b) => b.stats.seconds - a.stats.seconds)
    .map(({ game, stats }) => {
      const cheered = game.endless ? '−' : stats.cheered;
      return `<tr><th scope="row">${game.title}</th><td>${stats.plays}</td><td>${duration(stats.seconds)}</td><td>${cheered}</td><td>${stats.short}</td></tr>`;
    })
    .join('');
}

/** iPhone では共有の画面を開く。共有できない環境ではダウンロードする。 */
async function exportFile(plays: readonly Play[]): Promise<void> {
  const file = new File([toCsv(plays, games)], `ponpon-asobi-${dateOf(Date.now())}.csv`, { type: 'text/csv' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      // 共有の画面を閉じただけなら、何もしない。
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  const link = el('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

/** 遊んだ記録の一覧。update を呼ぶと、いまの記録で描き直す。 */
export function createPlaysPanel(signal: AbortSignal): { panel: HTMLElement; update: () => void } {
  const panel = el(
    'div',
    'plays',
    `
    <p class="plays-summary"></p>
    <div class="plays-body">
      <details>
        <summary>遊びごとに見る</summary>
        <table>
          <thead><tr><th scope="col">遊び</th><th scope="col">回数</th><th scope="col">時間</th><th scope="col">できた</th><th scope="col">すぐ<br>やめた</th></tr></thead>
          <tbody></tbody>
        </table>
        <p>「できた」は、できたときの紙ふぶきが 1 度でも出た回数です。「すぐやめた」は、${SHORT_SECONDS} 秒たたずに終えた回数です。</p>
      </details>
      <div class="plays-actions">
        <button type="button" class="plays-export">CSV で書き出す</button>
        <button type="button" class="plays-erase">記録を消す</button>
      </div>
    </div>`,
  );

  const update = () => {
    const plays = loadPlays();
    panel.querySelector('.plays-summary')!.textContent = summary(plays);
    panel.querySelector('tbody')!.innerHTML = rows(plays);
    panel.querySelector<HTMLElement>('.plays-body')!.hidden = plays.length === 0;
  };
  panel.querySelector('.plays-export')!.addEventListener('click', () => void exportFile(loadPlays()), { signal });
  panel.querySelector('.plays-erase')!.addEventListener(
    'click',
    () => {
      if (!confirm('遊んだ記録をすべて消します。元には戻せません。')) return;
      erasePlays();
      update();
    },
    { signal },
  );
  return { panel, update };
}
