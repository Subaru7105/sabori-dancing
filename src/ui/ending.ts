import type { UiState } from '../app/session';
import { titleOf } from '../config/titles';

/** 結末の一言。称号に届いていれば、過労も前向きに締める */
export function ending({ over, score }: Pick<UiState, 'over' | 'score'>): string {
  if (over !== 'overwork') return '上司に見つかった！';
  return titleOf(score) ? 'サボりきって、燃え尽きた！' : '働きすぎて倒れてしまった……';
}
