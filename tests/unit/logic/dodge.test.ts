import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../../src/config/balance';
import { judgeDodge } from '../../../src/game/systems/dodge';
import { minScoreOf, pointsPerSec } from '../../../src/game/systems/score';
import { setup } from './helpers';

const { god, close, minSlack } = BALANCE.dodge;

/** ドアが開く margin 秒前に離し、そのままドアが開くまで進める */
function play(margin: number, slackFor = Infinity) {
  const t = setup();
  const left = () => t.s.boss.duration - t.s.boss.elapsed;
  t.toAway();
  if (slackFor === Infinity) t.g.press();
  t.toPhase('RETURN_WARNING');
  if (slackFor !== Infinity) {
    t.until(() => left() <= margin + slackFor);
    t.g.press();
  }
  t.until(() => left() <= margin);
  t.g.release();
  const { points: before, level } = t.s.score;
  t.toPhase('BOSS_ENTERING');
  return { ...t, level, gained: t.s.score.points - before, dodges: t.events.filter((e) => e.type === 'dodge') };
}

describe('ギリギリ回避ボーナス', () => {
  it('0.5秒と1秒を境に判定が変わる', () => {
    expect(judgeDodge(0.49, BALANCE.dodge)?.rank).toBe('god');
    expect(judgeDodge(0.5, BALANCE.dodge)?.rank).toBe('close');
    expect(judgeDodge(0.99, BALANCE.dodge)?.rank).toBe('close');
    expect(judgeDodge(1, BALANCE.dodge)).toBeNull();
  });

  it.each([
    [0.3, 'god', god.worth],
    [0.75, 'close', close.worth],
  ])('%s秒前に戻ると %s で、サボり%s秒分の点が入る', (margin, rank, worth) => {
    const r = play(margin);
    const points = worth * pointsPerSec(r.level, BALANCE);
    expect(r.dodges).toEqual([{ type: 'dodge', rank, points }]);
    expect(r.gained).toBeCloseTo(points, 5);
    expect(r.s.over).toBeNull();
  });

  it('早めに戻れば何も起きない', () => {
    const r = play(1.5);
    expect(r.dodges).toEqual([]);
    expect(r.gained).toBe(0);
  });

  it('直前に短く押しただけでは、ボーナスにならない', () => {
    expect(play(0.2, minSlack / 2).dodges).toEqual([]);
    expect(play(0.2, minSlack + 0.1).dodges).toHaveLength(1);
  });

  it('戻ったあとに再びサボって見つかれば、ボーナスは入らない', () => {
    const t = setup();
    t.toAway();
    t.g.press();
    t.until(() => t.s.boss.phase === 'RETURN_WARNING' && t.s.boss.duration - t.s.boss.elapsed < 0.6);
    t.g.release();
    t.g.press();
    t.until(() => t.s.over !== null);
    expect(t.s.over).toBe('caught');
    expect(t.events.some((e) => e.type === 'dodge')).toBe(false);
  });

  it('前の周の回避が、次の周に持ち越されない', () => {
    const r = play(0.3);
    r.toPhase('BOSS_PRESENT');
    r.toPhase('BOSS_ENTERING');
    expect(r.events.filter((e) => e.type === 'dodge')).toHaveLength(1);
  });

  it('ボーナスで届いたレベルも上がる', () => {
    const t = setup();
    t.toAway();
    t.g.press();
    t.until(() => t.s.boss.phase === 'RETURN_WARNING' && t.s.boss.duration - t.s.boss.elapsed < 0.3);
    t.g.release();
    t.s.score.points = minScoreOf(5, BALANCE) - 1;
    t.s.score.level = 4;
    t.toPhase('BOSS_ENTERING');
    expect(t.s.score.level).toBe(5);
    expect(t.events.at(-1)).toEqual({ type: 'levelUp', level: 5 });
  });
});
