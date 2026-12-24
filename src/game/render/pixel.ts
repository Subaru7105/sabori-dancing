/** アンチエイリアスなしのドット絵を組み立てる最小限の道具 */
export type Vec = readonly [number, number];
export const INK = 0x35202e;

const ch = (c: number, s: number) => (c >> s) & 255;
export function mix(a: number, b: number, t: number): number {
  const f = (s: number) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * t) << s;
  return f(16) | f(8) | f(0);
}
/** 影は紫、光はクリームに寄せて、全体を暖色でまとめる */
export const dark = (c: number, t = 0.25) => mix(c, 0x3c1838, t);
export const light = (c: number, t = 0.3) => mix(c, 0xfff6da, t);

/** 0..1 の決まった乱数 */
export function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** v が a..b を進む割合 */
export const span = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));

export class Px {
  readonly d: Int32Array;
  /** 描かれた範囲（両端を含む）。何もない場所の走査を省くために使う */
  private x0 = Infinity;
  private y0 = Infinity;
  private x1 = -1;
  private y1 = -1;
  constructor(
    readonly w: number,
    readonly h: number,
    /** 原点の位置。座標はすべてここからの相対値 */
    public ox = 0,
    public oy = 0,
  ) {
    this.d = new Int32Array(w * h).fill(-1);
  }

  set(x: number, y: number, c: number): void {
    const i = Math.floor(x + this.ox);
    const j = Math.floor(y + this.oy);
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return;
    this.d[j * this.w + i] = c;
    this.cover(i, j);
  }

  private cover(i: number, j: number): void {
    if (i < this.x0) this.x0 = i;
    if (i > this.x1) this.x1 = i;
    if (j < this.y0) this.y0 = j;
    if (j > this.y1) this.y1 = j;
  }

  private coverAll(): void {
    this.cover(0, 0);
    this.cover(this.w - 1, this.h - 1);
  }

  get(x: number, y: number): number {
    const i = Math.floor(x + this.ox);
    const j = Math.floor(y + this.oy);
    return i >= 0 && j >= 0 && i < this.w && j < this.h ? this.d[j * this.w + i]! : -1;
  }

  rect(x: number, y: number, w: number, h: number, c: number): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }

  poly(pts: readonly Vec[], c: number): void {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      const cy = y + 0.5;
      const xs: number[] = [];
      pts.forEach((a, i) => {
        const b = pts[(i + 1) % pts.length]!;
        if (a[1] <= cy !== b[1] <= cy) xs.push(a[0] + ((cy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      });
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.ceil(xs[k]! - 0.5); x + 0.5 < xs[k + 1]!; x++) this.set(x, y, c);
      }
    }
  }

  /** 2:1 の線が必ず2ドットずつの階段になる直線 */
  line(a: Vec, b: Vec, c: number): void {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const n = Math.max(Math.abs(dx), Math.abs(dy));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      this.set(a[0] + dx * t, a[1] + dy * t, c);
    }
  }

  disc(cx: number, cy: number, rx: number, ry: number, c: number): void {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) this.set(x, y, c);
      }
    }
  }

  /** 別の絵を重ねる。edge を渡すと、既にある絵との境目だけに縁を引く */
  stamp(src: Px, dx = 0, dy = 0, edge = -1): void {
    const at = (i: number, j: number) => (i >= 0 && j >= 0 && i < src.w && j < src.h ? src.d[j * src.w + i]! : -1);
    for (let j = src.y0 - 1; j <= src.y1 + 1; j++) {
      for (let i = src.x0 - 1; i <= src.x1 + 1; i++) {
        const c = at(i, j);
        const x = i - src.ox + dx;
        const y = j - src.oy + dy;
        if (c >= 0) this.set(x, y, c);
        else if (edge >= 0 && this.get(x, y) >= 0) {
          if (at(i - 1, j) >= 0 || at(i + 1, j) >= 0 || at(i, j - 1) >= 0 || at(i, j + 1) >= 0) this.set(x, y, edge);
        }
      }
    }
  }

  outline(c = INK): this {
    const s = this.d.slice();
    const { w, h } = this;
    const x0 = Math.max(0, this.x0 - 1);
    const y0 = Math.max(0, this.y0 - 1);
    const x1 = Math.min(w - 1, this.x1 + 1);
    const y1 = Math.min(h - 1, this.y1 + 1);
    for (let j = y0; j <= y1; j++) {
      for (let i = x0; i <= x1; i++) {
        const k = j * w + i;
        if (s[k]! >= 0) continue;
        if ((i > 0 && s[k - 1]! >= 0) || (i < w - 1 && s[k + 1]! >= 0) || (j > 0 && s[k - w]! >= 0) || (j < h - 1 && s[k + w]! >= 0)) this.d[k] = c;
      }
    }
    if (this.x1 >= 0) {
      this.cover(x0, y0);
      this.cover(x1, y1);
    }
    return this;
  }

  mirrored(): Px {
    const r = new Px(this.w, this.h, this.w - this.ox, this.oy);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) r.d[j * this.w + this.w - 1 - i] = this.d[j * this.w + i]!;
    r.coverAll();
    return r;
  }

  /** 行ごとに横へずらす。植物や機械を揺らす絵を作る */
  sheared(shift: (heightFromOrigin: number) => number): Px {
    const r = new Px(this.w, this.h, this.ox, this.oy);
    for (let j = 0; j < this.h; j++) {
      const s = Math.round(shift(this.oy - j));
      for (let i = 0; i < this.w; i++) {
        const c = this.d[j * this.w + i]!;
        if (c >= 0 && i + s >= 0 && i + s < this.w) r.d[j * this.w + i + s] = c;
      }
    }
    r.coverAll();
    return r;
  }

  // --- アイソメ。1/8タイル単位に丸めて、辺を必ず 2:1 に保つ ---
  at(x: number, y: number, z = 0): Vec {
    const a = Math.round(x * 8);
    const b = Math.round(y * 8);
    return [(a - b) * 2, a + b - z];
  }

  top(z: number, x0: number, y0: number, x1: number, y1: number, c: number): void {
    this.poly([this.at(x0, y0, z), this.at(x1, y0, z), this.at(x1, y1, z), this.at(x0, y1, z)], c);
  }

  /** y が一定の面（画面では左下を向く） */
  faceY(y: number, x0: number, x1: number, z0: number, z1: number, c: number): void {
    this.poly([this.at(x0, y, z1), this.at(x1, y, z1), this.at(x1, y, z0), this.at(x0, y, z0)], c);
  }

  /** x が一定の面（画面では右下を向く） */
  faceX(x: number, y0: number, y1: number, z0: number, z1: number, c: number): void {
    this.poly([this.at(x, y0, z1), this.at(x, y1, z1), this.at(x, y1, z0), this.at(x, y0, z0)], c);
  }

  lineI(a: readonly [number, number, number], b: readonly [number, number, number], c: number): void {
    this.line(this.at(...a), this.at(...b), c);
  }

  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: number, topC = light(c, 0.35)): void {
    this.faceY(y1, x0, x1, z0, z1, c);
    this.faceX(x1, y0, y1, z0, z1, dark(c, 0.24));
    this.top(z1, x0, y0, x1, y1, topC);
    if (z1 - z0 > 3) {
      this.lineI([x0, y1, z1], [x1, y1, z1], light(topC, 0.45));
      this.lineI([x1, y1, z1], [x1, y0, z1], light(topC, 0.3));
    }
  }

  canvas(): HTMLCanvasElement {
    return packFrames([this], 1);
  }
}

/** 同じ大きさの絵を格子に並べた1枚のシートにする */
export function packFrames(frames: readonly Px[], cols: number): HTMLCanvasElement {
  const { w, h } = frames[0]!;
  const cv = document.createElement('canvas');
  cv.width = w * Math.min(cols, frames.length);
  cv.height = h * Math.ceil(frames.length / cols);
  const ctx = cv.getContext('2d')!;
  frames.forEach((f, n) => {
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < f.d.length; i++) {
      const c = f.d[i]!;
      if (c < 0) continue;
      img.data[i * 4] = ch(c, 16);
      img.data[i * 4 + 1] = ch(c, 8);
      img.data[i * 4 + 2] = ch(c, 0);
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, (n % cols) * w, Math.floor(n / cols) * h);
  });
  return cv;
}

/** タイル w×d、高さ h の物体を描く。原点は奥の角の床 */
export function isoObj(w: number, d: number, h: number, draw: (p: Px) => void, outlined = true): Px {
  const pad = 6;
  const p = new Px(Math.ceil((w + d) * 16) + pad * 2, Math.ceil((w + d) * 8 + h) + pad * 2, Math.ceil(d * 16) + pad, h + pad);
  draw(p);
  return outlined ? p.outline() : p;
}
