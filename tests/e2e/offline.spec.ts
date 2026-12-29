import { expect, test } from '@playwright/test';

test('一度開いたあとは、通信がなくても起動する', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
      );
    }
  });
  await context.setOffline(true);
  const reachable = await page.evaluate(() =>
    fetch('./not-cached').then(
      () => true,
      () => false,
    ),
  );
  expect(reachable).toBe(false);
  await page.reload();
  await expect(page.getByRole('button', { name: 'ふうせん' })).toBeVisible();
  const kanaLoaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check("900 20px 'Zen Maru Gothic Kana'", 'ふうせん1');
  });
  expect(kanaLoaded).toBe(true);
});
