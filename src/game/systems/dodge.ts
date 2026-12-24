import type { Balance } from '../../config/balance';
import type { DodgeRank } from '../core/types';

interface Dodge {
  rank: DodgeRank;
  /** サボり何秒分の得点か。連続の倍率を含む */
  worth: number;
  heal: number;
  streak: number;
}

/** margin: 仕事に戻ってからドアが開くまでの秒数。streak: 直前まで続いていた神回避の回数 */
export function judgeDodge(margin: number, streak: number, cfg: Balance['dodge']): Dodge | null {
  if (margin < cfg.god.within) {
    const next = streak + 1;
    return { rank: 'god', worth: cfg.god.worth * Math.min(next, cfg.maxStreak), heal: cfg.god.heal, streak: next };
  }
  if (margin < cfg.close.within) return { rank: 'close', worth: cfg.close.worth, heal: cfg.close.heal, streak: 0 };
  return null;
}
