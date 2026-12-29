import { expect, test, type Page } from '@playwright/test';

interface Heard {
  spoken: string[];
  notes: number;
  audio?: AudioContext;
}
declare global {
  interface Window {
    heard: Heard;
  }
}

/** 読み上げの記録用の代役を置き、効果音は実物の AudioContext で鳴った数を数える。 */
async function listen(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const heard: Heard = { spoken: [], notes: 0 };
    window.heard = heard;
    class Utterance extends EventTarget {
      volume = 1;
      constructor(readonly text: string) {
        super();
      }
    }
    const synth = {
      speaking: false,
      pending: false,
      getVoices: () => [],
      cancel: () => {},
      speak: (utterance: Utterance) => {
        if (utterance.volume > 0) heard.spoken.push(utterance.text);
        utterance.dispatchEvent(new Event('start'));
      },
    };
    Object.defineProperty(window, 'speechSynthesis', { value: synth });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance });

    const createOscillator = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function (this: AudioContext) {
      heard.audio = this;
      heard.notes += 1;
      return createOscillator.call(this);
    };
  });
  await page.goto('./');
}

const spoken = (page: Page) => page.evaluate(() => window.heard.spoken);

test('遊びの名前と、触った動物の名前・鳴き声を読み上げ、効果音を鳴らす', async ({ page }) => {
  await listen(page);
  await page.getByRole('button', { name: 'どうぶつ' }).tap();
  await page.waitForTimeout(600);
  const patch = page.locator('.patch').first();
  const name = await patch.locator('b').textContent();
  await patch.tap();
  const words = await spoken(page);
  expect(words[0]).toBe('どうぶつ');
  expect(words.at(-1)).toMatch(new RegExp(`^${name}、`));
  expect(await page.evaluate(() => window.heard.notes)).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => window.heard.audio?.state)).toBe('running');
});

test('数を順番に読み上げ、最後に合計を言う', async ({ page }) => {
  await listen(page);
  await page.getByRole('button', { name: 'かず' }).tap();
  await page.waitForTimeout(600);
  await page.locator('.fruit').nth(0).tap();
  await page.locator('.fruit').nth(1).tap();
  expect(await spoken(page)).toEqual(['かず', 'いち', 'に', 'ぜんぶで、にこ']);
});

test('設定で切ると、効果音も読み上げも出ない', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('ponpon-asobi:settings', JSON.stringify({ sound: false, voice: false })),
  );
  await listen(page);
  await page.getByRole('button', { name: 'どうぶつ' }).tap();
  await page.waitForTimeout(600);
  await page.locator('.patch').first().tap();
  expect(await spoken(page)).toEqual([]);
  expect(await page.evaluate(() => window.heard.notes)).toBe(0);
});
