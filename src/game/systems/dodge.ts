import type { Balance } from '../../config/balance';
import type { DodgeRank } from '../core/types';

/** margin: 仕事に戻ってからドアが開くまでの秒数。worth はサボり何秒分の得点か */
export function judgeDodge(margin: number, cfg: Balance['dodge']): { rank: DodgeRank; worth: number } | null {
  if (margin < cfg.god.within) return { rank: 'god', worth: cfg.god.worth };
  if (margin < cfg.close.within) return { rank: 'close', worth: cfg.close.worth };
  return null;
}
