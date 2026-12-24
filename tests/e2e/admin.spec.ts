import { expect, test, type Page } from '@playwright/test';

const KEY = 'secret-key';
const days = Array.from({ length: 30 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 10, 25 + i)).toISOString().slice(0, 10),
  users: i * 5, fresh: i * 2, plays: i * 12,
}));
const stats = { since: '2026-11-25', users: 1234, players: 987, week: 321, month: 654, plays: 5678, ranked: 45, days };

async function open(page: Page, missing = false) {
  await page.route('http://ranking.test/**', (route) => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (missing) return route.fulfill({ status: 404, headers, json: {} });
    return route.request().postDataJSON().p_key === KEY
      ? route.fulfill({ headers, json: stats })
      : route.fulfill({ status: 401, headers, json: { code: '42501' } });
  });
  await page.goto('/admin.html');
}
const enter = async (page: Page, key: string) => {
  await page.getByLabel('管理キー').fill(key);
  await page.getByRole('button', { name: '開く' }).click();
};

test('正しい管理キーでだけ統計が見え、ログアウトするまで覚えている', async ({ page }) => {
  await open(page);
  await enter(page, 'wrong');
  await expect(page.getByRole('alert')).toHaveText('管理キーが違います。');
  await enter(page, KEY);
  await expect(page.getByText('1,234', { exact: true })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(31);
  await expect(page.getByRole('row').nth(1)).toContainText('12/24');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.locator('.day').nth(10).hover();
  await expect(page.getByRole('status')).toContainText('50人');
  await page.reload();
  await expect(page.getByText('1,234', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'ログアウト' }).click();
  await page.reload();
  await expect(page.getByLabel('管理キー')).toHaveValue('');
});

test('データベースの準備ができていなければ、その旨を伝える', async ({ page }) => {
  await open(page, true);
  await enter(page, KEY);
  await expect(page.getByRole('alert')).toContainText('データベースの準備がまだです');
});
