import { expect, test, type Page } from '@playwright/test';

/** 上司が出ていくまで、実時間を待たずに進める */
const toAway = (page: Page) =>
  page.evaluate(() => {
    const s = window.__session!;
    for (let i = 0; i < 3000 && !s.getUi().canSlack; i++) s.tick(0.02);
  });
const slacking = (page: Page) => page.evaluate(() => window.__session!.getUi().slacking);

interface Call {
  fn: string;
  body: Record<string, unknown>;
}
let calls: Call[];
/** 値を入れた関数だけ、その状態コードで失敗させる */
let failing: Record<string, number>;

async function fakeRanking(page: Page) {
  calls = [];
  failing = {};
  const row = (rank: number, name: string, score: number, mine = false) => ({ rank, name, score, mine, at: '2026-12-24T10:00:00Z' });
  const reply: Record<string, unknown> = {
    start_run: '11111111-1111-4111-8111-111111111111',
    submit_score: { rank: 12, best: 9999 },
    get_ranking: { top: [row(1, '伝説のサボリ王', 12345), row(2, '<b>x</b>', 800)], me: row(120, 'わたし', 50, true) },
    rename_player: '',
    record_activity: '',
  };
  await page.route('http://ranking.test/**', async (route) => {
    const req = route.request();
    const fn = req.url().split('/').pop()!;
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    calls.push({ fn, body: req.postDataJSON() });
    return route.fulfill({ status: failing[fn] ?? 200, headers: cors, json: reply[fn] });
  });
}
const finish = (page: Page) =>
  page.evaluate(() => {
    const s = window.__session!;
    for (let i = 0; i < 3000 && !s.getUi().canSlack; i++) s.tick(0.02);
    s.press();
    for (let i = 0; i < 3000 && s.getUi().screen !== 'result'; i++) s.tick(0.02);
  });

test.beforeEach(async ({ page }) => {
  await fakeRanking(page);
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
  // カードがオフィスを隠さない。まんなかが見えていればよい
  const card = (await page.locator('.card').boundingBox())!;
  const stage = (await page.locator('.stage').boundingBox())!;
  expect(card.y).toBeGreaterThan(stage.y + stage.height / 2);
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
  // 廊下の小窓が、結果画面の上に重ならない
  expect(await page.evaluate(() => {
    const { left, top, width, height } = document.querySelector('.hallway')!.getBoundingClientRect();
    // 小窓は押しても反応しない設定なので、重なりを調べる間だけ反応させる
    const hall = document.querySelector<HTMLElement>('.hallway')!;
    hall.style.pointerEvents = 'auto';
    const front = document.elementFromPoint(left + width / 2, top + height / 2);
    hall.style.pointerEvents = '';
    return front?.closest('.overlay') !== null;
  })).toBe(true);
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

test('初めてでも仮の名前で自動的に登録され、結果画面で名前を変えられる', async ({ page }) => {
  await finish(page);
  await expect(page.getByText('現在 12位')).toBeVisible();
  const score = await page.evaluate(() => window.__session!.getUi().score);
  const { fn, body } = calls.at(-1)!;
  expect(fn).toBe('submit_score');
  expect(body).toMatchObject({ p_score: score, p_run: '11111111-1111-4111-8111-111111111111' });
  expect(body.p_name).toMatch(/^名無しサボり\d{4}$/);
  await expect(page.getByText(`「${body.p_name}」で登録しました`)).toBeVisible();

  await page.getByRole('button', { name: 'もう一度' }).click();
  await finish(page);
  await expect(page.getByText('現在 12位')).toBeVisible();
  expect(calls.filter((c) => c.fn === 'submit_score').map((c) => c.body.p_name)).toEqual([body.p_name, body.p_name]);
  expect(calls.filter((c) => c.fn === 'start_run')).toHaveLength(2);

  await page.getByRole('button', { name: '名前を変える' }).click();
  await page.getByLabel(/ニックネーム/).fill('  サボり 王 ');
  await page.getByRole('button', { name: '名前を変える' }).click();
  await expect(page.getByText('「サボり 王」で登録しました')).toBeVisible();
  expect(calls.at(-1)).toMatchObject({ fn: 'rename_player', body: { p_name: 'サボり 王' } });
});

test('ランキングを開くと上位と圏外の自分が見え、名前を変えられる', async ({ page }) => {
  await finish(page);
  await page.getByRole('button', { name: 'ランキング', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'ランキング' });
  await expect(panel.getByRole('row')).toHaveCount(4);
  await expect(panel.getByRole('row').nth(1)).toContainText('12,345');
  await expect(panel.getByText('<b>x</b>')).toBeVisible();
  await expect(panel.locator('[data-mine=true]')).toContainText('120');
  await panel.getByRole('button', { name: '名前を変える' }).click();
  await panel.getByLabel(/ニックネーム/).fill('新人');
  await panel.getByRole('button', { name: '名前を変える' }).click();
  await expect.poll(() => calls.find((c) => c.fn === 'rename_player')?.body.p_name).toBe('新人');
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
});

test('通信に失敗しても遊べて、登録は送り直せる', async ({ page }) => {
  failing = { submit_score: 500, get_ranking: 500 };
  await finish(page);
  await expect(page.getByText('登録できませんでした')).toBeVisible();
  await page.getByRole('button', { name: 'ランキング', exact: true }).click();
  await expect(page.getByText('読み込めませんでした')).toBeVisible();
  failing = {};
  await page.getByRole('button', { name: '読み込み直す' }).click();
  await expect(page.getByText('伝説のサボリ王')).toBeVisible();
  await page.getByRole('button', { name: '閉じる' }).click();
  await page.getByRole('button', { name: 'もう一度送る' }).click();
  await expect(page.getByText('現在 12位')).toBeVisible();
  // 500 の応答はブラウザ自身がコンソールに記録する
  const seen = (page as Page & { errors: string[] }).errors;
  expect(seen.every((e) => e.includes('500'))).toBe(true);
  seen.length = 0;
});

test('縦向きのスマートフォンでは、桁が増えてもスコア・体力・レベルが縦に並ぶ', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'スマートフォンのみ');
  await page.evaluate(() => {
    const { score } = window.__session!.engine!.state;
    score.points = 12345678;
    score.level = 888;
  });
  await expect(page.getByTestId('score')).toHaveText('12,345,678');
  const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
  const [score, gauge, level, pause] = [await box('.hud-score'), await box('.hud-gauge'), await box('.hud-level'), await box('.pause')];
  const width = page.viewportSize()!.width;
  expect(gauge.y).toBeGreaterThanOrEqual(score.y + score.height);
  expect(level.y).toBeGreaterThanOrEqual(gauge.y + gauge.height);
  const hallway = await box('.hallway');
  expect(gauge.width).toBeGreaterThan(width * 0.4);
  expect(gauge.x + gauge.width).toBeLessThanOrEqual(hallway.x);
  expect(level.x + level.width).toBeLessThanOrEqual(hallway.x);
  expect(hallway.y).toBeGreaterThanOrEqual(pause.y + pause.height);
  expect(hallway.x + hallway.width).toBeGreaterThan(width - 24);
  expect(pause.x + pause.width).toBeGreaterThan(width - 24);
  expect(score.x + score.width).toBeLessThanOrEqual(pause.x);
});

test('一時停止ボタン以外のどこを押しても、仕事中は曲が変わり、離席中は踊れる', async ({ page }) => {
  const { width, height } = page.viewportSize()!;
  const middle = async (selector: string) => {
    const b = (await page.locator(selector).boundingBox())!;
    return [b.x + b.width / 2, b.y + b.height / 2] as const;
  };
  const places = [
    await middle('.sabori'), await middle('.stage'), await middle('.hud-score'), await middle('.hud-gauge'), await middle('.hallway'),
    [2, height / 2] as const, [width - 2, height - 2] as const, [width / 2, 2] as const,
  ];
  const track = () => page.evaluate(() => window.__session!.getUi().track);
  await page.evaluate(() => {
    const s = window.__session!;
    for (let i = 0; i < 500 && s.getUi().phase !== 'BOSS_PRESENT'; i++) s.tick(0.02);
    s.engine!.state.returns = 1;
    s.engine!.state.boss.duration = 99;
  });
  await expect(page.getByTestId('sabori')).toContainText('残業ディスコ');
  for (const [x, y] of places) {
    const before = await track();
    await page.mouse.click(x, y);
    expect(await track()).not.toBe(before);
    expect(await slacking(page)).toBe(false);
  }
  const chosen = await track();
  await page.locator('.pause').click();
  await page.getByRole('button', { name: '仕事に戻る' }).click();
  expect(await track()).toBe(chosen);

  await page.evaluate(() => { window.__session!.engine!.state.boss.duration = 0; });
  await toAway(page);
  await page.evaluate(() => { window.__session!.engine!.state.boss.duration = 99; });
  for (const [x, y] of places) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    expect(await slacking(page)).toBe(true);
    await page.mouse.up();
    expect(await slacking(page)).toBe(false);
  }
  expect(await track()).toBe(chosen);
});

test('タイトル画面のタップで再生とミュートが切り替わり、出勤すると止まる', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('タップでBGM')).toBeVisible();
  await page.locator('.stage').click();
  await expect(page.getByText('♪ 残業ディスコ')).toBeVisible();
  await page.locator('.stage').click();
  await expect(page.getByText('タップでBGM')).toBeVisible();
  // 部品を押しても切り替わらない
  await page.getByRole('button', { name: 'サウンド設定' }).click();
  await expect(page.getByText('タップでBGM')).toBeVisible();
  await page.locator('.stage').click();
  await expect(page.getByText('♪ 残業ディスコ')).toBeVisible();
  await page.getByRole('button', { name: '出勤する' }).click();
  await expect(page.getByTestId('sabori')).toBeVisible();
  expect(await page.evaluate(() => window.__session!.getUi().titleMusic)).toBe(false);
});

test('タイトルのボタンは横1行に並び、出勤ボタンが真ん中に来る', async ({ page }) => {
  await page.goto('/');
  for (const size of [page.viewportSize()!, { width: 320, height: 568 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    const boxes = await Promise.all(['ランキング', '出勤する', 'サウンド設定'].map(async (name) =>
      (await page.getByRole('button', { name }).boundingBox())!));
    const [left, main, right] = boxes as [typeof boxes[0], typeof boxes[0], typeof boxes[0]];
    expect(new Set(boxes.map((b) => b.y)).size).toBe(1);
    expect(left.x + left.width).toBeLessThan(main.x);
    expect(main.x + main.width).toBeLessThan(right.x);
    const menu = (await page.locator('.title-menu').boundingBox())!;
    expect(Math.abs(main.x + main.width / 2 - (menu.x + menu.width / 2))).toBeLessThan(1);
    expect(right.x + right.width).toBeLessThanOrEqual(size.width);
  }
});

test('タイトルで流す曲をサウンド設定で選べ、次に開いても覚えている', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'サウンド設定' }).click();
  const pick = page.getByLabel('タイトルの曲');
  await expect(pick).toBeInViewport({ ratio: 1 });
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 844, height: 390 });
  const head = (await page.locator('.title-head').boundingBox())!;
  expect((await page.locator('.title-menu').boundingBox())!.y).toBeGreaterThanOrEqual(head.y + head.height);
  await page.setViewportSize(size);
  await pick.selectOption({ label: '有給サンバ' });
  await expect(page.getByText('♪ 有給サンバ')).toBeVisible();
  await page.getByText('タイトルの曲').click();
  await expect(page.getByText('♪ 有給サンバ')).toBeVisible();
  await page.reload();
  await page.locator('.stage').click();
  await expect(page.getByText('♪ 有給サンバ')).toBeVisible();
});

test('開いたときと遊び始めたときに、同じ匿名の値で記録を送る', async ({ page }) => {
  const sent = () => calls.filter((c) => c.fn === 'record_activity').map((c) => c.body);
  expect(sent()).toEqual([]); // 自動操作のブラウザは数えない
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
  await page.goto('/');
  await page.getByRole('button', { name: '出勤する' }).click();
  await expect.poll(() => sent().map((b) => b.p_play)).toEqual([false, true]);
  expect(new Set(sent().map((b) => b.p_player)).size).toBe(1);
});

test('タイトルを左へスワイプすると教室になり、更新の下スワイプは妨げない', async ({ page }) => {
  await page.goto('/');
  const swipe = async (dx: number, dy: number) => {
    const { width, height } = page.viewportSize()!;
    await page.mouse.move(width / 2, height * 0.45);
    await page.mouse.down();
    await page.mouse.move(width / 2 + dx, height * 0.45 + dy, { steps: 4 });
    await page.mouse.up();
  };
  const scroll = () => page.evaluate(() => [document.documentElement, document.body].map((e) => getComputedStyle(e).overscrollBehaviorY));
  expect(await scroll()).toEqual(['auto', 'auto']);
  expect(await page.locator('.app').evaluate((e) => getComputedStyle(e).touchAction)).toBe('pan-y');

  await swipe(0, 120);
  await expect(page.getByRole('button', { name: '出勤する' })).toBeVisible();
  await swipe(-100, 10);
  await expect(page.getByText('先生がいない間にサボれ！')).toBeVisible();
  await expect(page.getByText('タップでBGM')).toBeVisible();
  await expect(page.locator('.stage-canvas[data-theme="classroom"] canvas')).toHaveCount(1);
  await swipe(100, 0);
  await expect(page.getByRole('button', { name: '出勤する' })).toBeVisible();
  await page.getByRole('button', { name: '教室へ' }).click();
  await page.getByRole('button', { name: '登校する' }).click();
  await expect(page.getByTestId('sabori')).toContainText('先生が席を立つのを待て');
  expect(await scroll()).toEqual(['none', 'none']);
});

test('称号に届くと、過労でも前向きな結果になる', async ({ page }) => {
  await page.evaluate(() => {
    const s = window.__session!;
    for (let i = 0; i < 500 && s.getUi().phase !== 'BOSS_PRESENT'; i++) s.tick(0.02);
    Object.assign(s.engine!.state.score, { points: 8200, level: 18 });
    s.engine!.state.gauge.value = 0.1;
    for (let i = 0; i < 500 && s.getUi().screen !== 'result'; i++) s.tick(0.02);
  });
  const card = page.getByRole('dialog', { name: '結果' });
  await expect(card.getByText('サボり名人')).toBeVisible();
  await expect(card.getByText('サボりきって、燃え尽きた！')).toBeVisible();
  await expect(card.getByText('「サボり達人」まで あと 6,800点')).toBeVisible();
});

test('描画機能を打ち切られても、絵を作り直して遊び続けられる', async ({ page }) => {
  await finish(page);
  const gl = (lose: boolean) => page.evaluate((lose) => {
    const canvas = document.querySelector<HTMLCanvasElement>('.stage canvas');
    const ctx = canvas?.getContext('webgl2') ?? canvas?.getContext('webgl');
    if (lose) ctx!.getExtension('WEBGL_lose_context')!.loseContext();
    return ctx ? ctx.isContextLost() : null;
  }, lose);
  expect(await gl(true)).toBe(true);
  await page.getByRole('button', { name: 'もう一度' }).click();
  await expect.poll(() => gl(false), { timeout: 6000 }).toBe(false);
  await expect(page.locator('.stage canvas')).toHaveCount(1);
});

test('前のプレイの文字が、次のプレイに残らない', async ({ page }) => {
  await toAway(page);
  await page.evaluate(() => { window.__session!.press(); window.__session!.release(); });
  await expect(page.locator('.pop-sun')).toHaveCount(1);
  await finish(page);
  await page.getByRole('button', { name: 'もう一度' }).click();
  await expect(page.getByTestId('score')).toHaveText('0');
  await expect(page.locator('.pop-sun')).toHaveCount(0);
});

test('更新前の古いページが消えたファイルを読んでも自動で取り直し、続くときは知らせる', async ({ page }) => {
  let broken = 1;
  await page.route('**/src/main.tsx*', (route) => (broken-- > 0 ? route.fulfill({ status: 404 }) : route.continue()));
  await page.goto('/');
  await expect(page.getByRole('button', { name: '出勤する' })).toBeVisible();

  broken = 99;
  await page.goto('/');
  await expect(page.getByText('画面を表示できませんでした')).toBeVisible();
  broken = 0;
  await page.getByRole('button', { name: '読み込み直す' }).click();
  await expect(page.getByRole('button', { name: '出勤する' })).toBeVisible();
  const seen = (page as Page & { errors: string[] }).errors;
  expect(seen.every((e) => e.includes('404'))).toBe(true);
  seen.length = 0;
});

test('ゲーム本体の読み込みに一度失敗しても自動で復帰し、続くときは知らせる', async ({ page }) => {
  let broken = 1;
  await page.route('**/render/stage.ts*', (route) => (broken-- > 0 ? route.abort() : route.continue()));
  await page.goto('/');
  await expect(page.locator('.stage canvas')).toHaveCount(1);

  broken = 99;
  await page.goto('/');
  await expect(page.getByText('オフィスを読み込めませんでした')).toBeVisible();
  broken = 0;
  await page.getByRole('button', { name: '読み込み直す' }).click();
  await expect(page.locator('.stage canvas')).toHaveCount(1);
  // わざと遮断した分は、ブラウザ自身がコンソールに記録する
  const seen = (page as Page & { errors: string[] }).errors;
  expect(seen.every((e) => e.includes('ERR_FAILED'))).toBe(true);
  seen.length = 0;
});

test('英語に切り替えると、どの画面にも日本語が残らず、次に開いても英語のまま', async ({ page }) => {
  /** 画面と読み上げに出る言葉のうち、日本語のもの。切り替えボタンとプレイヤー名は除く */
  const leftovers = () => page.evaluate(() => {
    const found: string[] = [];
    for (const el of document.querySelectorAll('.app, .app *')) {
      if (el.closest('.lang, td.name')) continue;
      const own = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent);
      for (const s of [...own, el.getAttribute('aria-label'), el.getAttribute('title')]) {
        if (s && /[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]/.test(s)) found.push(s);
      }
    }
    return found;
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).click();
  for (const start of ['Clock in', 'To class']) {
    if (start === 'To class') await page.getByRole('button', { name: 'Classroom' }).click();
    await page.getByRole('button', { name: 'Sound settings' }).click();
    expect(await leftovers()).toEqual([]);
    await page.getByRole('button', { name: 'Sound settings' }).click();
    await page.getByRole('button', { name: start }).click();
    await expect(page.getByTestId('sabori')).toContainText('Ready…');
    expect(await leftovers()).toEqual([]);
    await page.getByRole('button', { name: 'Pause' }).click();
    expect(await leftovers()).toEqual([]);
    await page.getByRole('button', { name: 'Back to' }).click();
    await toAway(page);
    await expect(page.getByTestId('sabori')).toContainText('Slack off');
    expect(await leftovers()).toEqual([]);
    await finish(page);
    await expect(page.getByRole('dialog', { name: 'Result' })).toBeVisible();
    expect(await leftovers()).toEqual([]);
    await page.getByRole('button', { name: 'Ranking', exact: true }).click();
    await expect(page.getByRole('row')).toHaveCount(4);
    expect(await leftovers()).toEqual([]);
    await page.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'Title', exact: true }).click();
  }
  await page.reload();
  await expect(page.getByRole('button', { name: 'To class' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('en');
  await page.getByRole('button', { name: '日本語' }).click();
  await expect(page.getByRole('button', { name: '登校する' })).toBeVisible();
});
