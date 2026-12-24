/** 演出用の小さな絵 */
import { dark, INK, light, mix, Px } from './pixel';
import type { Vec } from './pixel';

export const BALL_FRAMES = 6;
/** ミラーボール。frame ぶんだけ鏡の列がずれる */
export function mirrorBall(frame: number): Px {
  const R = 15;
  const p = new Px(R * 2 + 6, R * 2 + 12, R + 3, R + 9);
  for (let y = -R; y < R; y++) {
    for (let x = -R; x < R; x++) {
      const u = (x + 0.5) / R;
      const v = (y + 0.5) / R;
      if (u * u + v * v > 1) continue;
      const lat = Math.asin(v) * 4.5;
      const lon = (Math.asin(Math.max(-1, Math.min(1, u / Math.sqrt(1 - v * v)))) + (frame / BALL_FRAMES) * 0.4488) / 0.4488;
      const a = Math.floor(lat);
      const b = Math.floor(lon + 40);
      const seam = lat - a < 0.24 || lon + 40 - b < 0.16;
      const n = ((a * 7 + b * 5) % 9 + 9) % 9;
      const glow = Math.max(0, 1 - Math.hypot(u + 0.4, v + 0.45) / 1.5);
      let c = mix([0x7467a8, 0x8f86c4, 0xb8b4e6, 0x6a5a98, 0xd8d6fa, 0xff9fd0, 0x86e6f4, 0x9a90d0, 0xffe79a][n]!, 0xffffff, glow * 0.6);
      if (seam) c = dark(c, 0.45);
      p.set(x, y, c);
    }
  }
  p.rect(-3, -R - 3, 6, 4, 0xa79fc4);
  return p.outline(0x2c2140);
}

export function glow(rx: number, ry: number): Px {
  const p = new Px(rx * 2 + 2, ry * 2 + 2, rx + 1, ry + 1);
  p.disc(0, 0, rx, ry, 0xffffff);
  return p;
}

export function tile(): Px {
  const p = new Px(32, 16, 16, 0);
  p.poly([[0, 1], [14, 8], [0, 15], [-14, 8]], 0xffffff);
  return p;
}

export function note(kind: number): Px {
  const p = new Px(16, 18, 8, 14);
  const c = 0xffffff;
  p.disc(-2, -1, 2.6, 2, c);
  p.rect(0, -10, 1, 9, c);
  if (kind) { p.rect(1, -10, 4, 2, c); p.rect(5, -10, 1, 7, c); p.disc(4, -2, 2.4, 2, c); }
  else { p.rect(1, -10, 2, 2, c); p.rect(3, -8, 1, 3, c); }
  return p.outline(0x3a2448);
}

export function paper(kind: number): Px {
  const p = new Px(16, 14, 8, 7);
  const q: Vec[] = kind === 0 ? [[-5, 0], [0, -3], [5, 0], [0, 3]] : kind === 1 ? [[-3, -4], [3, -2], [3, 4], [-3, 2]] : [[-5, -1], [4, -2], [5, 1], [-4, 2]];
  p.poly(q, 0xfffdf5);
  p.rect(-1, 0, 3, 1, 0xb9adb4);
  return p.outline();
}

export function can(): Px {
  const p = new Px(10, 12, 5, 6);
  p.rect(-2, -3, 4, 6, 0x3f8fd6); p.rect(1, -3, 1, 6, 0x2a62a0); p.rect(-2, -3, 4, 1, 0xf4f4fa); p.rect(-2, 0, 3, 1, 0xffffff);
  return p.outline();
}

/** 自分の席を示す目印 */
export function marker(): Px {
  const p = new Px(18, 18, 9, 15);
  p.rect(-2, -11, 5, 4, 0xf0353c);
  p.poly([[-5, -7], [6, -7], [0.5, -1]], 0xf0353c);
  p.rect(-1, -10, 1, 3, 0xffa08a);
  return p.outline(0xfff6da).outline();
}

export function bang(): Px {
  const p = new Px(20, 30, 10, 27);
  p.poly([[-4, -24], [5, -24], [3, -8], [-2, -8]], 0xff3b3b);
  p.rect(-2, -6, 5, 4, 0xff3b3b);
  p.rect(-2, -22, 2, 9, 0xffa08a); p.set(-1, -5, 0xffa08a);
  return p.outline(0xffffff).outline(INK);
}

/** 怒りの湯気 */
export function steam(): Px {
  const p = new Px(16, 14, 8, 10);
  p.disc(-2, -3, 3, 2.6, 0xffffff); p.disc(2, -4, 3.4, 3, 0xffffff); p.disc(0, -2, 4, 2, 0xf1dfe6);
  return p.outline(0x8d6a7c);
}

export function vein(): Px {
  const p = new Px(13, 13, 6, 6);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as Vec[]) { p.rect(sx > 0 ? 1 : -4, sy > 0 ? 1 : -2, 4, 1, 0xff3b3b); p.rect(sx > 0 ? 1 : -2, sy > 0 ? 1 : -4, 1, 4, 0xff3b3b); }
  return p.outline(0x6a1420);
}

export function sweat(): Px {
  const p = new Px(8, 10, 4, 5);
  p.poly([[0, -4], [2.5, 1], [-2, 1]], 0x8fdcf5); p.disc(0.3, 1, 2.2, 1.9, 0x8fdcf5); p.set(-1, 0, 0xffffff);
  return p.outline(0x2f6f9a);
}

export function star(c = 0xffd83e): Px {
  const p = new Px(11, 11, 5, 5);
  p.rect(0, -4, 1, 9, c); p.rect(-4, 0, 9, 1, c); p.rect(-1, -2, 3, 5, c); p.rect(-2, -1, 5, 3, c); p.set(0, 0, light(c, 0.8));
  return p.outline();
}

export function glint(): Px {
  const p = new Px(15, 15, 7, 7);
  p.rect(0, -7, 1, 15, 0xffffff); p.rect(-7, 0, 15, 1, 0xffffff); p.rect(-1, -2, 3, 5, 0xffffff); p.rect(-2, -1, 5, 3, 0xffffff);
  return p;
}

/** 魂が抜けていく */
export function ghost(frame: number): Px {
  const p = new Px(28, 36, 14, 30);
  const c = 0xf2f6ff;
  p.disc(0, -16, 7, 7, c);
  p.rect(-7, -16, 14, 8, c);
  for (let y = -8; y < 0; y++) { const w = 6 + y * -0.0 - (y + 8) * 0.75; const s = Math.sin((y + frame * 3) * 0.7) * 1.5; for (let x = Math.round(-w + s); x < w + s; x++) p.set(x, y, c); }
  for (let y = -20; y < -6; y++) p.set(6, y, 0xcfd6f2);
  p.rect(-10, -14 + frame, 4, 3, c); p.rect(6, -15 - frame, 4, 3, c);
  p.rect(-4, -17, 2, 1, INK); p.rect(1, -17, 2, 1, INK); p.disc(0, -12.5, 1.8, 2, 0x7a5a78);
  p.outline(0x6f78a8);
  for (let x = -5; x < 5; x++) { p.set(x, x > -3 && x < 3 ? -28 : -27, 0xffe15a); p.set(x, x > -3 && x < 3 ? -25 : -26, 0xffc02e); }
  return p;
}
