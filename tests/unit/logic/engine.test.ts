import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../../src/config/balance';
import type { BossPhase, GameEvent } from '../../../src/game/core/types';
import { planFootsteps } from '../../../src/game/systems/footsteps';
import { FRAME, setup } from './helpers';

const phases = (events: GameEvent[]) => events.flatMap((e) => (e.type === 'phase' ? [e.phase] : []));

describe('上司の状態遷移', () => {
  it('仕様どおりの順番で循環する', () => {
    const { s, events, until } = setup();
    until(() => phases(events).filter((p) => p === 'BOSS_PRESENT').length >= 2);
    expect(s.gauge.value).toBeLessThan(100);
    expect(phases(events)).toEqual<BossPhase[]>([
      'BOSS_PRESENT', 'BOSS_AWAY', 'RETURN_WARNING', 'BOSS_ENTERING', 'BOSS_PRESENT',
    ]);
  });

  it('1周のイベントが、退室・足音・ドアの順に漏れなく並ぶ', () => {
    const { events, until } = setup();
    until(() => phases(events).length >= 5);
    // 予告は rng=0.5 で 3.5 秒。1回目なので猶予が付く
    const footsteps = planFootsteps(3.5 + BALANCE.time.warningGrace[0], BALANCE.footsteps).map(({ stage, loudness }) => ({
      type: 'footstep', stage, loudness,
    }));
    expect(events).toEqual([
      { type: 'phase', phase: 'BOSS_PRESENT' },
      { type: 'phase', phase: 'BOSS_AWAY' },
      { type: 'bossLeft' },
      { type: 'phase', phase: 'RETURN_WARNING' },
      ...footsteps,
      { type: 'phase', phase: 'BOSS_ENTERING' },
      { type: 'phase', phase: 'BOSS_PRESENT' },
    ]);
  });

  it.each([[0], [0.999]])('各時間が設定範囲に収まる (rng=%s)', (r) => {
    const { s, toPhase } = setup(() => r);
    const inRange = (v: number, [a, b]: readonly [number, number]) => {
      expect(v).toBeGreaterThanOrEqual(a);
      expect(v).toBeLessThanOrEqual(b);
    };
    toPhase('BOSS_PRESENT');
    inRange(s.boss.duration, BALANCE.time.firstPresent);
    toPhase('BOSS_AWAY');
    inRange(s.boss.duration - BALANCE.time.leaving, BALANCE.time.away);
    toPhase('RETURN_WARNING');
    inRange(s.boss.duration - BALANCE.time.warningGrace[0], BALANCE.time.warning);
    toPhase('BOSS_PRESENT');
    inRange(s.boss.duration, BALANCE.time.present);
  });

  it('足音は最初の3回だけ長く、1回ごとに縮んで普段の長さに落ち着く', () => {
    const { s, toPhase } = setup(() => 0);
    const durations = Array.from({ length: 5 }, () => {
      toPhase('RETURN_WARNING');
      const { duration } = s.boss;
      toPhase('BOSS_ENTERING');
      return duration;
    });
    expect(durations).toEqual([5, 4.5, 4, 3, 3]);
  });

  it('isOut は、ドアが閉まってから足音が始まるまでの間だけ true になる', () => {
    const { s, until, toPhase } = setup();
    toPhase('BOSS_AWAY');
    expect(s.boss.isOut).toBe(false);
    until(() => s.boss.isOut);
    expect(s.boss.phase).toBe('BOSS_AWAY');
    expect(Math.abs(s.boss.elapsed - BALANCE.time.leaving)).toBeLessThan(FRAME + 1e-6);
    toPhase('RETURN_WARNING');
    expect(s.boss.isOut).toBe(false);
  });

  it('開始の合図の間はゲージが減らない', () => {
    const { s, toPhase } = setup();
    toPhase('BOSS_PRESENT');
    expect(s.gauge.value).toBe(100);
  });
});

describe('サボり入力', () => {
  it('上司の在席中・退室中・入室中は無効', () => {
    const { g, s, events, toPhase } = setup();
    for (const p of ['READY', 'BOSS_PRESENT', 'BOSS_AWAY', 'BOSS_ENTERING'] as const) {
      toPhase(p);
      g.press();
      expect(s.player).toBe('WORKING');
    }
    expect(events).not.toContainEqual({ type: 'slackStart' });
  });

  it('在席中から押しっぱなしでも、離席時に勝手にサボり始めない', () => {
    const { g, s, toAway } = setup();
    g.press();
    toAway();
    g.update(1);
    expect(s.player).toBe('WORKING');
    expect(s.score.points).toBe(0);
  });

  it('離席中と足音の間は有効で、離すと即座に仕事へ戻る', () => {
    const { g, s, toAway, toPhase } = setup();
    toAway();
    g.press();
    expect(s.player).toBe('SLACKING');
    g.release();
    expect(s.player).toBe('WORKING');
    toPhase('RETURN_WARNING');
    g.press();
    expect(s.player).toBe('SLACKING');
  });

  it('重ねて押したり離したりしても、開始と終了は一度ずつしか通知しない', () => {
    const { g, events, toAway } = setup();
    toAway();
    const from = events.length;
    g.release();
    g.press();
    g.press();
    g.release();
    g.release();
    expect(events.slice(from)).toEqual([{ type: 'slackStart' }, { type: 'slackStop' }]);
  });
});

describe('ゲームオーバー', () => {
  it('ドアが開いた時点でサボっていると見つかり、以後は何も変わらない', () => {
    const { g, s, events, toAway, toPhase } = setup();
    toAway();
    g.press();
    toPhase('GAME_OVER');
    expect(s.over).toBe('caught');
    expect(events.slice(-3)).toEqual([
      { type: 'phase', phase: 'BOSS_ENTERING' },
      { type: 'phase', phase: 'GAME_OVER' },
      { type: 'gameOver', reason: 'caught' },
    ]);
    const before = structuredClone(s);
    const count = events.length;
    g.update(5);
    g.release();
    g.press();
    g.update(100);
    expect(s).toEqual(before);
    expect(events).toHaveLength(count);
  });

  it('ドアが開く直前に離せばセーフ', () => {
    const { g, s, until, toAway, toPhase } = setup();
    toAway();
    g.press();
    until(() => s.boss.phase === 'RETURN_WARNING' && s.boss.duration - s.boss.elapsed < 0.03);
    g.release();
    toPhase('BOSS_PRESENT');
    expect(s.over).toBeNull();
  });

  it('働き続けると100秒でゲージが尽きて倒れる', () => {
    const { g, s, events } = setup();
    g.update(BALANCE.time.ready + 99.8);
    expect(s.over).toBeNull();
    g.update(0.4);
    expect(s.over).toBe('overwork');
    expect(s.gauge.value).toBe(0);
    expect(events.slice(-2)).toEqual([
      { type: 'phase', phase: 'GAME_OVER' },
      { type: 'gameOver', reason: 'overwork' },
    ]);
  });
});

describe('フレームレート', () => {
  it('フレームレートが違っても結果がほぼ同じになる', () => {
    const run = (dt: number) => {
      const { g, s, toAway, toPhase } = setup();
      toAway();
      g.press();
      toPhase('GAME_OVER', dt);
      return s.score.points;
    };
    expect(run(1 / 144) / run(1 / 15)).toBeCloseTo(1, 2);
  });

  it('一度に大きく進めても、細かく進めたときと同じイベントが起きる', () => {
    const run = (dt: number) => {
      const { g, events } = setup();
      for (let i = 0; i < Math.round(60 / dt); i++) g.update(dt);
      return events;
    };
    expect(run(60)).toEqual(run(FRAME));
  });
});
