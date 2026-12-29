export function drawBalloon(fill: string): string {
  return `
    <svg class="balloon-art" viewBox="0 0 100 150" aria-hidden="true">
      <path d="M50 108Q42 126 52 146" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
      <path d="M50 98L41 111H59Z" fill="${fill}" stroke="${fill}" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="50" cy="52" rx="43" ry="49" fill="${fill}"/>
      <ellipse cx="32" cy="34" rx="8" ry="14" fill="#ffffff" opacity=".45" transform="rotate(24 32 34)"/>
    </svg>`;
}
