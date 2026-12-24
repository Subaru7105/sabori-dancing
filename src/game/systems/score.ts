import type { Balance } from '../../config/balance';
import type { ScoreState } from '../core/types';

/** 細かい加算の誤差で、ちょうどのスコアなのに届かないことを防ぐ */
const EPSILON = 1e-6;

export function createScore(): ScoreState {
  return { points: 0, level: 1 };
}

/** 加点し、新しく到達したレベルを低い順に返す */
export function addSlackScore(score: ScoreState, cfg: Balance, dt: number): number[] {
  score.points += cfg.score.perSec * dt;
  const reached: number[] = [];
  while (
    score.level < cfg.levels.length &&
    score.points + EPSILON >= cfg.levels[score.level].minScore
  ) {
    reached.push(++score.level);
  }
  return reached;
}
