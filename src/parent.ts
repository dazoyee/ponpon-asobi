import { el } from './lib/dom';
import { changeSetting, settings, type Settings } from './lib/settings';
import { hasJapaneseVoice } from './lib/voice';
import { createPlaysPanel } from './plays-panel';

function toggle(key: keyof Settings, label: string, signal: AbortSignal): HTMLElement {
  const row = el('label', 'toggle', `<span>${label}</span>`);
  const input = el('input');
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  input.checked = settings[key];
  input.addEventListener('change', () => changeSetting(key, input.checked), { signal });
  row.append(input);
  return row;
}

/** 保護者向けの設定と案内。 */
export function createParentDialog(signal: AbortSignal): { dialog: HTMLDialogElement; open: () => void } {
  const dialog = el(
    'dialog',
    'parent',
    `
    <h2 id="parent-title" tabindex="-1" autofocus>おうちの方へ</h2>
    <div class="toggles"></div>
    <p class="voice-note" hidden>日本語の読み上げ音声が見つかりません。言葉は文字で表示します。</p>

    <section class="add-to-home">
      <h3>ホーム画面に追加する</h3>
      <ol>
        <li>Safari の「共有」を押す</li>
        <li>「ホーム画面に追加」を選ぶ</li>
      </ol>
      <p>追加したアイコンから開くと、全画面で遊べます。</p>
    </section>

    <section>
      <h3>ほかのアプリを触らせない</h3>
      <p>iPhone の「アクセスガイド」を使うと、この画面から出られなくなります。</p>
      <ol>
        <li>「設定」→「アクセシビリティ」→「アクセスガイド」をオンにして、パスコードを決める</li>
        <li>このアプリを開き、サイドボタンを素早く 3 回押して「開始」を押す</li>
        <li>終えるときは、もう一度 3 回押してパスコードを入れる</li>
      </ol>
      <p>ホームボタンがある機種では、サイドボタンの代わりにホームボタンを押します。</p>
    </section>

    <section>
      <h3>音が出ないとき</h3>
      <p>消音モードを解除して、音量を上げてください。</p>
    </section>

    <section class="play-record">
      <h3>遊んだ記録</h3>
      <p>どの遊びをどれだけ遊んだかを、この端末の中だけに残します。外へは送信しません。</p>
    </section>

    <section>
      <h3>このアプリについて</h3>
      <p>広告、課金、ほかのサイトへのリンクはありません。一度開いたあとは、通信がなくても遊べます。</p>
    </section>

    <form method="dialog"><button class="close">とじる</button></form>`,
  );
  dialog.setAttribute('aria-labelledby', 'parent-title');
  dialog
    .querySelector('.toggles')!
    .append(toggle('sound', '効果音', signal), toggle('voice', '言葉の読み上げ', signal));

  const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  dialog.querySelector<HTMLElement>('.add-to-home')!.hidden = installed;

  const plays = createPlaysPanel(signal);
  dialog.querySelector('.play-record')!.append(toggle('record', '記録を残す', signal), plays.panel);

  const note = dialog.querySelector<HTMLElement>('.voice-note')!;
  const open = () => {
    // 音声の一覧は読み込みが遅れることがあるため、開くたびに確かめる。
    note.hidden = hasJapaneseVoice();
    plays.update();
    dialog.showModal();
  };
  return { dialog, open };
}
