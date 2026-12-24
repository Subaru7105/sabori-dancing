/** 予約された音と音量を、時刻を指定して調べられる偽の AudioContext */
type Kind = 'set' | 'linear' | 'exp' | 'target';
interface ParamEvent { kind: Kind; value: number; at: number; tc: number }

class FakeParam {
  private events: ParamEvent[] = [];
  constructor(private readonly ctx: FakeAudioContext, private base: number) {}

  get value() { return this.valueAt(this.ctx.currentTime); }
  set value(v: number) { this.add('set', v, this.ctx.currentTime); }

  setValueAtTime(v: number, at: number) { return this.add('set', v, at); }
  linearRampToValueAtTime(v: number, at: number) { return this.add('linear', v, at); }
  exponentialRampToValueAtTime(v: number, at: number) {
    if (v <= 0) throw new RangeError('指数変化の目標は0にできない');
    return this.add('exp', v, at);
  }
  setTargetAtTime(v: number, at: number, tc: number) { return this.add('target', v, at, tc); }
  cancelScheduledValues(at: number) {
    this.events = this.events.filter((e) => e.at < at);
    return this;
  }

  valueAt(t: number): number {
    let value = this.base;
    let from = 0;
    let target: ParamEvent | null = null;
    const settle = (at: number) =>
      target ? target.value + (value - target.value) * Math.exp(-(at - target.at) / target.tc) : value;
    for (const e of this.events) {
      if (e.at > t) {
        const k = (t - from) / (e.at - from);
        if (e.kind === 'linear') return value + (e.value - value) * k;
        if (e.kind === 'exp') return value * (e.value / value) ** k;
        break;
      }
      value = settle(e.at);
      target = e.kind === 'target' ? e : null;
      if (!target) value = e.value;
      from = e.at;
    }
    return settle(t);
  }

  private add(kind: Kind, value: number, at: number, tc = 0) {
    if (![value, at, tc].every(Number.isFinite)) throw new TypeError('有限の数でない');
    this.events.push({ kind, value, at, tc });
    this.events.sort((a, b) => a.at - b.at);
    return this;
  }
}

export class FakeNode {
  outputs = new Set<FakeNode>();
  gain?: FakeParam;
  constructor(readonly ctx: FakeAudioContext) {}
  connect(to: FakeNode) {
    this.outputs.add(to);
    this.ctx.connected.add(this);
    return to;
  }
  disconnect() {
    this.outputs.clear();
    this.ctx.connected.delete(this);
  }
}

export class FakeSource extends FakeNode {
  startAt = Infinity;
  stopAt = Infinity;
  ended = false;
  onended: (() => void) | null = null;
  frequency = new FakeParam(this.ctx, 440);
  start(at: number) {
    this.startAt = at;
    this.ctx.sources.push(this);
  }
  stop(at: number) { this.stopAt = Math.max(at, this.ctx.currentTime); }
}

export class FakeAudioContext {
  currentTime = 0;
  sampleRate = 100;
  state: string = 'suspended';
  sources: FakeSource[] = [];
  connected = new Set<FakeNode>();
  destination = new FakeNode(this);
  rejectResume = false;

  resume() {
    if (this.rejectResume) return Promise.reject(new Error('NotAllowedError'));
    this.state = 'running';
    return Promise.resolve();
  }
  suspend() {
    this.state = 'suspended';
    return Promise.resolve();
  }

  createGain() {
    const node = new FakeNode(this);
    node.gain = new FakeParam(this, 1);
    return node;
  }
  createBiquadFilter() {
    return Object.assign(new FakeNode(this), { frequency: new FakeParam(this, 350), Q: new FakeParam(this, 1) });
  }
  createWaveShaper() { return new FakeNode(this); }
  createOscillator() { return new FakeSource(this); }
  createBufferSource() { return new FakeSource(this); }
  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }

  /** 時刻だけを進める。止まっている間は進まない */
  advance(sec: number) {
    if (this.state !== 'running') return;
    this.currentTime += sec;
    for (const s of this.sources) {
      if (s.ended || s.stopAt > this.currentTime) continue;
      s.ended = true;
      s.onended?.();
    }
  }

  /** まだ終わっていない音（予約済みを含む） */
  live() { return this.sources.filter((s) => !s.ended); }
}

/** 音源から出口までの音量。鳴っていなければ0 */
export function levelAt(src: FakeSource, t: number): number {
  if (t < src.startAt || t >= src.stopAt) return 0;
  const walk = (node: FakeNode): number => {
    if (node === src.ctx.destination) return 1;
    const own = node.gain ? node.gain.valueAt(t) : 1;
    return own * [...node.outputs].reduce((sum, next) => sum + walk(next), 0);
  };
  return walk(src);
}
