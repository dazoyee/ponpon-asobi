import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

interface Play {
  game: string;
  seconds: number;
  touches: number;
  cheers: number;
}

const saved = (page: Page): Promise<Play[]> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('ponpon-asobi:plays') ?? '[]'));

async function open(page: Page, title: string) {
  await page.getByRole('button', { name: title, exact: true }).tap();
  const stage = page.getByRole('region', { name: title });
  await expect(stage).toBeVisible();
  return stage;
}

async function goBack(page: Page) {
  await page.getByRole('button', { name: 'もどる' }).tap();
  await expect(page.locator('.stage')).toHaveCount(0);
}

/** 長押しを待たずに開けるよう、キーボードと同じ操作を使う。 */
async function openParent(page: Page) {
  await page.getByRole('button', { name: /おうちの方へ/ }).dispatchEvent('click');
  return page.getByRole('dialog');
}

/** ほかのアプリへ移る、戻ってくる、の合図を送る。 */
const setVisibility = (page: Page, state: DocumentVisibilityState) =>
  page.evaluate((value) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);

test('遊んだ記録が、保護者向けの画面に出る', async ({ page }) => {
  await page.goto('./');
  let dialog = await openParent(page);
  await expect(dialog).toContainText('まだ記録はありません');
  await expect(dialog.getByRole('button', { name: 'CSV で書き出す' })).toBeHidden();
  await dialog.getByRole('button', { name: 'とじる' }).tap();

  const stage = await open(page, 'かず');
  await page.waitForTimeout(600);
  for (const fruit of await stage.locator('.fruit').all()) await fruit.tap();
  await expect(stage.locator('.scrap').first()).toBeAttached({ timeout: 3000 });
  await goBack(page);
  await open(page, 'おえかき');
  await goBack(page);
  await page.reload();

  dialog = await openParent(page);
  await expect(dialog.locator('.plays-summary')).toContainText('遊んだ日は 1日、合わせて 2回');
  await dialog.getByText('遊びごとに見る').tap();
  const row = (title: string) => dialog.getByRole('row').filter({ has: page.getByRole('rowheader', { name: title }) });
  await expect(row('かず').getByRole('cell')).toHaveText(['1', /^\d+秒$/, '1', '1']);
  await expect(row('おえかき').getByRole('cell')).toHaveText(['1', /^\d+秒$/, '−', '1']);
  await expect(row('ふうせん').getByRole('cell')).toHaveText(['0', '0秒', '0', '0']);
  const fits = await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth);
  expect(fits).toBe(true);
});

test('「もどる」を押さずに終えた回も残り、すぐに戻れば同じ回として続く', async ({ page }) => {
  await page.goto('./');
  const stage = await open(page, 'ばあ');
  await stage.locator('.theater').dispatchEvent('pointerdown');
  await setVisibility(page, 'hidden');
  expect(await saved(page)).toMatchObject([{ game: 'peekaboo', touches: 1 }]);

  await setVisibility(page, 'visible');
  await stage.locator('.theater').dispatchEvent('pointerdown');
  await setVisibility(page, 'hidden');
  expect(await saved(page)).toMatchObject([{ game: 'peekaboo', touches: 2 }]);
});

test('置いたままの時間は数えず、長く離れたあとは別の回になる', async ({ page }) => {
  await page.clock.install({ time: '2027-01-01T10:00:00' });
  await page.goto('./');
  const stage = await open(page, 'ばあ');
  await page.clock.pauseAt('2027-01-01T11:00:00');
  await setVisibility(page, 'hidden');
  await page.clock.pauseAt('2027-01-01T15:00:00');
  await setVisibility(page, 'visible');
  // 戻ってきても、触るまでは新しい回にしない。
  await setVisibility(page, 'hidden');
  expect(await saved(page)).toMatchObject([{ seconds: 30, touches: 0 }]);

  await setVisibility(page, 'visible');
  await stage.locator('.theater').dispatchEvent('pointerdown');
  await page.clock.runFor(5000);
  await setVisibility(page, 'hidden');
  expect(await saved(page)).toMatchObject([
    { seconds: 30, touches: 0 },
    { seconds: 5, touches: 1 },
  ]);
});

test('切にすると記録せず、消すと残っていた記録もなくなる', async ({ page }) => {
  await page.goto('./');
  await open(page, 'ふうせん');
  await goBack(page);

  const dialog = await openParent(page);
  await dialog.locator('.toggle', { hasText: '記録を残す' }).locator('input').uncheck();
  await dialog.getByRole('button', { name: 'とじる' }).tap();
  await open(page, 'どうぶつ');
  await goBack(page);
  expect(await saved(page)).toMatchObject([{ game: 'balloons' }]);

  await openParent(page);
  const erase = dialog.getByRole('button', { name: '記録を消す' });
  page.once('dialog', (question) => void question.dismiss());
  await erase.tap();
  expect(await saved(page)).toHaveLength(1);
  page.once('dialog', (question) => void question.accept());
  await erase.tap();
  await expect(dialog).toContainText('まだ記録はありません');
  expect(await saved(page)).toEqual([]);
});

test('記録を CSV にして、共有の画面へ渡す', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = async (data) => {
      const file = data!.files![0]!;
      document.title = JSON.stringify([file.name, await file.text()]);
    };
  });
  await page.goto('./');
  await open(page, 'ふうせん');
  await goBack(page);
  const dialog = await openParent(page);
  await dialog.getByRole('button', { name: 'CSV で書き出す' }).tap();
  await expect(page).toHaveTitle(/ponpon-asobi-\d{4}-\d{2}-\d{2}\.csv.*ふうせん/);
});

test('共有できない環境では、CSV をダウンロードする', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.canShare = () => false;
  });
  await page.goto('./');
  await open(page, 'ふうせん');
  await goBack(page);
  const dialog = await openParent(page);
  const waiting = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'CSV で書き出す' }).tap();
  const download = await waiting;
  expect(download.suggestedFilename()).toMatch(/^ponpon-asobi-\d{4}-\d{2}-\d{2}\.csv$/);
  expect(await readFile(await download.path(), 'utf8')).toMatch(/^\uFEFF始めた時刻,.*\r\n.*,ふうせん,\d+,0,0\r\n$/);
});
