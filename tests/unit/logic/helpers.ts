import { expect } from 'vitest';
import { BALANCE, type Balance } from '../../../src/config/balance';
import { GameEngine } from '../../../src/game/core/engine';
import type { BossPhase, GameEvent } from '../../../src/game/core/types';

export const FRAME = 1 / 60;

export function setup(rng = () => 0.5, cfg: Balance = BALANCE) {
  const events: GameEvent[] = [];
  const g = new GameEngine(cfg, (e) => events.push(e), rng);
  const until = (cond: () => boolean, dt = FRAME) => {
    for (let i = 0; i < 100000 && !cond(); i++) g.update(dt);
    expect(cond()).toBe(true);
  };
  return {
    g,
    s: g.state,
    events,
    until,
    toPhase: (phase: BossPhase, dt?: number) => until(() => g.state.boss.phase === phase, dt),
    toAway: () => until(() => g.canSlack),
  };
}

/** 途中で上司が戻らないようにして、ゲージとスコアだけを確かめるための設定 */
export const longAway: Balance = { ...BALANCE, time: { ...BALANCE.time, away: [500, 500] } };

export function seededRng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
