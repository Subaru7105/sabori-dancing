import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../../src/config/balance';
import { minScoreOf } from '../../../src/game/systems/score';
import { longAway, seededRng, setup } from './helpers';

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
    const flat = { ...longAway, gauge: { ...longAway.gauge, workDrainPerLevel: 0 } };
    const { g, s, toAway } = setup(undefined, flat);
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

  it.each([[1, 1], [2, 1.17], [11, 2.7], [25, 5], [500, 5]])('Lv.%s の仕事中は1秒に %s 減る', (level, perSec) => {
    const { g, s, toAway } = setup(undefined, longAway);
    toAway();
    s.score.level = level;
    s.score.points = minScoreOf(level, BALANCE);
    const start = s.gauge.value;
    g.update(5);
    expect(start - s.gauge.value).toBeCloseTo(perSec * 5, 3);
  });

  it('神回避を続ければいつまでも遊べ、早めに戻ってばかりだといずれ倒れる', () => {
    const play = (seed: number, margin: number) => {
      const { g, s } = setup(seededRng(seed));
      let sec = 0;
      for (; !s.over && sec < 1200; sec += 1 / 60) {
        if (s.boss.phase === 'RETURN_WARNING' && s.boss.duration - s.boss.elapsed < margin) g.release();
        else if (g.canSlack) g.press();
        g.update(1 / 60);
      }
      return s.over ?? sec;
    };
    for (let seed = 1; seed <= 10; seed++) {
      expect(play(seed, 0.55)).toBeGreaterThanOrEqual(1200);
      expect(play(seed, 0.9)).toBe('overwork');
    }
  });

  it('仕事中は slackTime が 0 のまま', () => {
    const { g, s, toAway } = setup();
    toAway();
    g.update(3);
    expect(s.gauge.slackTime).toBe(0);
  });
});

describe('スコアとレベル', () => {
  it('1秒の得点はレベルに比例し、仕事中は加算なし', () => {
    const { g, s, toAway } = setup(undefined, longAway);
    toAway();
    g.press();
    g.update(0.5);
    expect(s.score.points).toBeCloseTo(5, 3);
    s.score.level = 6;
    s.score.points = 550;
    g.update(1);
    expect(s.score.points).toBeCloseTo(610, 3);
    g.release();
    g.update(3);
    expect(s.score.points).toBeCloseTo(610, 3);
  });

  it('サボり合計 1/3/6/10/15 秒で Lv.2〜6、その後も5秒ごとに上がり続ける', () => {
    const { g, s, toAway } = setup(undefined, longAway);
    toAway();
    g.press();
    let at = 0;
    for (const [sec, level] of [[1, 2], [3, 3], [6, 4], [10, 5], [15, 6], [20, 7], [25, 8], [65, 16]]) {
      g.update(sec - 0.1 - at);
      expect([sec, s.score.level]).toEqual([sec, level - 1]);
      g.update(0.2);
      expect([sec, s.score.level]).toEqual([sec, level]);
      at = sec + 0.1;
    }
  });

  it('仕事に戻ってもレベルは下がらない', () => {
    const { g, s, toAway } = setup(undefined, longAway);
    toAway();
    g.press();
    g.update(7);
    g.release();
    g.update(3);
    expect(s.score.level).toBe(4);
  });

  it('一度に大きく進めても、レベルアップは各レベル一度ずつ順に通知する', () => {
    const { g, s, events, toAway } = setup(undefined, longAway);
    toAway();
    g.press();
    g.update(200);
    const levels = events.flatMap((e) => (e.type === 'levelUp' ? [e.level] : []));
    expect(levels).toEqual(Array.from({ length: s.score.level - 1 }, (_, i) => i + 2));
    expect(levels.length).toBeGreaterThan(30);
  });
});
