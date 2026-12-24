import type { Balance } from '../../config/balance';

export interface Footstep {
  /** 予告開始からの秒数 */
  at: number;
  /** 1=遠い 2=近づく 3=かなり近い */
  stage: number;
  loudness: number;
}

export function planFootsteps(duration: number, stages: Balance['footsteps']): Footstep[] {
  const steps: Footstep[] = [];
  let at = 0;
  stages.forEach((s, i) => {
    while (at < duration * s.until) {
      steps.push({ at, stage: i + 1, loudness: s.loudness });
      at += s.interval;
    }
  });
  return steps;
}
