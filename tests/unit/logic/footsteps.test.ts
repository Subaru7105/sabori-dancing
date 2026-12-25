import { describe, expect, it } from 'vitest';
import { BALANCE, IRREGULAR, LESSONS } from '../../../src/config/balance';
import { TRACKS } from '../../../src/config/tracks';
import { planWalk, planWarning } from '../../../src/game/systems/footsteps';
import { FRAME, setup, TEMPO } from './helpers';

const cfg = BALANCE.footsteps;
const beats = TRACKS.map((t) => [t.id, 60 / t.bpm] as const);

describe('足音の型', () => {
  it.each([...cfg.phrases, cfg.dash.phrase].map((p) => [p.steps.join(' '), p] as const))('[%s] 近づくほど大きくなり、最後の1歩 → 1拍休み → ドアで終わる', (_, phrase) => {
    const { steps } = planWarning(phrase, TEMPO, cfg);
    expect(steps[0].stage).toBeLessThan(3);
    expect(steps.at(-1)!.stage).toBe(3);
    expect(steps.at(-1)!.near).toBe(1);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].at).toBeGreaterThan(steps[i - 1].at);
      expect(steps[i].loudness).toBeGreaterThanOrEqual(steps[i - 1].loudness);
    }
    expect(phrase.door - phrase.steps.at(-1)!).toBe(2);
    expect(phrase.door % cfg.grid).toBe(0);
  });

  it.each(beats)('%s のどの型でも、休みの拍で離せば神回避になり、直前の足音ではならない', (_, beat) => {
    for (const phrase of [...cfg.phrases, cfg.dash.phrase]) {
      const { steps, duration } = planWarning(phrase, { beat, position: null }, cfg);
      const left = (duration - steps.at(-1)!.at) / beat;
      expect(left - 1).toBeLessThan(BALANCE.dodge.god.within);
      expect(left).toBeGreaterThan(BALANCE.dodge.god.within);
      expect(left).toBeLessThan(BALANCE.dodge.close.within);
    }
  });

});

describe('普通に歩いて戻る足音', () => {
  const plan = (returns: number, r = 0.5) => planWalk(cfg.walk, returns, TEMPO.beat, () => r);

  it.each([[0], [0.5], [1]])('近づくほど間隔が詰まって大きくなり、ドアの前で止まる (乱数=%s)', (r) => {
    for (let returns = 0; returns < IRREGULAR; returns++) {
      const { steps, duration, arrival } = plan(returns, r);
      expect(new Set(steps.map((s) => s.stage))).toEqual(new Set([1, 2, 3]));
      for (let i = 1; i < steps.length; i++) {
        expect(steps[i].loudness).toBeGreaterThanOrEqual(steps[i - 1].loudness);
        if (i > 1) expect(steps[i].at - steps[i - 1].at).toBeLessThanOrEqual(steps[i - 1].at - steps[i - 2].at + 1e-9);
      }
      expect(steps.at(-1)!.at).toBeLessThan(arrival!);
      expect(duration - steps.at(-1)!.at).toBeGreaterThan(0.4);
      // 足音が止まってすぐ離せば、回避ボーナスに間に合う
      expect((duration - arrival!) / TEMPO.beat).toBeLessThan(BALANCE.dodge.close.within);
    }
  });

  it('最初の数回だけ長く、1回ごとに縮む', () => {
    expect(cfg.walk.grace).toHaveLength(LESSONS);
    expect([0, 1, 2, 3, 6].map((n) => plan(n).duration)).toEqual([5.5, 5, 4.5, 3.5, 3.5]);
  });

  it('決めた回数戻ると、曲の拍に合わせた不規則な足音に切り替わる', () => {
    const arrival = (returns: number) => {
      const t = setup();
      t.s.returns = returns;
      t.toPhase('RETURN_WARNING');
      return t.s.warning!.arrival;
    };
    expect(arrival(0)).not.toBeNull();
    expect(arrival(IRREGULAR - 1)).not.toBeNull();
    expect(arrival(IRREGULAR)).toBeNull();
    expect(Math.min(cfg.dash.from, cfg.feint.from)).toBeGreaterThan(IRREGULAR);
  });
});

describe('曲との同期', () => {
  it.each(beats)('%s のどこから始まっても、足音とドアが曲の拍に乗る', (_, beat) => {
    for (let position = 0; position < 8; position += 0.37) {
      const phrase = cfg.phrases[2];
      const { steps, duration } = planWarning(phrase, { beat, position }, cfg);
      const first = position + steps[0].at / beat;
      expect(first / cfg.grid).toBeCloseTo(Math.round(first / cfg.grid), 9);
      expect(position + duration / beat - first).toBeCloseTo(phrase.door, 9);
      expect(steps[0].at).toBeGreaterThanOrEqual(cfg.minLead);
      expect(steps[0].at).toBeLessThan(cfg.minLead + cfg.grid * beat);
    }
  });

  it.each([[1 / 144, 0], [FRAME, 0], [0.25, 0], [1 / 144, IRREGULAR], [FRAME, IRREGULAR], [0.25, IRREGULAR]])('エンジンが計画どおりの時刻に知らせる (dt=%s, %s回目)', (dt, returns) => {
    const t = setup(undefined, undefined, { beat: 0.4, position: 3.3 });
    t.s.returns = returns;
    t.toPhase('RETURN_WARNING', FRAME);
    const { steps } = t.s.warning!;
    const heard = () => t.events.filter((e) => e.type === 'footstep').length;
    for (t.g.update(dt); t.s.boss.phase === 'RETURN_WARNING'; t.g.update(dt)) {
      expect(heard()).toBe(steps.filter((s) => s.at <= t.s.boss.elapsed).length);
    }
    expect(t.events.flatMap((e) => (e.type === 'footstep' ? [e.stage] : []))).toEqual(steps.map((s) => s.stage));
  });
});

describe('不意打ち', () => {
  /** 上司が returns 回戻ったあとの、1回の離席を始める */
  const outing = (returns: number, rng: () => number) => {
    const t = setup(rng);
    t.toPhase('BOSS_PRESENT');
    t.s.returns = returns;
    t.toAway();
    return t;
  };

  it('フェイントは一番大きい足音まで近づかず、遠ざかって終わる', () => {
    const { steps, feint } = planWarning(cfg.feint.phrase, TEMPO, cfg);
    expect(feint).toBe(true);
    expect(Math.max(...steps.map((s) => s.stage))).toBe(2);
    expect(Math.max(...steps.map((s) => s.near))).toBeLessThan(1);
    expect(steps.at(-1)).toMatchObject({ stage: 1, near: 0 });
  });

  it('決めた回数までは起きない', () => {
    const early = outing(Math.min(cfg.dash.from, cfg.feint.from) - 1, () => 0);
    expect(early.s.boss.duration).toBe(BALANCE.time.leaving + BALANCE.time.away[0]);
    early.toPhase('RETURN_WARNING');
    expect(early.s.warning!.feint).toBe(false);
  });

  it('即戻りは駆け足で、サボって休みで離せば神回避が取れ、2回は続かない', () => {
    const t = outing(cfg.dash.from, () => 0);
    expect(t.s.boss.duration).toBe(BALANCE.time.leaving + cfg.dash.away[0]);
    t.g.press();
    t.toPhase('RETURN_WARNING');
    expect(t.s.warning!.steps).toHaveLength(cfg.dash.phrase.steps.length);
    t.until(() => t.s.boss.duration - t.s.boss.elapsed <= TEMPO.beat);
    t.g.release();
    t.toPhase('BOSS_ENTERING');
    expect(t.events.filter((e) => e.type === 'dodge')).toMatchObject([{ rank: 'god' }]);
    t.toAway();
    expect(t.s.boss.duration).toBeGreaterThan(BALANCE.time.leaving + cfg.dash.away[1]);
  });

  it('フェイントではドアが開かず、サボり続けられ、そのあと一度だけ本物が来る', () => {
    // 即戻りだけを外す
    let first = true;
    const t = outing(cfg.feint.from, () => (first ? 0.5 : 0));
    first = false;
    t.g.press();
    t.toPhase('RETURN_WARNING');
    expect(t.s.warning!.feint).toBe(true);
    t.toPhase('BOSS_AWAY');
    expect(t.s).toMatchObject({ player: 'SLACKING', over: null, returns: cfg.feint.from, boss: { isOut: true } });
    expect(t.g.canSlack).toBe(true);
    t.toPhase('RETURN_WARNING');
    expect(t.s.warning!.feint).toBe(false);
    t.toPhase('GAME_OVER');
    expect(t.s.over).toBe('caught');
    expect(t.events.filter((e) => e.type === 'feint')).toHaveLength(1);
    expect(t.events.filter((e) => e.type === 'bossLeft')).toHaveLength(1);
  });

  it('フェイントにつられて離しただけでは、回避にならない', () => {
    let first = true;
    const t = outing(cfg.feint.from, () => (first ? 0.5 : 0));
    first = false;
    t.g.press();
    t.toPhase('RETURN_WARNING');
    t.until(() => t.s.boss.duration - t.s.boss.elapsed <= TEMPO.beat);
    t.g.release();
    t.toPhase('BOSS_ENTERING');
    expect(t.events.some((e) => e.type === 'dodge')).toBe(false);
  });
});
