import type { Balance } from '../../config/balance';
import type { ScoreState } from '../core/types';

/** 細かい加算の誤差で、ちょうどのスコアなのに届かないことを防ぐ */
const EPSILON = 1e-6;

/** そのレベルでサボっているときの、1秒あたりの得点 */
export function pointsPerSec(level: number, cfg: Balance): number {
  return cfg.score.perSecPerLevel * level;
}

/** そのレベルに届くスコア */
export function minScoreOf(level: number, cfg: Balance): number {
  const fixed = cfg.levels.length;
  let score = cfg.levels[Math.min(level, fixed) - 1].minScore;
  for (let l = fixed; l < level; l++) score += pointsPerSec(l, cfg) * cfg.endlessLevelSeconds;
  return score;
}

export function createScore(): ScoreState {
  return { points: 0, level: 1 };
}

/** 加点し、新しく到達したレベルを低い順に返す */
export function addPoints(score: ScoreState, cfg: Balance, points: number): number[] {
  score.points += points;
  const reached: number[] = [];
  while (score.points + EPSILON >= minScoreOf(score.level + 1, cfg)) {
    reached.push(++score.level);
  }
  return reached;
}
