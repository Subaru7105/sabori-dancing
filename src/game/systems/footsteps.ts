import type { Balance, Phrase } from '../../config/balance';
import type { Footstep, Tempo, Warning } from '../core/types';
import { pick } from './boss';

/** フェイントで近づくのは、ドアまでのこの割合 */
const FEINT_NEAR = 0.7;

/** 普通に歩いて戻ってくる。曲とは関係なく、近づくほど早足になる */
export function planWalk({ duration: range, grace, stages }: Balance['footsteps']['walk'], returns: number, beat: number, rng: () => number): Warning {
  const duration = pick(range, rng) + (grace[returns] ?? 0);
  const arrival = duration * stages[stages.length - 1].until;
  const steps: Footstep[] = [];
  let at = 0;
  stages.forEach(({ until, interval, loudness }, i) => {
    for (; at < duration * until; at += interval) steps.push({ at, stage: i + 1, loudness, near: at / arrival });
  });
  return { beat, steps, duration, feint: false, arrival };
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
  return { beat, steps, duration: lead + phrase.door * beat, feint: turn !== undefined, arrival: null };
}
