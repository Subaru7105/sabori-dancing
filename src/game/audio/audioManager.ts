import type { AudioPort, Volumes } from '../contracts';
import { DASH_TIME } from '../../config/balance';
import type { TrackId } from '../../config/tracks';
import type { DodgeRank } from '../core/types';
import { midi, Music, stepTimeOf } from './music';
import { SCORES } from './scores';
import { createNoise, Synth } from './synth';

/** 音量1のときの内部レベル。全部が重なっても歪みにくい値に抑える */
const SFX_LEVEL = 1;
const BGM_LEVEL = 0.6;
/** 盛り上がり0のときの、音量とこもり具合。イヤホンから漏れるくらいから始める */
const QUIET_GAIN = 0.3;
const QUIET_CUTOFF = 900;
const OPEN_CUTOFF = 20000;
const DUCKED = 0.22;
const DUCK_TIME = 0.012;
const UNDUCK_TIME = 0.3;
/** 足音はBGMが下がりきるのを待って鳴らす。最初の一歩は小さく、かき消されるため */
const DUCK_SETTLE = 0.05;

const clamp01 = (n: number) => (n > 0 ? Math.min(1, n) : 0);
const mix = (from: number, to: number, k: number) => from + (to - from) * k;

/** 0.8までは素通しし、それを超えた分だけを丸めて1未満に収める */
function createLimiter(ctx: BaseAudioContext, destination: AudioNode): AudioNode {
  const RANGE = 4;
  const KNEE = 0.8;
  const curve = new Float32Array(8193);
  for (let i = 0; i < curve.length; i++) {
    const x = ((i / (curve.length - 1)) * 2 - 1) * RANGE;
    const over = Math.abs(x) - KNEE;
    const y = over <= 0 ? Math.abs(x) : KNEE + 0.18 * Math.tanh(over / 0.18);
    curve[i] = Math.sign(x) * y;
  }
  const input = ctx.createGain();
  input.gain.value = 1 / RANGE;
  const shaper = ctx.createWaveShaper();
  shaper.curve = curve;
  input.connect(shaper).connect(destination);
  return input;
}

interface Rig {
  ctx: AudioContext;
  sfxGain: GainNode;
  bgmGain: GainNode;
  duck: GainNode;
  /** 盛り上がりに応じて、BGMの音量とこもり具合を変える */
  swell: GainNode;
  muffle: BiquadFilterNode;
  sfx: Synth;
  /** 先に予約する足音。途中で終わったら取り消せるよう、ほかの効果音と分ける */
  steps: Synth;
  /** サボり中だけの効果音。仕事に戻ったら余韻ごと消す */
  party: Synth;
  music: Music;
}

/** 効果音とBGMはすべて Web Audio API で合成しており、音声ファイルは使わない */
export class AudioManager implements AudioPort {
  private rig: Rig | null = null;
  private volumes: Volumes = { sfx: 1, bgm: 1 };
  private track: TrackId = 'disco';
  private ducked = false;
  private duckedAt = -Infinity;
  private paused = false;
  private leftFoot = false;

  /** 引数は、測定とテストで別のコンテキストに差し替えるためのもの */
  constructor(private readonly createContext: () => AudioContext = () => new AudioContext()) {}

  unlock() {
    if (!this.rig) {
      try {
        this.rig = this.build(this.createContext());
        this.rig.music.setTrack(this.track);
      } catch {
        return; // 音を出せない環境でも、ゲームは続けられるようにする
      }
    }
    this.resume();
  }

  setVolumes({ sfx, bgm }: Volumes) {
    this.volumes = { sfx: clamp01(sfx), bgm: clamp01(bgm) };
    if (this.rig) this.applyVolumes(this.rig);
  }

  suspend() {
    if (!this.rig) return;
    this.paused = true;
    this.rig.music.setPaused(true);
    this.switchContext('suspend');
  }

  resume() {
    if (!this.rig) return;
    this.paused = false;
    this.switchContext('resume');
    this.rig.music.setPaused(false);
  }

  startMusic(intensity: number, from = 0) {
    if (!this.rig) return;
    const k = clamp01(intensity);
    this.rig.swell.gain.value = mix(QUIET_GAIN, 1, k);
    this.rig.muffle.frequency.value = QUIET_CUTOFF * (OPEN_CUTOFF / QUIET_CUTOFF) ** k;
    this.rig.music.start(k === 1, from);
  }

  beat() {
    return this.audible()?.music.beat() ?? null;
  }

  setTrack(id: TrackId) {
    this.track = id;
    this.rig?.music.setTrack(id);
  }

  /** 選んだ曲の出だしを、上司に聞こえない程度に口ずさむ */
  preview() {
    const rig = this.audible();
    if (!rig) return;
    rig.party.cut();
    const at = rig.ctx.currentTime;
    SCORES[this.track].lead[0].slice(0, 9).forEach((note, i) => {
      if (note) rig.party.tone({ at: at + i * stepTimeOf(this.track), type: 'triangle', freq: midi(note), dur: 0.16, vol: 0.13 });
    });
  }

  stopMusic() {
    this.rig?.music.stop();
    this.rig?.party.cut();
  }

  setDucked(on: boolean) {
    if (!this.rig || this.ducked === on) return;
    this.ducked = on;
    const { ctx, duck } = this.rig;
    const now = ctx.currentTime;
    if (on) this.duckedAt = now;
    else this.rig.steps.cut();
    duck.gain.cancelScheduledValues(now);
    duck.gain.setTargetAtTime(on ? DUCKED : 1, now, on ? DUCK_TIME : UNDUCK_TIME);
  }

  /** ドア越しの革靴。かかと「コ」、靴底「ツ」の順に鳴り、近いほど大きくこもりが取れる */
  footstep(loudness: number, after: number) {
    const k = clamp01(loudness);
    const rig = this.audible();
    if (!rig || k === 0) return;
    // 予約している間にも時計は進むので、どの1歩も同じ時刻から数える
    const at = Math.max(rig.ctx.currentTime, this.duckedAt + Math.max(after, DUCK_SETTLE));
    this.leftFoot = !this.leftFoot;
    const pitch = (this.leftFoot ? 1 : 0.93) * mix(0.98, 1.02, Math.random());
    const vol = mix(0.2, 1, k);
    const { steps: sfx } = rig;
    // 小さなスピーカーでも聞こえるよう、低音ではなく1〜3kHzの打撃音を主役にする
    sfx.noise({ at, type: 'bandpass', freq: mix(1300, 2100, k) * pitch, q: 1.6, dur: 0.085, vol: 0.86 * vol });
    sfx.tone({ at, type: 'sine', freq: [1450 * pitch, 1050 * pitch], dur: 0.1, vol: 0.34 * vol });
    sfx.tone({ at, type: 'sine', freq: [230 * pitch, 90], dur: 0.1, vol: 0.22 * vol });
    sfx.noise({ at: at + 0.055, type: 'bandpass', freq: 1900 * pitch, q: 1.5, dur: 0.075, vol: 0.5 * vol });
    sfx.noise({ at, type: 'highpass', freq: 4000, dur: 0.02, vol: 0.2 * k * k });
  }

  /** ガチャッ */
  doorOpen() {
    const rig = this.audible();
    if (!rig) return;
    const { sfx } = rig;
    const at = rig.ctx.currentTime;
    const latch = at + 0.085;
    sfx.noise({ at, type: 'bandpass', freq: 2600, q: 1.2, dur: 0.06, vol: 0.95 });
    sfx.tone({ at, type: 'square', freq: [420, 180], dur: 0.05, vol: 0.16 });
    sfx.noise({ at: latch, type: 'bandpass', freq: 1700, q: 0.8, dur: 0.22, vol: 0.92 });
    sfx.tone({ at: latch, type: 'sine', freq: [190, 60], dur: 0.2, vol: 0.2 });
    // 倍音の揃わない響きで、金属の取っ手らしくする
    for (const freq of [1870, 2730, 4110]) {
      sfx.tone({ at: latch, type: 'sine', freq, dur: 0.22, vol: 0.1 });
    }
  }

  doorClose() {
    const rig = this.audible();
    if (!rig) return;
    const { sfx } = rig;
    const at = rig.ctx.currentTime;
    sfx.tone({ at, type: 'sine', freq: [170, 55], dur: 0.2, vol: 0.5 });
    sfx.noise({ at, type: 'lowpass', freq: 1100, dur: 0.11, vol: 0.6 });
    sfx.noise({ at: at + 0.07, type: 'bandpass', freq: 2400, q: 2, dur: 0.03, vol: 0.4 });
  }

  /** ぴょこっ */
  slackStart() {
    const rig = this.audible();
    if (!rig) return;
    const at = rig.ctx.currentTime;
    rig.party.tone({ at, type: 'triangle', freq: [420, 780], dur: 0.07, vol: 0.28 });
    rig.party.tone({ at: at + 0.075, type: 'triangle', freq: [700, 1250], dur: 0.09, vol: 0.28 });
  }

  /** スンッ */
  sun() {
    const rig = this.audible();
    if (!rig) return;
    const { sfx } = rig;
    const now = rig.ctx.currentTime;
    sfx.noise({ at: now, type: 'bandpass', freq: [900, 5200], q: 1.4, dur: DASH_TIME, vol: 0.4, attack: 0.03 });
    const at = now + DASH_TIME;
    sfx.noise({ at, type: 'bandpass', freq: [6500, 1400], q: 1.2, dur: 0.08, vol: 0.9, attack: 0.012 });
    sfx.tone({ at: at + 0.045, type: 'triangle', freq: [620, 210], dur: 0.095, vol: 0.45 });
  }

  /** ドアの「ガチャッ」と重ならないよう、一拍おいて鳴らす */
  dodge(rank: DodgeRank) {
    const rig = this.audible();
    if (!rig) return;
    const at = rig.ctx.currentTime + 0.4;
    const melody = rank === 'god' ? [1047, 1319, 1568, 2093, 2637] : [784, 1047];
    melody.forEach((freq, i) => {
      const last = i === melody.length - 1;
      rig.sfx.tone({ at: at + i * 0.07, type: 'triangle', freq, dur: last ? 0.4 : 0.12, vol: 0.24 });
    });
  }

  // mirrorBall() と同時に鳴っても濁らないよう、BGMの調の五音で揃え、音域を分ける
  levelUp() {
    const rig = this.audible();
    if (!rig) return;
    const at = rig.ctx.currentTime;
    [659, 880, 1047, 1319].forEach((freq, i) => {
      rig.party.tone({ at: at + i * 0.055, type: 'triangle', freq, dur: i === 3 ? 0.45 : 0.14, vol: 0.24 });
    });
  }

  mirrorBall() {
    const rig = this.audible();
    if (!rig) return;
    const at = rig.ctx.currentTime + 0.12;
    [2093, 2637, 3136, 3520, 4186, 3520, 4186, 5274].forEach((freq, i) => {
      rig.party.tone({ at: at + i * 0.06, type: 'sine', freq, dur: 0.4, vol: 0.09 });
    });
    rig.party.noise({ at, type: 'highpass', freq: [5000, 10000], dur: 0.6, vol: 0.07, attack: 0.25 });
  }

  key() {
    const rig = this.audible();
    if (!rig) return;
    const freq = 1800 + Math.random() * 1600;
    rig.sfx.noise({ at: rig.ctx.currentTime, type: 'bandpass', freq, dur: 0.03, vol: 0.26 });
  }

  /** 手拍子代わりにガションと鳴くコピー機 */
  copier() {
    const rig = this.audible();
    if (!rig) return;
    const at = rig.ctx.currentTime;
    rig.party.tone({ at, type: 'sawtooth', freq: [95, 140], cutoff: 1600, dur: 0.09, vol: 0.14 });
    rig.party.noise({ at: at + 0.09, type: 'bandpass', freq: [1100, 2400], dur: 0.09, vol: 0.35 });
  }

  /** デデーン。ドアの音と重なるため、少し待ってから鳴らす */
  caught() {
    const rig = this.audible();
    if (!rig) return;
    const at = rig.ctx.currentTime + 0.24;
    const hit = (start: number, dur: number, fall: number) => {
      for (const freq of [147, 208, 294, 415]) {
        rig.sfx.tone({ at: start, type: 'sawtooth', freq: [freq, freq * fall], cutoff: [3200, 500], dur, vol: 0.15 });
      }
      rig.sfx.tone({ at: start, type: 'sine', freq: [120, 45], dur: 0.25, vol: 0.35 });
    };
    hit(at, 0.12, 1);
    hit(at + 0.15, 1.1, 0.9);
  }

  /** ワン、ワン、ワン、ワ〜ン……チーン */
  overwork() {
    const rig = this.audible();
    if (!rig) return;
    const { sfx } = rig;
    const at = rig.ctx.currentTime;
    [392, 370, 349].forEach((freq, i) => {
      sfx.tone({ at: at + i * 0.27, type: 'sawtooth', freq, cutoff: [500, 1800], dur: 0.25, vol: 0.3, attack: 0.05 });
    });
    sfx.tone({ at: at + 0.81, type: 'sawtooth', freq: [330, 262], cutoff: [2000, 500], dur: 0.75, vol: 0.32, attack: 0.05 });
    sfx.tone({ at: at + 1.5, type: 'sine', freq: 2093, dur: 0.9, vol: 0.2 });
    sfx.tone({ at: at + 1.5, type: 'sine', freq: 5620, dur: 0.35, vol: 0.06 });
  }

  /** 止まっている間に予約した音は再開時にまとめて鳴るため、動いているときだけ鳴らす */
  private audible(): Rig | null {
    return this.rig && !this.paused && this.rig.ctx.state === 'running' ? this.rig : null;
  }

  private applyVolumes(rig: Rig) {
    rig.sfxGain.gain.value = this.volumes.sfx * SFX_LEVEL;
    rig.bgmGain.gain.value = this.volumes.bgm * BGM_LEVEL;
  }

  private switchContext(to: 'suspend' | 'resume') {
    try {
      this.rig?.ctx[to]()?.catch(() => {});
    } catch {
      // 拒否されても、次のユーザー操作の unlock() で再び試みる
    }
  }

  private build(ctx: AudioContext): Rig {
    const master = createLimiter(ctx, ctx.destination);
    const gain = (to: AudioNode) => {
      const node = ctx.createGain();
      node.connect(to);
      return node;
    };
    const sfxGain = gain(master);
    const bgmGain = gain(master);
    const duck = gain(bgmGain);
    const swell = gain(duck);
    const muffle = ctx.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.connect(swell);
    const noise = createNoise(ctx);
    const rig: Rig = {
      ctx, sfxGain, bgmGain, duck, swell, muffle,
      sfx: new Synth(ctx, sfxGain, noise),
      steps: new Synth(ctx, sfxGain, noise),
      party: new Synth(ctx, sfxGain, noise),
      music: new Music(ctx, muffle, noise),
    };
    this.applyVolumes(rig);
    return rig;
  }
}
