import type { Balance } from '../../config/balance';
import type { Footstep, Tempo, Warning } from '../core/types';

/** 上司がこれまでに戻ってきた回数に応じた型から、1つを選ぶ */
export function pickPhrase({ phrases }: Balance['footsteps'], returns: number, rng: () => number) {
  const open = phrases.filter((p) => returns >= p.from && returns < (p.until ?? Infinity));
  return open[Math.floor(rng() * open.length)];
}

/** 足音の型を、流れている曲の拍に乗せて秒に直す */
export function planWarning(phrase: Balance['footsteps']['phrases'][number], { beat, position }: Tempo, cfg: Balance['footsteps']): Warning {
  let lead = cfg.minLead;
  if (position !== null) {
    lead = (cfg.grid - (position % cfg.grid)) * beat;
    if (lead < cfg.minLead) lead += cfg.grid * beat;
  }
  const steps = phrase.steps.map((at): Footstep => {
    const left = phrase.door - at;
    const stage = 1 + cfg.near.filter((n) => left <= n).length;
    return { at: lead + at * beat, stage, loudness: cfg.loudness[stage - 1] };
  });
  return { beat, steps, duration: lead + phrase.door * beat };
}
