import type { Balance, Range } from '../../config/balance';
import type { BossPhase, BossState } from '../core/types';

export function createBoss(cfg: Balance): BossState {
  return { phase: 'READY', elapsed: 0, duration: cfg.time.ready, isOut: false };
}

export function isSlackable(boss: BossState): boolean {
  return boss.phase === 'RETURN_WARNING' || (boss.phase === 'BOSS_AWAY' && boss.isOut);
}

/** 現在の状態の次に来る状態と、その長さ */
export function nextPhase(
  phase: Exclude<BossPhase, 'GAME_OVER'>,
  { time }: Balance,
  rng: () => number,
  /** 上司がこれまでに戻ってきた回数 */
  returns: number,
): { phase: BossPhase; duration: number } {
  switch (phase) {
    case 'READY':
      return { phase: 'BOSS_PRESENT', duration: pick(time.firstPresent, rng) };
    case 'BOSS_PRESENT':
      return { phase: 'BOSS_AWAY', duration: time.leaving + pick(time.away, rng) };
    case 'BOSS_AWAY':
      return { phase: 'RETURN_WARNING', duration: pick(time.warning, rng) + (time.warningGrace[returns] ?? 0) };
    case 'RETURN_WARNING':
      return { phase: 'BOSS_ENTERING', duration: time.entering };
    case 'BOSS_ENTERING':
      return { phase: 'BOSS_PRESENT', duration: pick(time.present, rng) };
  }
}

function pick([min, max]: Range, rng: () => number): number {
  return min + (max - min) * rng();
}
