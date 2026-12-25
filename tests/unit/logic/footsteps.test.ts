import { describe, expect, it } from 'vitest';
import { BALANCE, LESSONS } from '../../../src/config/balance';
import { TRACKS } from '../../../src/config/tracks';
import { pickPhrase, planWarning } from '../../../src/game/systems/footsteps';
import { FRAME, setup, TEMPO } from './helpers';

const cfg = BALANCE.footsteps;
const beats = TRACKS.map((t) => [t.id, 60 / t.bpm] as const);

describe('足音の型', () => {
  it.each(cfg.phrases.map((p) => [p.steps.join(' '), p] as const))('[%s] 近づくほど大きくなり、最後の1歩 → 1拍休み → ドアで終わる', (_, phrase) => {
    const { steps } = planWarning(phrase, TEMPO, cfg);
    expect(new Set(steps.map((s) => s.stage))).toEqual(new Set([1, 2, 3]));
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].at).toBeGreaterThan(steps[i - 1].at);
      expect(steps[i].loudness).toBeGreaterThanOrEqual(steps[i - 1].loudness);
    }
    expect(phrase.door - phrase.steps.at(-1)!).toBe(2);
    expect(phrase.door % cfg.grid).toBe(0);
  });

  it.each(beats)('%s のどの型でも、休みの拍で離せば神回避になり、直前の足音ではならない', (_, beat) => {
    for (const phrase of cfg.phrases) {
      const { steps, duration } = planWarning(phrase, { beat, position: null }, cfg);
      const left = (duration - steps.at(-1)!.at) / beat;
      expect(left - 1).toBeLessThan(BALANCE.dodge.god.within);
      expect(left).toBeGreaterThan(BALANCE.dodge.god.within);
      expect(left).toBeLessThan(BALANCE.dodge.close.within);
    }
  });

  it('慣れるまでは長い型で、1回ごとに縮み、その後は型が増えていく', () => {
    const doors = (returns: number) => [0, 0.5, 0.999].map((r) => pickPhrase(cfg, returns, () => r).door);
    expect(doors(0)).toEqual([12, 12, 12]);
    expect(doors(2)).toEqual([10, 10, 10]);
    expect(doors(LESSONS)).toEqual([8, 8, 8]);
    const kinds = (returns: number) => new Set(Array.from({ length: 50 }, (_, i) => pickPhrase(cfg, returns, () => i / 50))).size;
    expect([3, 4, 5, 6, 7, 99].map(kinds)).toEqual([1, 2, 3, 3, 4, 4]);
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
