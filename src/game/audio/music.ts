import { BPM, LEVEL_CLUB } from '../../config/balance';
import type { SlackingLevel } from '../core/types';
import { Synth } from './synth';

const STEP = 60 / BPM / 4;
/** 何秒先まで予約するか。描画が重くタイマーが遅れても途切れない長さにする */
const LOOKAHEAD = 0.2;
const TICK_MS = 40;

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);
// 4小節ループ: FM7 → G → Em7 → Am7。メロディーは8小節で一巡する
const CHORDS = [[65, 69, 72, 76], [67, 71, 74, 79], [64, 67, 71, 74], [69, 72, 76, 79]];
const ROOTS = [41, 43, 40, 45];
/** ルートからの半音。null は休符 */
const BASS = [0, null, 12, 0, null, 0, 12, null, 0, null, 12, 0, null, 7, 12, 10];
const STABS = new Set([2, 5, 10, 13]);
const LEAD = [
  [76, 0, 0, 77, 0, 0, 76, 0, 72, 0, 0, 74, 0, 0, 0, 0],
  [74, 0, 0, 76, 0, 0, 74, 0, 71, 0, 0, 67, 0, 0, 0, 0],
  [71, 0, 0, 74, 0, 0, 71, 0, 67, 0, 71, 0, 74, 0, 76, 0],
  [72, 0, 0, 72, 0, 74, 0, 76, 0, 0, 81, 0, 79, 0, 76, 0],
  [81, 0, 0, 79, 0, 0, 76, 0, 77, 0, 0, 76, 0, 0, 72, 0],
  [79, 0, 0, 76, 0, 0, 74, 0, 71, 0, 74, 0, 79, 0, 0, 0],
  [76, 0, 76, 0, 0, 74, 0, 71, 0, 0, 74, 0, 76, 0, 79, 0],
  [81, 0, 0, 81, 0, 79, 0, 76, 0, 72, 0, 74, 0, 76, 0, 0],
];
const STEPS = LEAD.length * 16;

/** 陽気なディスコ。16分音符ごとに少し先まで予約していく */
export class Music {
  private readonly synth: Synth;
  private timer: ReturnType<typeof setInterval> | null = null;
  private playing = false;
  private paused = false;
  private step = 0;
  private nextAt = 0;
  private level: SlackingLevel = 0;

  constructor(private readonly ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer) {
    this.synth = new Synth(ctx, out, noise);
  }

  start(level: SlackingLevel) {
    this.level = level;
    if (this.playing) return;
    this.playing = true;
    this.step = 0;
    this.nextAt = this.ctx.currentTime + 0.03;
    this.updateTimer();
  }

  stop() {
    this.playing = false;
    this.updateTimer();
    this.synth.cut();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.updateTimer();
  }

  private updateTimer() {
    const run = this.playing && !this.paused;
    if (run && this.timer === null) {
      this.schedule();
      this.timer = setInterval(() => this.schedule(), TICK_MS);
    } else if (!run && this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private schedule() {
    const now = this.ctx.currentTime;
    // タイマーが遅れて過ぎた分は鳴らさずに飛ばし、拍の位置だけを保つ
    if (this.nextAt < now) {
      const missed = Math.ceil((now - this.nextAt) / STEP);
      this.step = (this.step + missed) % STEPS;
      this.nextAt += missed * STEP;
    }
    while (this.nextAt < now + LOOKAHEAD) {
      this.play(this.step, this.nextAt);
      this.step = (this.step + 1) % STEPS;
      this.nextAt += STEP;
    }
  }

  private play(step: number, at: number) {
    const bar = step >> 4;
    const s = step & 15;
    const club = this.level >= LEVEL_CLUB;
    const { synth } = this;

    if (s % 4 === 0) synth.tone({ at, type: 'sine', freq: [150, 45], dur: 0.2, vol: 0.5 });
    if (s % 8 === 4) synth.noise({ at, type: 'bandpass', freq: 1700, q: 0.8, dur: 0.13, vol: 0.5 });
    if (s % 4 === 2) synth.noise({ at, type: 'highpass', freq: 8000, dur: 0.09, vol: 0.2 });

    const bass = BASS[s];
    if (bass !== null) {
      const freq = midi(ROOTS[bar % 4] + bass);
      synth.tone({ at, type: 'sawtooth', freq, cutoff: [1400, 350], dur: STEP * 1.1, vol: 0.26 });
    }
    if (STABS.has(s)) {
      for (const n of CHORDS[bar % 4]) {
        synth.tone({ at, type: 'square', freq: midi(n), cutoff: [3200, 900], dur: 0.13, vol: 0.075 });
      }
    }
    const lead = LEAD[bar][s];
    if (lead) synth.tone({ at, type: 'square', freq: midi(lead), cutoff: 4000, dur: 0.24, vol: 0.16 });
    if (!club) return;

    synth.noise({ at, type: 'highpass', freq: 9500, dur: 0.03, vol: 0.1 });
    if (lead) synth.tone({ at, type: 'triangle', freq: midi(lead + 12), dur: 0.26, vol: 0.12 });
    // カウベルと、2小節ごとの締めの太鼓
    if (s === 3 || s === 6 || s === 11) {
      synth.tone({ at, type: 'square', freq: 587, cutoff: 3000, dur: 0.07, vol: 0.05 });
      synth.tone({ at, type: 'square', freq: 845, cutoff: 3000, dur: 0.07, vol: 0.05 });
    }
    if (bar % 2 === 1 && s >= 13) {
      const freq = 420 - (s - 13) * 90;
      synth.tone({ at, type: 'sine', freq: [freq, freq * 0.6], dur: 0.12, vol: 0.22 });
    }
  }
}
