import { describe, expect, it } from 'vitest';
import { BALANCE, IRREGULAR, LESSONS } from '../../../src/config/balance';
import { TRACKS } from '../../../src/config/tracks';
import { pickPhrase, planWarning } from '../../../src/game/systems/footsteps';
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

  it('慣れるまでは長い型で、決めた回数を超えると不規則な型に切り替わる', () => {
    const doors = (returns: number) => [0, 0.5, 0.999].map((r) => pickPhrase(cfg, returns, () => r).door);
    expect(doors(0)).toEqual([12, 12, 12]);
    expect(doors(2)).toEqual([10, 10, 10]);
    expect(doors(LESSONS)).toEqual([8, 8, 8]);
    const kinds = (returns: number) => new Set(Array.from({ length: 50 }, (_, i) => pickPhrase(cfg, returns, () => i / 50))).size;
    expect([0, LESSONS, IRREGULAR - 1, IRREGULAR, 99].map(kinds)).toEqual([1, 1, 1, 3, 3]);
  });

  it('不規則になるまでの足音は、間隔が縮む一方で、広がらない', () => {
    for (let returns = 0; returns < IRREGULAR; returns++) {
      const { steps } = pickPhrase(cfg, returns, () => 0);
      const gaps = steps.slice(1).map((at, i) => at - steps[i]);
      expect(gaps).toEqual([...gaps].sort((a, b) => b - a));
      expect([gaps[0], gaps.at(-1)]).toEqual([2, 0.5]);
    }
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

  it.each([[1 / 144], [FRAME], [0.25]])('エンジンが計画どおりの時刻に知らせる (dt=%s)', (dt) => {
    const t = setup(undefined, undefined, { beat: 0.4, position: 3.3 });
    t.toPhase('RETURN_WARNING', FRAME);
    const { steps } = t.s.warning!;
    const heard = () => t.events.filter((e) => e.type === 'footstep').length;
    while (t.s.boss.phase === 'RETURN_WARNING') {
      expect(heard()).toBe(steps.filter((s) => s.at <= t.s.boss.elapsed).length);
      t.g.update(dt);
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
