import { expect, test, type Page } from '@playwright/test';

/** 上司が出ていくまで、実時間を待たずに進める */
const toAway = (page: Page) =>
  page.evaluate(() => {
    const s = window.__session!;
    for (let i = 0; i < 3000 && !s.getUi().canSlack; i++) s.tick(0.02);
  });
const slacking = (page: Page) => page.evaluate(() => window.__session!.getUi().slacking);

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(`${m.text()} ${m.location().url}`));
  await page.goto('/');
  await expect(page.locator('.stage canvas')).toHaveCount(1);
  await page.getByRole('button', { name: '出勤する' }).click();
  await expect(page.getByTestId('sabori')).toBeVisible();
  (page as Page & { errors: string[] }).errors = errors;
});
test.afterEach(({ page }) => {
  expect((page as Page & { errors: string[] }).errors).toEqual([]);
});

test('押している間だけサボり、離すと仕事に戻る', async ({ page }) => {
  await page.getByTestId('sabori').hover();
  await page.mouse.down();
  expect(await slacking(page)).toBe(false);
  await page.mouse.up();

  await toAway(page);
  await page.mouse.down();
  expect(await slacking(page)).toBe(true);
  await expect(page.getByTestId('score')).not.toHaveText('0', { timeout: 4000 });
  await page.mouse.up();
  expect(await slacking(page)).toBe(false);
  await expect(page.locator('.pop-sun')).toHaveCount(1);
});

test('ボタンの外へ動かして離しても、サボり状態が残らない', async ({ page }) => {
  await toAway(page);
  await page.getByTestId('sabori').hover();
  await page.mouse.down();
  await page.mouse.move(5, 5);
  expect(await slacking(page)).toBe(true);
  await page.mouse.up();
  expect(await slacking(page)).toBe(false);
});

test('pointercancel とフォーカス喪失で仕事に戻る', async ({ page }) => {
  await toAway(page);
  await page.getByTestId('sabori').hover();
  await page.mouse.down();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  expect(await slacking(page)).toBe(false);
  await page.mouse.up();

  await page.mouse.down();
  expect(await slacking(page)).toBe(true);
  await page.evaluate(() =>
    document.querySelector('.app')!.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true })));
  expect(await slacking(page)).toBe(false);
});

test('タブを隠すと一時停止し、戻るまで進まない', async ({ page }) => {
  await toAway(page);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByRole('dialog', { name: '一時停止' })).toBeVisible();
  await page.getByRole('button', { name: '仕事に戻る' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('サボったままドアが開くと結果が出て、もう一度遊べる', async ({ page }) => {
  await toAway(page);
  await page.getByTestId('sabori').hover();
  await page.mouse.down();
  await page.evaluate(() => {
    const s = window.__session!;
    for (let i = 0; i < 3000 && !s.getUi().over; i++) s.tick(0.02);
  });
  await expect(page.getByText('上司に見つかった！')).toBeVisible({ timeout: 5000 });
  await page.mouse.up();
  expect(Number((await page.getByTestId('final').textContent())!.replace(',', ''))).toBeGreaterThan(50);
  const share = page.getByRole('link', { name: 'Xに投稿する' });
  await expect(share).toBeInViewport({ ratio: 1 });
  expect(decodeURIComponent((await share.getAttribute('href'))!)).toContain(`Lv.${await page.evaluate(() => window.__session!.getUi().level)}`);
  await page.getByRole('button', { name: 'もう一度' }).click();
  await expect(page.getByTestId('score')).toHaveText('0');
});

test('タッチでも押している間だけサボる', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'スマートフォンのみ');
  await toAway(page);
  const box = (await page.getByTestId('sabori').boundingBox())!;
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await expect.poll(() => slacking(page)).toBe(true);
  await page.waitForTimeout(900);
  expect(await slacking(page)).toBe(true);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => slacking(page)).toBe(false);
});

test('操作部がオフィスを隠さず、画面からはみ出さない', async ({ page }) => {
  const stage = (await page.locator('.stage').boundingBox())!;
  const button = (await page.getByTestId('sabori').boundingBox())!;
  const hud = (await page.locator('.hud').boundingBox())!;
  const view = page.viewportSize()!;
  expect(stage.y).toBeGreaterThanOrEqual(hud.y + hud.height - 1);
  expect(stage.y + stage.height).toBeLessThanOrEqual(button.y + 1);
  expect(button.y + button.height).toBeLessThanOrEqual(view.height);
  expect(stage.x).toBeGreaterThanOrEqual(0);
  expect(button.height).toBeGreaterThanOrEqual(80);
});
