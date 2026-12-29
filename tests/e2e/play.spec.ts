import { expect, test, type Locator, type Page } from '@playwright/test';

const GAMES = ['ふうせん', 'どうぶつ', 'かたち', 'かず', 'ばあ', 'ごはん', 'おえかき', 'おんがく'];

async function centerOf(target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error('画面に表示されていない要素です');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function drag(page: Page, from: Locator, to: { x: number; y: number }) {
  const start = await centerOf(from);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 12 });
  await page.mouse.up();
}

async function open(page: Page, title: string) {
  await page.getByRole('button', { name: title, exact: true }).tap();
  const stage = page.getByRole('region', { name: title });
  await expect(stage).toBeVisible();
  // 画面が開く演出が終わるまで待つ。
  await page.waitForTimeout(600);
  return stage;
}

let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

test('8 つの遊びが、画面からはみ出さずに並ぶ', async ({ page }) => {
  const { width, height } = page.viewportSize()!;
  for (const title of GAMES) {
    const box = (await page.getByRole('button', { name: title, exact: true }).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(height + 1);
    expect(Math.min(box.width, box.height)).toBeGreaterThan(80);
  }
});

test('すべての遊びを開いて、最初の画面へ戻れる', async ({ page }) => {
  for (const title of GAMES) {
    const stage = await open(page, title);
    await page.getByRole('button', { name: 'もどる' }).tap();
    await expect(stage).toHaveCount(0);
  }
});

test('ふうせん: 触ると割れて、色の名前が出る', async ({ page }) => {
  const stage = await open(page, 'ふうせん');
  const balloon = stage.locator('.balloon').nth(1);
  const color = (await balloon.getAttribute('aria-label'))!.split('の ')[0]!;
  await balloon.dispatchEvent('pointerdown', { clientX: 100, clientY: 100 });
  await expect(stage.locator('.float-word')).toHaveText(color);
  await expect(balloon).toBeHidden();
  await expect(balloon).toBeVisible();
});

test('どうぶつ: 4 匹に触ると、次の 4 匹に替わる', async ({ page }) => {
  const stage = await open(page, 'どうぶつ');
  const names = () => stage.locator('.patch b').allTextContents();
  const before = await names();
  expect(before).toHaveLength(4);
  for (const patch of await stage.locator('.patch').all()) await patch.tap();
  await expect.poll(names).not.toEqual(before);
  const next = await names();
  expect(next.filter((name) => before.includes(name))).toEqual([]);
});

test('かたち: 穴の近くへ運ぶとはまり、遠いと元に戻る', async ({ page }) => {
  const stage = await open(page, 'かたち');
  const piece = stage.locator('.shape-piece');
  const hole = stage.locator('.shape-slot:not(.shape-piece)');
  const home = await centerOf(piece);

  await drag(page, piece, { x: home.x + 90, y: home.y });
  await expect.poll(async () => Math.round((await centerOf(piece)).x)).toBe(Math.round(home.x));
  await expect(piece).not.toHaveClass(/locked/);

  const target = await centerOf(hole);
  const nearby = { x: target.x + 30, y: target.y + 25 };
  await drag(page, piece, nearby);
  await expect(piece).toHaveClass(/locked/);
  await expect.poll(async () => Math.abs((await centerOf(piece)).y - target.y) < 1).toBe(true);
  await expect(stage.locator('.shape-piece')).toHaveCount(2, { timeout: 6000 });
});

test('かたち: 戻っている途中のピースも、つかみ直して運べる', async ({ page }) => {
  const stage = await open(page, 'かたち');
  const piece = stage.locator('.shape-piece');
  const target = await centerOf(stage.locator('.shape-slot:not(.shape-piece)'));
  const home = await centerOf(piece);

  await page.mouse.move(home.x, home.y);
  await page.mouse.down();
  await page.mouse.move(home.x + 70, home.y, { steps: 4 });
  await page.mouse.up();
  // 戻る演出が終わるのを待たずに、もう一度つかむ。
  await page.mouse.move(home.x + 20, home.y);
  await page.mouse.down();
  await page.mouse.move(target.x, target.y);
  await page.mouse.up();
  await expect(piece).toHaveClass(/locked/, { timeout: 1000 });
});

test('かず: 触った数がかごに出て、次の問題に進む', async ({ page }) => {
  const stage = await open(page, 'かず');
  const fruits = stage.locator('.fruit');
  await expect(fruits).toHaveCount(2);
  await fruits.nth(0).tap();
  await expect(stage.locator('.basket-count')).toHaveText('1');
  await fruits.nth(1).tap();
  await expect(stage.locator('.basket-count')).toHaveText('2');
  await expect(fruits).toHaveCount(3, { timeout: 6000 });
});

test('ばあ: 触ると顔が出て、しばらくすると別の動物が隠れる', async ({ page }) => {
  const stage = await open(page, 'ばあ');
  const theater = stage.locator('.theater');
  await expect(theater).toContainText('いないいない');
  await theater.tap();
  await expect(theater).toContainText('ばあ！');
  await expect(theater).toContainText('いないいない', { timeout: 6000 });
});

test('ごはん: 引っぱっても、触るだけでも食べて、次の動物に替わる', async ({ page }) => {
  const stage = await open(page, 'ごはん');
  const servings = stage.locator('.serving');
  await drag(page, servings.nth(0), await centerOf(stage.locator('.guest')));
  await expect(servings.nth(0)).toHaveClass(/is-eaten/);
  await servings.nth(1).tap();
  await expect(servings.nth(1)).toHaveClass(/is-eaten/);
  await servings.nth(2).tap();
  await expect(servings.nth(2)).toHaveClass(/is-eaten/);
  await expect(stage.locator('.is-eaten')).toHaveCount(0, { timeout: 7000 });
  await expect(servings).toHaveCount(3);
});

test('おえかき: 描いた線が残り、消すと白紙に戻る', async ({ page }) => {
  const stage = await open(page, 'おえかき');
  const inked = () =>
    stage.locator('canvas').first().evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
      return data.some((value) => value > 0);
    });
  expect(await inked()).toBe(false);
  const { width, height } = page.viewportSize()!;
  await page.getByRole('button', { name: 'あか' }).tap();
  await page.mouse.move(width * 0.3, height * 0.4);
  await page.mouse.down();
  await page.mouse.move(width * 0.7, height * 0.6, { steps: 8 });
  await page.mouse.up();
  expect(await inked()).toBe(true);
  await page.getByRole('button', { name: 'けす' }).tap();
  await expect.poll(inked).toBe(false);
});

test('おんがく: 指をすべらせると、通った音が順に鳴る', async ({ page }) => {
  const stage = await open(page, 'おんがく');
  const bars = stage.locator('.bar');
  const from = await centerOf(bars.nth(0));
  const to = await centerOf(bars.nth(3));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 30 });
  await page.mouse.up();
  for (let i = 0; i < 4; i++) await expect(bars.nth(i)).toHaveClass(/is-ringing/);
  await expect(bars.nth(5)).not.toHaveClass(/is-ringing/);
});

test('保護者向けの画面は長押しでだけ開き、設定が残る', async ({ page }) => {
  const opener = page.getByRole('button', { name: /おうちの方へ/ });
  const dialog = page.getByRole('dialog');
  await opener.tap();
  await page.waitForTimeout(1700);
  await expect(dialog).toBeHidden();

  const at = await centerOf(opener);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await expect(dialog).toBeVisible({ timeout: 3000 });
  await page.mouse.up();

  const voice = page.locator('.toggle', { hasText: '言葉の読み上げ' }).locator('input');
  await expect(voice).toBeChecked();
  await voice.uncheck();
  await page.getByRole('button', { name: 'とじる' }).tap();
  await expect(dialog).toBeHidden();

  await page.reload();
  await expect(voice).not.toBeChecked();
});
