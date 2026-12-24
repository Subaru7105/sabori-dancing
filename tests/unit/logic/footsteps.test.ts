import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../../src/config/balance';
import { GameEngine } from '../../../src/game/core/engine';
import { planFootsteps } from '../../../src/game/systems/footsteps';
import { FRAME } from './helpers';

describe('足音', () => {
  it.each([[3], [4], [6]])('近づくほど間隔が詰まって大きくなり、ドア前で止まる (%s秒)', (d) => {
    const steps = planFootsteps(d, BALANCE.footsteps);
    expect(new Set(steps.map((s) => s.stage))).toEqual(new Set([1, 2, 3]));
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].loudness).toBeGreaterThanOrEqual(steps[i - 1].loudness);
      if (i > 1) expect(steps[i].at - steps[i - 1].at).toBeLessThanOrEqual(steps[i - 1].at - steps[i - 2].at + 1e-9);
    }
    expect(d - steps.at(-1)!.at).toBeGreaterThan(0.4);
  });

  it('最も長い回でも、足音が止まってすぐ戻れば回避ボーナスに間に合う', () => {
    const longest = BALANCE.time.warning[1] + Math.max(...BALANCE.time.warningGrace);
    expect(longest * (1 - BALANCE.footsteps.at(-1)!.until)).toBeLessThan(BALANCE.dodge.close.within);
  });

  it.each([[1 / 144], [FRAME], [0.25]])('エンジンが計画どおりの時刻に鳴らす (dt=%s)', (dt) => {
    const heard: { at: number; stage: number }[] = [];
    const g: GameEngine = new GameEngine(
      BALANCE,
      (e) => {
        if (e.type !== 'footstep') return;
        expect(g.state.boss.phase).toBe('RETURN_WARNING');
        heard.push({ at: g.state.boss.elapsed, stage: e.stage });
      },
      () => 0.5,
    );
    for (let i = 0; i < 100000 && g.state.boss.phase !== 'BOSS_ENTERING'; i++) g.update(dt);

    const plan = planFootsteps(3.5 + BALANCE.time.warningGrace[0], BALANCE.footsteps);
    expect(heard.map((h) => h.stage)).toEqual(plan.map((p) => p.stage));
    heard.forEach((h, i) => {
      expect(h.at).toBeGreaterThanOrEqual(plan[i].at);
      expect(h.at - plan[i].at).toBeLessThanOrEqual(FRAME + 1e-6);
    });
  });
});
