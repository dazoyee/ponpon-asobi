export interface Game {
  id: string;
  /** 画面と読み上げの両方に使う名前。 */
  title: string;
  color: string;
  /** 背景色の上で読みやすい文字色。 */
  textColor: string;
  icon: string;
  /** 「できた」の区切りがなく、紙ふぶきが出ない遊び。 */
  endless?: boolean;
  /** field に遊びを組み立てる。signal が中断されたら、処理をすべて止める。 */
  mount: (field: HTMLElement, signal: AbortSignal) => void;
}

export const INK = '#2b2440';
export const PAPER = '#ffffff';
