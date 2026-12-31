import { appendFile, cp } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test as base, type Page } from '@playwright/test';
import { preview } from 'vite';

declare global {
  interface Window {
    sameLoad?: boolean;
    switched?: boolean;
  }
}

/** 配信中のファイルを書き換えるため、ほかのテストと分けた写しを配信する。 */
const test = base.extend<{ release: () => Promise<void> }>({
  release: async ({ page }, use, info) => {
    const site = info.outputPath('site');
    await cp('dist', site, { recursive: true });
    const server = await preview({
      configFile: false,
      logLevel: 'silent',
      base: '/ponpon-asobi/',
      build: { outDir: site },
      preview: { port: 4320 + info.parallelIndex, strictPort: true },
    });
    await page.goto(server.resolvedUrls!.local[0]!);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.evaluate(() => {
      window.sameLoad = true;
      navigator.serviceWorker.addEventListener('controllerchange', () => (window.switched = true));
    });
    await use(() => appendFile(join(site, 'sw.js'), '\n// new version'));
    await server.close();
  },
});

/** ほかのアプリから戻ってきたときの合図を送る。 */
const comeBack = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

const reloaded = (page: Page) =>
  expect.poll(() => page.evaluate(() => window.sameLoad ?? false).catch(() => true)).toBe(false);

test('最初の画面に戻ってきたときに新しい版があれば、自動で切り替わる', async ({ page, release }) => {
  await release();
  await comeBack(page);
  await reloaded(page);
  await expect(page.getByRole('button', { name: 'ふうせん' })).toBeVisible();
});

test('遊んでいる途中では切り替えず、最初の画面に戻ると切り替わる', async ({ page, release }) => {
  await page.getByRole('button', { name: 'ふうせん', exact: true }).tap();
  const stage = page.getByRole('region', { name: 'ふうせん' });
  await expect(stage).toBeVisible();
  await release();
  await comeBack(page);
  await expect.poll(() => page.evaluate(() => window.switched)).toBe(true);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.sameLoad)).toBe(true);
  await expect(stage).toBeVisible();

  await stage.getByRole('button', { name: 'もどる' }).tap();
  await reloaded(page);
  await expect(page.getByRole('button', { name: 'ふうせん' })).toBeVisible();
});
