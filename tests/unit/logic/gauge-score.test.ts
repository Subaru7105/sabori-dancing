import { describe, expect, it } from 'vitest';
import { longAway, setup } from './helpers';

describe('ゲージ', () => {
  it('サボり開始2秒間は減少が止まるだけで、その後1秒に2回復し、100で止まる', () => {
    const { g, s, toAway } = setup(undefined, longAway);
    toAway();
    const start = s.gauge.value;
    g.press();
    g.update(2);
    expect(s.gauge.value).toBeCloseTo(start, 3);
    g.update(2);
    expect(s.gauge.value).toBeCloseTo(start + 4, 3);
    g.update(60);
    expect(s.gauge.value).toBe(100);
  });

  it('2秒未満のサボりを繰り返しても回復しない', () => {
    const { g, s, toAway } = setup(undefined, longAway);
    toAway();
    const start = s.gauge.value;
    for (let i = 0; i < 20; i++) {
      g.press();
      g.update(1.9);
      expect(s.gauge.slackTime).toBeCloseTo(1.9, 6);
      g.release();
      expect(s.gauge.slackTime).toBe(0);
      g.update(0.1);
    }
    expect(s.gauge.value).toBeCloseTo(start - 2, 3);
  });

  it('仕事中は slackTime が 0 のまま', () => {
    const { g, s, toAway } = setup();
    toAway();
    g.update(3);
    expect(s.gauge.slackTime).toBe(0);
  });
});

describe('スコアとレベル', () => {
  it('サボり1秒で1点、仕事中は加算なし', () => {
    const { g, s, toAway } = setup(undefined, longAway);
    toAway();
    expect(s.score.points).toBe(0);
    g.press();
    g.update(3);
    g.release();
    g.update(3);
    expect(s.score.points).toBeCloseTo(3, 3);
  });

  it('スコア 5/15/30/50/100 でレベルが上がり、仕事に戻っても維持する', () => {
    const { g, s, toAway } = setup(undefined, longAway);
    toAway();
    g.press();
    let at = 0;
    for (const [score, level] of [[4.9, 1], [5, 2], [14.9, 2], [15, 3], [30, 4], [50, 5], [99.9, 5], [100, 6]]) {
      g.update(score - at);
      at = score;
      expect([score, s.score.level]).toEqual([score, level]);
    }
    g.release();
    g.update(3);
    expect(s.score.level).toBe(6);
  });

  it('一度に大きく進めても、レベルアップは各レベル一度ずつ順に通知する', () => {
    const { g, events, toAway } = setup(undefined, longAway);
    toAway();
    g.press();
    g.update(200);
    g.release();
    g.press();
    g.update(50);
    expect(events.flatMap((e) => (e.type === 'levelUp' ? [e.level] : []))).toEqual([2, 3, 4, 5, 6]);
  });
});
