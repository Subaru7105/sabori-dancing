import { trackOf, type TrackId } from '../../config/tracks';
import { SCORES, type Score } from './scores';
import { Synth } from './synth';

/** 何秒先まで予約するか。描画が重くタイマーが遅れても途切れない長さにする */
const LOOKAHEAD = 0.2;
const TICK_MS = 40;

/** 16分音符1つの秒数 */
export const stepTimeOf = (id: TrackId) => 60 / trackOf(id).bpm / 4;
export const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);
const BAR = 16;

/** BGMの演奏。16分音符ごとに少し先まで予約していく */
export class Music {
  private readonly synth: Synth;
  private timer: ReturnType<typeof setInterval> | null = null;
  private playing = false;
  private paused = false;
  private step = 0;
  private nextAt = 0;
  private full = false;
  private score: Score = SCORES.disco;
  private stepTime = stepTimeOf('disco');

  constructor(private readonly ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer) {
    this.synth = new Synth(ctx, out, noise);
  }

  /** 再生中なら、その場で新しい曲の頭に切り替える */
  setTrack(id: TrackId) {
    if (this.score === SCORES[id]) return;
    this.score = SCORES[id];
    this.stepTime = stepTimeOf(id);
    if (!this.playing) return;
    this.stop();
    this.start(this.full);
  }

  /** full: 全員そろったときの、音を足した編曲 */
  start(full: boolean, from = 0) {
    this.full = full;
    if (this.playing) return;
    this.playing = true;
    // 途中から始めるときは、次の16分音符から入る
    this.step = Math.ceil(from * 4);
    this.nextAt = this.ctx.currentTime + Math.max(from ? 0 : 0.03, (this.step - from * 4) * this.stepTime);
    this.updateTimer();
  }

  stop() {
    this.playing = false;
    this.updateTimer();
    this.synth.cut();
  }

  /** 曲の頭からの拍数 */
  beat(): number | null {
    return this.playing ? Math.max(0, this.step - (this.nextAt - this.ctx.currentTime) / this.stepTime) / 4 : null;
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
    const steps = this.score.lead.length * BAR;
    // タイマーが遅れて過ぎた分は鳴らさずに飛ばし、拍の位置だけを保つ
    if (this.nextAt < now) {
      const missed = Math.ceil((now - this.nextAt) / this.stepTime);
      this.step = (this.step + missed) % steps;
      this.nextAt += missed * this.stepTime;
    }
    while (this.nextAt < now + LOOKAHEAD) {
      this.play(this.step, this.nextAt);
      this.step = (this.step + 1) % steps;
      this.nextAt += this.stepTime;
    }
  }

  private play(step: number, at: number) {
    const bar = step >> 4;
    const s = step & 15;
    const { synth, score } = this;

    if (score.kick.includes(s)) synth.tone({ at, type: 'sine', freq: [150, 45], dur: 0.2, vol: 0.5 });
    if (score.snare.includes(s)) synth.noise({ at, type: 'bandpass', freq: 1700, q: 0.8, dur: 0.13, vol: 0.5 });
    if (score.hat.includes(s)) synth.noise({ at, type: 'highpass', freq: 8000, dur: 0.09, vol: 0.2 });
    if (score.rim.includes(s)) synth.tone({ at, type: 'triangle', freq: [1250, 900], dur: 0.05, vol: 0.2 });

    const bass = score.bass[s];
    if (bass !== null) {
      const freq = midi(score.roots[bar % score.roots.length] + bass);
      synth.tone({ at, type: 'sawtooth', freq, cutoff: [1400, 350], dur: this.stepTime * 1.1, vol: 0.26 });
    }
    if (score.stabs.includes(s)) {
      for (const n of score.chords[bar % score.chords.length]) {
        synth.tone({ at, type: 'square', freq: midi(n), cutoff: [3200, 900], dur: 0.13, vol: 0.075 });
      }
    }
    const lead = score.lead[bar][s];
    if (lead) synth.tone({ at, type: score.leadWave, freq: midi(lead), cutoff: 4000, dur: 0.24, vol: 0.16 });
    if (!this.full) return;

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
