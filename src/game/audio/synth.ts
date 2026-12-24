export type Sweep = number | readonly [from: number, to: number];

interface Voice {
  at: number;
  dur: number;
  vol: number;
  /** 省略時は打楽器のように即座に立ち上がる */
  attack?: number;
}

export interface Tone extends Voice {
  type: OscillatorType;
  freq: Sweep;
  cutoff?: Sweep;
}

export interface Noise extends Voice {
  type: BiquadFilterType;
  freq: Sweep;
  q?: number;
}

/** 波形の途中で切るとプチッと鳴るため、即時停止でもこの秒数だけ絞る */
const CUT_FADE = 0.005;

interface Bus {
  gain: GainNode;
  sources: Set<AudioScheduledSourceNode>;
  retired: boolean;
}

export function createNoise(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function sweep(param: AudioParam, value: Sweep, at: number, dur: number) {
  const [from, to] = typeof value === 'number' ? [value, value] : value;
  param.setValueAtTime(from, at);
  if (to !== from) param.exponentialRampToValueAtTime(to, at + dur);
}

/** 短い音の集まり。cut() で、予約済みの音も含めてまとめて止められる */
export class Synth {
  private bus: Bus;

  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly out: AudioNode,
    private readonly noiseBuffer: AudioBuffer,
  ) {
    this.bus = this.createBus();
  }

  tone(v: Tone) {
    const osc = this.ctx.createOscillator();
    osc.type = v.type;
    sweep(osc.frequency, v.freq, v.at, v.dur);
    let filter: BiquadFilterNode | null = null;
    if (v.cutoff !== undefined) {
      filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      sweep(filter.frequency, v.cutoff, v.at, v.dur);
    }
    this.play(osc, filter, v);
    osc.start(v.at);
    osc.stop(v.at + v.dur);
  }

  noise(v: Noise) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = v.type;
    filter.Q.value = v.q ?? 1;
    sweep(filter.frequency, v.freq, v.at, v.dur);
    this.play(src, filter, v);
    src.start(v.at, Math.random() * 0.9);
    src.stop(v.at + v.dur);
  }

  cut() {
    const bus = this.bus;
    if (bus.sources.size === 0) return;
    this.bus = this.createBus();
    const now = this.ctx.currentTime;
    bus.retired = true;
    bus.gain.gain.setValueAtTime(1, now);
    bus.gain.gain.linearRampToValueAtTime(0, now + CUT_FADE);
    for (const src of bus.sources) src.stop(now + CUT_FADE);
  }

  private createBus(): Bus {
    const gain = this.ctx.createGain();
    gain.connect(this.out);
    return { gain, sources: new Set(), retired: false };
  }

  private play(src: AudioScheduledSourceNode, filter: BiquadFilterNode | null, { at, dur, vol, attack = 0 }: Voice) {
    const bus = this.bus;
    const env = this.ctx.createGain();
    if (attack > 0) {
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(vol, at + attack);
    } else {
      env.gain.setValueAtTime(vol, at);
    }
    env.gain.exponentialRampToValueAtTime(vol * 0.002, at + dur);
    if (filter) src.connect(filter).connect(env);
    else src.connect(env);
    env.connect(bus.gain);

    bus.sources.add(src);
    src.onended = () => {
      src.disconnect();
      filter?.disconnect();
      env.disconnect();
      bus.sources.delete(src);
      if (bus.retired && bus.sources.size === 0) bus.gain.disconnect();
    };
  }
}
