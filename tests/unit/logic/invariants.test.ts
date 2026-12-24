import { describe, expect, it } from 'vitest';
import { minScoreOf } from '../../../src/game/systems/score';
import { BALANCE } from '../../../src/config/balance';
import { seededRng, setup } from './helpers';

/** でたらめなフレーム時間と操作で進め、毎フレーム必ず成り立つべきことを確かめる */
function play(seed: number, careful: boolean, maxCycles: number) {
  const rng = seededRng(seed);
  const { g, s, events } = setup(rng);
  let points = 0;
  let level = 1;
  let cycles = 0;
  let seen = 0;

  for (let i = 0; i < 200000 && cycles < maxCycles && !s.over; i++) {
    const dt = rng() < 0.05 ? rng() * 0.5 : rng() * 0.05;
    const doorSoon = s.boss.phase === 'RETURN_WARNING' && s.boss.duration - s.boss.elapsed <= dt + 0.02;
    if (careful && doorSoon) g.release();
    else if (rng() < 0.3) {
      const allowed = g.canSlack;
      const was = s.player;
      g.press();
      expect(s.player).toBe(allowed ? 'SLACKING' : was);
    } else if (rng() < 0.01) g.release();

    const working = s.player === 'WORKING';
    g.update(dt);

    expect(s.score.points).toBeGreaterThanOrEqual(points);
    expect(s.score.level).toBeGreaterThanOrEqual(level);
    expect(s.score.points + 1e-6).toBeGreaterThanOrEqual(minScoreOf(s.score.level, BALANCE));
    expect(s.score.points).toBeLessThan(minScoreOf(s.score.level + 1, BALANCE));
    expect(s.gauge.value).toBeGreaterThanOrEqual(0);
    expect(s.gauge.value).toBeLessThanOrEqual(s.gauge.max);
    if (s.player === 'WORKING') expect(s.gauge.slackTime).toBe(0);
    else expect(g.canSlack || s.over === 'caught').toBe(true);

    // 仕事中に増えてよいのは、ギリギリ回避の分だけ
    const bonus = events.slice(seen).reduce((n, e) => n + (e.type === 'dodge' ? e.points : 0), 0);
    if (working) expect(s.score.points).toBeCloseTo(points + bonus, 9);
    points = s.score.points;
    level = s.score.level;
    for (; seen < events.length; seen++) {
      const e = events[seen];
      if (e.type === 'phase' && e.phase === 'BOSS_ENTERING') cycles++;
    }
  }
  return { s, events, cycles };
}

describe('でたらめに遊んでも壊れない', () => {
  it.each([[1], [2], [3], [4], [5]])('ドアが開く前に必ず離せば、見つかることはない (seed=%s)', (seed) => {
    const { s, cycles } = play(seed, true, 15);
    expect(s.over).not.toBe('caught');
    expect(cycles).toBeGreaterThan(1);
    expect(s.score.level).toBeGreaterThanOrEqual(6);
  });

  it.each([[11], [12], [13], [14], [15]])('離さなければいずれ終わり、終了の通知は一度だけ (seed=%s)', (seed) => {
    const { s, events } = play(seed, false, 1000);
    expect(s.over).toBe('caught');
    expect(events.filter((e) => e.type === 'gameOver')).toHaveLength(1);
    expect(events.at(-1)).toEqual({ type: 'gameOver', reason: 'caught' });
  });
});
