import type { Balance, Phrase } from '../../config/balance';
import type { Footstep, Tempo, Warning } from '../core/types';

/** フェイントで近づくのは、ドアまでのこの割合 */
const FEINT_NEAR = 0.7;

/** 上司がこれまでに戻ってきた回数に応じた型から、1つを選ぶ */
export function pickPhrase({ phrases }: Balance['footsteps'], returns: number, rng: () => number) {
  const open = phrases.filter((p) => returns >= p.from && returns < (p.until ?? Infinity));
  return open[Math.floor(rng() * open.length)];
}

/** 足音の型を、流れている曲の拍に乗せて秒に直す */
export function planWarning(phrase: Phrase, { beat, position }: Tempo, cfg: Balance['footsteps']): Warning {
  let lead = cfg.minLead;
  if (position !== null) {
    lead = (cfg.grid - (position % cfg.grid)) * beat;
    if (lead < cfg.minLead) lead += cfg.grid * beat;
  }
  const { turn } = phrase;
  const last = phrase.steps.length - 1;
  const steps = phrase.steps.map((at, i): Footstep => {
    const left = phrase.door - at;
    const approaching = 1 + cfg.near.filter((n) => left <= n).length;
    // フェイントは中くらいの大きさで止まり、遠ざかっていく
    const stage = turn === undefined ? approaching : i > 0 && i <= turn + 1 ? 2 : 1;
    const near = turn === undefined ? i / last : FEINT_NEAR * (i <= turn ? i / turn : (last - i) / (last - turn));
    return { at: lead + at * beat, stage, loudness: cfg.loudness[stage - 1], near };
  });
  return { beat, steps, duration: lead + phrase.door * beat, feint: turn !== undefined };
}
