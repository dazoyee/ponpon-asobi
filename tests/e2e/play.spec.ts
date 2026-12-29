import { expect, test, type Locator, type Page } from '@playwright/test';

const GAMES = [
  'ふうせん',
  'どうぶつ',
  'かたち',
  'かず',
  'ばあ',
  'ごはん',
  'おえかき',
  'おんがく',
  'でんしゃ',
  'はみがき',
  'くるま',
  'いろわけ',
  'かくれんぼ',
  'おふろ',
  'はなび',
  'たまご',
];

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

/** targets がなくなるまで、先頭の 1 つに触り続ける。触った回数を返す。 */
async function tapAway(page: Page, targets: Locator, limit: number) {
  for (let taps = 0; taps < limit; taps++) {
    if ((await targets.count()) === 0) return taps;
    const at = await centerOf(targets.first());
    await page.touchscreen.tap(at.x, at.y);
  }
  await expect(targets).toHaveCount(0);
  return limit;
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

test('すべての遊びが、小さい画面でもはみ出さず、名前が 1 行に収まって並ぶ', async ({ page }) => {
  await expect(page.locator('.tile')).toHaveCount(GAMES.length);
  await page.evaluate(() => document.fonts.ready);
  for (const size of [page.viewportSize()!, { width: 375, height: 667 }, { width: 667, height: 375 }]) {
    await page.setViewportSize(size);
    for (const title of GAMES) {
      const tile = page.getByRole('button', { name: title, exact: true });
      const box = (await tile.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width + 1);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height + 1);
      expect(Math.min(box.width, box.height)).toBeGreaterThan(80);

      const name = await tile.locator('> b').evaluate((node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        const { left, right } = range.getBoundingClientRect();
        return { left, right, lines: range.getClientRects().length };
      });
      expect(name.lines).toBe(1);
      expect(name.left).toBeGreaterThanOrEqual(box.x);
      expect(name.right).toBeLessThanOrEqual(box.x + box.width);
    }
  }
});

test('すべての遊びを開いて、最初の画面へ戻れる', async ({ page }) => {
  test.slow();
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

test('でんしゃ: 引っぱっても、触るだけでも乗り、全員が乗ると走って、次の電車が来る', async ({ page }) => {
  const stage = await open(page, 'でんしゃ');
  const passengers = stage.locator('.passenger');
  const names = () => passengers.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')));
  const before = await names();
  await drag(page, passengers.nth(0), await centerOf(stage.locator('.train')));
  await expect(passengers.nth(0)).toHaveClass(/is-aboard/);
  await passengers.nth(1).tap();
  await expect(stage.locator('.is-running')).toHaveCount(0);
  await passengers.nth(2).tap();
  await expect(stage.locator('.is-running')).toHaveCount(1);
  await expect(stage.locator('.seat .animal')).toHaveCount(3);
  await expect.poll(names, { timeout: 16000 }).not.toEqual(before);
  await expect(stage.locator('.passenger:not(.is-aboard)')).toHaveCount(3);
  await expect(stage.locator('.train')).toHaveCount(1);
});

test('くるま: 触るだけで少しずつ進み、家に着くと次の車になる', async ({ page }) => {
  const stage = await open(page, 'くるま');
  const { width, height } = page.viewportSize()!;
  const label = await stage.locator('.town').getAttribute('aria-label');
  for (let i = 0; i < 5; i++) {
    await expect(stage.locator('.driver .is-happy')).toHaveCount(0);
    await page.touchscreen.tap(width / 2, height / 2);
    await page.waitForTimeout(500);
  }
  await expect(stage.locator('.driver .is-happy')).toHaveCount(1);
  await expect(stage.locator('.is-taken')).toHaveCount(4);
  await expect(stage.locator('.town')).not.toHaveAttribute('aria-label', label!, { timeout: 7000 });
});

test('くるま: 指が道から外れても、指を追って道の上を走る', async ({ page }) => {
  const stage = await open(page, 'くるま');
  const car = stage.locator('.vehicle');
  const land = (await stage.locator('.land').boundingBox())!;
  const start = await centerOf(car);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  // 道は右へ続く。指は道より下を通す。
  await page.mouse.move(start.x + land.width * 0.2, start.y + 50, { steps: 10 });
  await expect.poll(async () => (await centerOf(car)).x).toBeGreaterThan(start.x + land.width * 0.12);
  const moved = await centerOf(car);
  expect(Math.abs(moved.y - start.y)).toBeLessThan(20);
  await page.mouse.up();
});

test('はみがき: 触るだけでもばいきんが消え、全部消えると次の動物に替わる', async ({ page }) => {
  const stage = await open(page, 'はみがき');
  const label = await stage.locator('.clinic').getAttribute('aria-label');
  const germs = stage.locator('.germ:not(.is-gone)');
  await expect(germs).toHaveCount(5);
  expect(await tapAway(page, germs, 10)).toBeLessThanOrEqual(10);
  await expect(stage.locator('.is-dirty')).toHaveCount(0);
  await expect(stage.locator('.clinic')).not.toHaveAttribute('aria-label', label!, { timeout: 7000 });
  await expect(germs).toHaveCount(5);
});

test('はみがき: 指でこすると、通った場所のばいきんが消える', async ({ page }) => {
  const stage = await open(page, 'はみがき');
  const germs = stage.locator('.germ:not(.is-gone)');
  const at = await centerOf(germs.first());
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  for (let i = 0; i < 6; i++) await page.mouse.move(at.x + (i % 2 ? -20 : 20), at.y, { steps: 4 });
  await page.mouse.up();
  expect(await germs.count()).toBeLessThan(5);
});

test('おふろ: 触るだけでも、よごれを落として泡を流し終えられる', async ({ page }) => {
  const stage = await open(page, 'おふろ');
  const label = await stage.locator('.bathroom').getAttribute('aria-label');
  await expect(stage.locator('.stain')).toHaveCount(5);
  await tapAway(page, stage.locator('.stain'), 10);
  await expect(stage.locator('.is-shower')).toHaveCount(1);
  expect(await stage.locator('.suds').count()).toBeGreaterThan(0);
  await tapAway(page, stage.locator('.suds'), 30);
  await expect(stage.locator('.bather .is-happy')).toHaveCount(1);
  await expect(stage.locator('.bathroom')).not.toHaveAttribute('aria-label', label!, { timeout: 7000 });
});

test('いろわけ: 同じ色の箱に入り、違う箱からは戻る。触るだけでも入る', async ({ page }) => {
  const stage = await open(page, 'いろわけ');
  const balls = stage.locator('.ball');
  await expect(balls).toHaveCount(4);
  const color = (await balls.first().getAttribute('aria-label'))!.split('の ')[0]!;
  const same = stage.getByRole('button', { name: `${color}の はこ` });
  const other = stage.locator(`.toy-box:not([aria-label="${color}の はこ"])`);
  const home = await centerOf(balls.first());

  await drag(page, balls.first(), await centerOf(other));
  await expect(balls.first()).not.toHaveClass(/locked/);
  await expect.poll(async () => Math.abs((await centerOf(balls.first())).y - home.y) < 1).toBe(true);
  await drag(page, balls.first(), await centerOf(same));
  await expect(balls.first()).toHaveClass(/locked/);

  for (let i = 1; i < 4; i++) await balls.nth(i).tap();
  await expect(stage.locator('.is-done')).toHaveCount(1);
  await expect(stage.locator('.ball:not(.locked)')).toHaveCount(4, { timeout: 7000 });
});

test('かくれんぼ: 草むらに触ると見つかり、3 匹そろうと隠れ直す', async ({ page }) => {
  const stage = await open(page, 'かくれんぼ');
  const spots = stage.locator('.spot');
  await expect(spots).toHaveCount(6);
  await expect(stage.locator('.wanted .is-found')).toHaveCount(0);
  for (let i = 0; i < 6; i++) await spots.nth(i).tap();
  await expect(stage.locator('.spot.is-found')).toHaveCount(3);
  await expect(stage.locator('.wanted .is-found')).toHaveCount(3);
  await expect(stage.locator('.is-found')).toHaveCount(0, { timeout: 8000 });
  await expect(spots).toHaveCount(6);
});

test('はなび: 触ると花火が開き、連打してもたまらずに夜空へ戻る', async ({ page }) => {
  test.slow();
  // 描画の速さに左右されないよう、時計を止めて進める。
  await page.clock.install({ time: '2026-01-01T00:00:00' });
  await page.goto('./');
  const stage = await open(page, 'はなび');
  const lit = () =>
    stage.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
      return data.some((value) => value > 0);
    });
  const { width, height } = page.viewportSize()!;
  await page.clock.pauseAt('2026-01-01T00:01:00');
  for (let i = 0; i < 20; i++) await page.touchscreen.tap(width * (0.2 + (i % 4) * 0.2), height * 0.4);
  await page.clock.runFor(800);
  expect(await lit()).toBe(true);
  await expect(stage.locator('.audience .is-happy')).toHaveCount(3);
  // 触らないでいると次が自動で上がる 5 秒後より前に、20 回分が消え終わる。
  await page.clock.runFor(3900);
  expect(await lit()).toBe(false);
});

test('たまご: 4 回触ると生まれて、次の卵が出る', async ({ page }) => {
  const stage = await open(page, 'たまご');
  const egg = stage.locator('.egg');
  for (let i = 0; i < 3; i++) await egg.tap();
  await expect(egg).not.toHaveClass(/is-hatched/);
  await egg.tap();
  await expect(egg).toHaveClass(/is-hatched/);
  await expect(stage.locator('.family .is-born')).toHaveCount(1, { timeout: 4000 });
  await expect(egg).not.toHaveClass(/is-hatched/, { timeout: 6000 });
  await expect(egg).toHaveCount(1);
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
