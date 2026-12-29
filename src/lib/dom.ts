export interface Point {
  x: number;
  y: number;
}

/** markup にはアプリ内の定数だけを渡す。外部入力は渡さない。 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  markup = '',
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (markup) node.innerHTML = markup;
  return node;
}

export function button(className: string, label: string, markup: string): HTMLButtonElement {
  const node = el('button', className, markup);
  node.type = 'button';
  node.setAttribute('aria-label', label);
  return node;
}

export function centerOf(node: Element): Point {
  const rect = node.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** クラスを付け直して CSS アニメーションを最初から再生する。 */
export function replay(node: Element, className: string): void {
  node.classList.remove(className);
  void node.getBoundingClientRect();
  node.classList.add(className);
}
