/** 床、壁、ドア。部屋全体を STAGE の大きさの1枚として描く */
import { DOOR, iso, ORIGIN_X, ORIGIN_Y, ROOM, STAGE_HEIGHT, STAGE_WIDTH, WALL_HEIGHT } from './layout';
import { clamp01, dark, hash, INK, light, mix, Px } from './pixel';
import type { Vec } from './pixel';

export const D0 = DOOR.x0;
export const D1 = 9.625;
const FRAME = 0xfdf3df;
const WALL = 0xf0d8b0;
const WALL_L = 0xe3c598;

export const canvasPx = () => new Px(STAGE_WIDTH, STAGE_HEIGHT, ORIGIN_X, ORIGIN_Y);

/** 板張りの床と、部屋の縁。seam と joint は板の継ぎ目の色 */
export function boards(p: Px, base: number, darker: number, lighter: number, seam: number, joint: number): void {
  // 部屋の縁。ジオラマのような厚みを見せる
  p.faceY(ROOM, 0, ROOM, -7, 0, 0xa3663f);
  p.faceX(ROOM, 0, ROOM, -7, 0, 0x7d4836);
  p.faceY(ROOM, 0, ROOM, -7, -5, 0x7d4836);
  for (let y = 0; y < ROOM; y++) {
    for (let x = 0; x < ROOM; x++) {
      for (let k = 0; k < 2; k++) {
        const y0 = y + k / 2;
        const n = hash(x * 3.7 + y0 * 17.3);
        const c = mix(base, n < 0.5 ? darker : lighter, Math.abs(n - 0.5) * 1.1);
        p.top(0, x, y0, x + 1, y0 + 0.5, c);
        p.lineI([x, y0, 0], [x + 1, y0, 0], seam);
        const j = ((x + k + y) % 2) * 0.5;
        p.lineI([x + j, y0, 0], [x + j, y0 + 0.5, 0], joint);
        if (n > 0.6) { const [a, b] = p.at(x + 0.25, y0 + 0.25); p.line([a, b], [a + 6, b + 3], mix(c, joint, 0.4)); }
      }
    }
  }
}

/** 壁ぎわの影。敷物を描いたあとに重ねる */
export function wallShade(p: Px): void {
  for (let k = 0; k < 3; k++) {
    for (let x = 0; x < ROOM * 16; x++) if (k < 2 || x % 2) {
      for (const px of [x, -1 - x]) {
        const y = Math.floor(x / 2) + k;
        if (p.get(px, y) >= 0) p.set(px, y, dark(p.get(px, y), 0.16));
      }
    }
  }
}

export function floor(): Px {
  const p = canvasPx();
  boards(p, 0xeccb95, 0xe0b67c, 0xf6dfb4, 0xd8ad75, 0xd0a26b);
  const rug = (x0: number, y0: number, x1: number, y1: number, c: number, trim: number, dots: number) => {
    p.top(0, x0, y0, x1, y1, dark(c, 0.35));
    p.top(0, x0 + 0.125, y0 + 0.125, x1 - 0.125, y1 - 0.125, c);
    p.top(0, x0 + 0.25, y0 + 0.25, x1 - 0.25, y1 - 0.25, trim);
    p.top(0, x0 + 0.375, y0 + 0.375, x1 - 0.375, y1 - 0.375, c);
    for (let y = y0 + 0.75; y < y1 - 0.5; y += 0.5) for (let x = x0 + 0.75; x < x1 - 0.5; x += 0.5) { const [a, b] = p.at(x, y); p.rect(a - 1, b, 2, 1, dots); }
  };
  rug(0.75, 0.25, 4.5, 2.75, 0xa8404a, 0xf2c14e, 0xc05a5c);
  rug(8.625, 5.625, 11.75, 9.25, 0x3f9488, 0xf6e3b8, 0x5fb0a0);
  // ドアマット
  p.top(0, D0 + 0.125, 0.25, D1 - 0.125, 1, 0x6f7f4a);
  p.top(0, D0 + 0.25, 0.375, D1 - 0.25, 0.875, 0x8fa05e);
  wallShade(p);
  p.lineI([0, ROOM, 0], [ROOM, ROOM, 0], 0xffeecb);
  p.lineI([ROOM, ROOM, 0], [ROOM, 0, 0], 0xf4d8a6);
  return p.outline();
}

type Face = (a0: number, a1: number, z0: number, z1: number, c: number) => void;

/** 両側の壁。low は腰壁の色 */
export function shell(p: Px, wallR: number, wallL: number, low = 0xd9955a): void {
  const H = WALL_HEIGHT;
  const right: Face = (a, b, z0, z1, c) => p.faceY(0, a, b, z0, z1, c);
  const left: Face = (a, b, z0, z1, c) => p.faceX(0, a, b, z0, z1, c);
  for (const [f, c] of [[right, wallR], [left, wallL]] as [Face, number][]) {
    f(0, ROOM, 0, H, c);
    for (let i = 0; i < ROOM; i++) f(i, i + 0.125, 22, H, mix(c, 0xfff4d8, 0.35));
    // 腰壁
    f(0, ROOM, 0, 20, dark(mix(c, low, 0.55), f === left ? 0.08 : 0));
    for (let i = 0; i < ROOM; i += 1) { f(i + 0.125, i + 0.875, 5, 17, dark(mix(c, low, 0.55), 0.14)); f(i + 0.25, i + 0.875, 5, 16, mix(c, low, 0.42)); }
    f(0, ROOM, 20, 22, light(c, 0.6));
    f(0, ROOM, 19, 20, dark(c, 0.3));
    f(0, ROOM, 0, 3, 0x9a5f40);
    f(0, ROOM, H - 4, H, light(c, 0.55));
    f(0, ROOM, H - 5, H - 4, dark(c, 0.18));
  }
  // 壁の厚み
  p.poly([p.at(0, 0, H), p.at(ROOM, 0, H), p.at(ROOM, -0.375, H), p.at(-0.375, -0.375, H)], 0xfff3d9);
  p.poly([p.at(0, 0, H), p.at(-0.375, -0.375, H), p.at(-0.375, ROOM, H), p.at(0, ROOM, H)], 0xf7e3bf);
  p.faceX(ROOM, -0.375, 0, 0, H, 0xc79a6c);
  p.faceY(ROOM, -0.375, 0, 0, H, 0xd9b283);
  p.lineI([0, 0, 0], [0, 0, H - 1], dark(wallL, 0.3));
}

/** 左の壁の窓。青空と街並み */
export function windowL(p: Px, y0: number, y1: number): void {
  const left: Face = (a, b, z0, z1, c) => p.faceX(0, a, b, z0, z1, c);
  left(y0 - 0.125, y1 + 0.125, 25, 57, dark(WALL_L, 0.35));
  left(y0 - 0.125, y1 + 0.125, 26, 57, FRAME);
  left(y0, y1, 28, 55, 0x8fd3ee);
  left(y0, y1, 28, 42, 0xb9e6f2);
  left(y0, y1, 28, 34, 0xf6ead0);
  for (let i = 0; i < (y1 - y0) * 4 - 0.5; i++) { const a = y0 + i / 4; const h = 32 + Math.floor(hash(a * 9) * 12); left(a, a + 0.25, 28, h, i % 2 ? 0x8aa8c8 : 0x9cbad4); const [x, y] = p.at(0, a + 0.125, h - 3); p.set(x, y, 0xfff2a8); p.set(x, y + 3, 0xfff2a8); }
  const [cx, cy] = p.at(0, y0 + 0.5, 50);
  p.rect(cx - 4, cy + 1, 6, 1, 0xffffff); p.rect(cx - 3, cy, 3, 1, 0xffffff);
  const m = Math.round(((y0 + y1) / 2) * 8) / 8;
  left(m - 0.0625, m + 0.0625, 28, 55, FRAME);
  left(y0, y1, 41, 42, FRAME);
  p.lineI([0, y1 - 0.25, 31], [0, y1 - 0.625, 40], 0xe8fafc);
  p.poly([p.at(0, y0 - 0.25, 26), p.at(0, y1 + 0.25, 26), p.at(0.125, y1 + 0.25, 25), p.at(0.125, y0 - 0.25, 25)], 0xffffff);
}

export function walls(): Px {
  const p = canvasPx();
  const right: Face = (a, b, z0, z1, c) => p.faceY(0, a, b, z0, z1, c);
  const left: Face = (a, b, z0, z1, c) => p.faceX(0, a, b, z0, z1, c);
  shell(p, WALL, WALL_L);
  windowL(p, 4.75, 6.5);
  windowL(p, 7.25, 9);
  windowL(p, 9.75, 11.5);
  // 左の壁: ホワイトボード
  left(0.875, 2.375, 27, 53, dark(WALL_L, 0.4)); left(0.875, 2.375, 28, 53, 0xb9b2b8); left(1, 2.25, 30, 51, 0xfffdf8);
  p.lineI([0, 2.125, 34], [0, 1.75, 42], 0xd9483b); p.lineI([0, 1.75, 42], [0, 1.5, 38], 0xd9483b); p.lineI([0, 1.5, 38], [0, 1.125, 48], 0xd9483b);
  p.lineI([0, 2.125, 32], [0, 1.125, 32], 0x4c78b8); p.lineI([0, 2.125, 32], [0, 2.125, 47], 0x4c78b8);

  // 右の壁: 額縁の山（上司の後ろ）
  right(1.5, 3.625, 31, 58, 0x8a4f2e); right(1.625, 3.5, 33, 56, 0xf2c14e); right(1.75, 3.375, 34, 55, 0xffd9a0);
  const [mx, my] = p.at(1.75, 0, 34);
  for (let i = 0; i < 26; i++) { const h = Math.max(3, 17 - Math.abs(i - 13) * 1.3); const y = my + Math.floor(i / 2); for (let k = 0; k < h; k++) p.set(mx + i, y - k - 1, k > h - 5 && h > 10 ? 0xffffff : i > 13 ? 0x3f5f92 : 0x5b7fb4); }
  p.disc(mx + 21, my - 6, 2.5, 2.5, 0xf0604a);
  // 達成グラフと貼り紙
  right(4.25, 5.625, 30, 52, dark(WALL, 0.35)); right(4.25, 5.625, 31, 53, 0xfffdf8);
  [6, 9, 8, 13, 16].forEach((h, i) => right(4.375 + i * 0.25, 4.5 + i * 0.25, 33, 33 + h, [0xf2b52f, 0xe8743b, 0xf2b52f, 0xe8743b, 0xd9483b][i]!));
  for (const [x, z, c] of [[6.125, 48, 0xffe15a], [6.5, 44, 0xff9db0], [6.125, 38, 0x9be3c4], [6.5, 34, 0xffe15a]] as [number, number, number][]) { right(x, x + 0.25, z, z + 5, c); right(x, x + 0.25, z, z + 1, dark(c, 0.2)); }
  clock(p, 0xe0483f);
  doorway(p);
  return p;
}

/** 掛け時計 */
export function clock(p: Px, rim: number): void {
  const [tx, ty] = p.at(7.25, 0, 51);
  p.disc(tx + 0.5, ty + 1, 6, 7, INK); p.disc(tx + 0.5, ty + 0.5, 5, 6, rim); p.disc(tx + 0.5, ty + 0.5, 3.6, 4.6, 0xfffdf8);
  p.rect(tx, ty - 3, 1, 4, INK); p.rect(tx, ty, 3, 1, INK);
}

function exitSign(p: Px, ex: number, ey: number): void {
  p.poly([[ex - 8, ey - 7], [ex + 8, ey + 1], [ex + 8, ey + 9], [ex - 8, ey + 1]], INK);
  p.poly([[ex - 7, ey - 5], [ex + 7, ey + 2], [ex + 7, ey + 7], [ex - 7, ey]], 0x2fb56a);
  p.rect(ex - 1, ey - 2, 2, 2, 0xffffff); p.line([ex - 3, ey + 1], [ex + 3, ey + 2], 0xffffff); p.line([ex - 1, ey + 2], [ex - 4, ey + 3], 0xffffff); p.line([ex + 1, ey + 2], [ex + 3, ey + 5], 0xffffff);
}

/** 出入口。枠と非常口の灯り。最後に描いて、全体の輪郭とドアの穴も仕上げる */
export function doorway(p: Px, sign: (p: Px, x: number, y: number) => void = exitSign): void {
  const right: Face = (a, b, z0, z1, c) => p.faceY(0, a, b, z0, z1, c);
  right(D0 - 0.25, D1 + 0.25, 0, DOOR.height + 4, dark(FRAME, 0.35));
  right(D0 - 0.25, D1 + 0.125, 0, DOOR.height + 4, FRAME);
  const [ex, ey] = p.at((D0 + D1) / 2, 0, DOOR.height + 11);
  sign(p, ex, ey);
  p.outline();
  // ドアの穴。奥の廊下と、廊下に立つ上司が透けて見える
  p.poly([p.at(D0, 0, DOOR.height), p.at(D1, 0, DOOR.height), p.at(D1, 0, 0), p.at(D0, 0, 0)], -1);
}

/** ドアの向こうの廊下。lit で灯りがつく */
export function corridor(lit: boolean): Px {
  const p = canvasPx();
  const wall = lit ? 0xffcf6b : 0x5a5476;
  p.poly([p.at(D0 - 1, -2, 70), p.at(D1 + 1, -2, 70), p.at(D1 + 1, -2, 0), p.at(D0 - 1, -2, 0)], wall);
  p.poly([p.at(D0 - 1, -2, 14), p.at(D1 + 1, -2, 14), p.at(D1 + 1, -2, 0), p.at(D0 - 1, -2, 0)], dark(wall, 0.2));
  if (lit) p.faceY(-2, D0 - 1, D1 + 1, 22, 60, 0xffe9a6);
  p.top(0, D0 - 1, -2, D1 + 1, 0.25, lit ? 0xd98a4a : 0x453f60);
  p.faceX(D0, -2, 0, 0, 60, dark(wall, 0.12));
  // ドアの穴の外は壁より上にはみ出すため、切り落とす
  const hole = canvasPx();
  hole.poly([p.at(D0, 0, DOOR.height), p.at(D1, 0, DOOR.height), p.at(D1, 0, 0), p.at(D0, 0, 0)], 1);
  const { d, w } = hole;
  d.forEach((c, i) => {
    if (c < 0) p.d[i] = -1;
    else if (d[i - 1]! < 0 || d[i + 1]! < 0 || d[i - w]! < 0) p.d[i] = INK;
  });
  return p;
}

export const DOOR_FRAMES = 6;
const LEAF: readonly Vec[] = [[D1, 0], [9.375, 0.75], [8.75, 1.375], [7.75, 1.25], [7, 0.875], [6.5, 0.375]];
export const GLASS = { u0: 0.2, u1: 0.8, z0: 19, z1: 39 };

/** ドア板。frame 0 で閉、最後で壁ぎわまで全開 */
export function doorLeaf(frame: number): Px {
  const p = canvasPx();
  const [ex, ey] = LEAF[frame]!;
  const a = p.at(D0, 0);
  const b = p.at(ex, ey);
  const at = (u: number, z: number): Vec => [a[0] + (b[0] - a[0]) * u, a[1] + Math.round((b[1] - a[1]) * u * 2) / 2 - z];
  const quad = (u0: number, u1: number, z0: number, z1: number, c: number) => p.poly([at(u0, z1), at(u1, z1), at(u1, z0), at(u0, z0)], c);
  const c = frame === 0 ? 0xb4552f : frame < 3 ? 0x9a4529 : 0xa84e2c;
  quad(0, 1, 1, DOOR.height, c);
  quad(0, 0.07, 1, DOOR.height, light(c, 0.25));
  quad(0.15, 0.85, 4, 15, dark(c, 0.28));
  quad(0.2, 0.85, 4, 14, light(c, 0.12));
  quad(GLASS.u0 - 0.06, GLASS.u1 + 0.06, GLASS.z0 - 2, GLASS.z1 + 2, 0xf6d48c);
  quad(GLASS.u0, GLASS.u1, GLASS.z0, GLASS.z1, frame === 0 ? 0x6d7ea8 : 0xcfe6ea);
  if (frame > 0) quad(0.3, 0.45, GLASS.z0 + 3, GLASS.z1 - 2, 0xf2fcfc);
  return p.outline();
}

/** ノブだけは別に描き、ガチャガチャ動かせるようにする */
export function knob(turned: boolean): Px {
  const p = new Px(12, 10, 6, 5);
  p.disc(0.5, 0.5, 2, 2.4, 0xffd34e);
  if (turned) p.line([0, 0], [-4, 2], 0xffe9a0);
  else p.line([0, 0], [-4, -2], 0xffe9a0);
  p.set(0, -1, 0xffffff);
  return p.outline();
}
export const KNOB_AT = (() => { const p = iso(9.375, 0, 17); return { x: p.x, y: p.y }; })();

export const GLASS_FRAMES = 10;
/** すりガラス。0 は無人の暗い廊下、数字が増えるほど灯りと人影が近づく */
export function glass(frame: number): Px {
  const p = canvasPx();
  if (frame === 0) return p;
  const k = frame / (GLASS_FRAMES - 1);
  const w = (D1 - D0) * 16;
  const [ax, ay] = p.at(D0, 0);
  const x0 = Math.round(w * GLASS.u0);
  const x1 = Math.round(w * GLASS.u1);
  const lit = mix(0x8d8296, 0xffe08a, clamp01(0.35 + k * 0.9));
  const cx = (x0 + x1) / 2 + (1 - k) * 3;
  const r = 1.2 + k * k * 4;
  const headZ = GLASS.z0 + 6 + k * 6.5;
  for (let i = x0; i < x1; i++) {
    for (let z = GLASS.z0; z <= GLASS.z1; z++) {
      const x = i + 0.5 - cx;
      const y = z + 0.5 - headZ;
      // 丸い頭と、なで肩の胴
      const below = headZ - r * 0.75 - z;
      const d = Math.min(Math.hypot(x / r, y / (r * 1.15)), below > 0 ? Math.abs(x) / Math.min(r * 1.6, r * 0.7 + below * 1.3) : 9);
      const shade = d < 0.85 ? 1 : d < 1.12 ? ((i + z) % 2 ? 1 : 0.4) : 0;
      let c = mix(lit, 0x3a2140, shade * (0.45 + k * 0.45));
      if ((i * 3 + z * 5) % 11 === 0) c = light(c, 0.14);
      p.set(ax + i, ay + Math.floor(i / 2) - z, c);
    }
  }
  return p;
}

/** ドアの下から漏れる灯り。白で描き、色と濃さは実行時に決める */
export function doorSpill(open: boolean): Px {
  const p = canvasPx();
  if (open) p.poly([p.at(D0, 0), p.at(D1, 0), p.at(D1 + 0.75, 5), p.at(D0 - 1.75, 5)], 0xffffff);
  else {
    p.poly([p.at(D0, 0), p.at(D1, 0), p.at(D1, 0.875), p.at(D0 - 0.25, 0.875)], 0xffffff);
    p.poly([p.at(D0, 0, 1), p.at(D1, 0, 1), p.at(D1, 0), p.at(D0, 0)], 0xffffff);
  }
  return p;
}

/** 床に伸びる上司の影 */
export function bossShadow(long: boolean): Px {
  const p = canvasPx();
  if (long) {
    p.poly([p.at(8.5, 0.375), p.at(9.125, 0.375), p.at(8.875, 3), p.at(7.875, 3)], 0x3a1838);
    p.poly([p.at(7.875, 2.75), p.at(8.875, 2.75), p.at(8.75, 4), p.at(7.5, 4)], 0x3a1838);
    const [x, y] = p.at(7.9, 4.5);
    p.disc(x, y, 12, 8, 0x3a1838);
  } else {
    p.poly([p.at(8.375, 0), p.at(8.625, 0), p.at(8.5, 0.875), p.at(8.25, 0.875)], 0x3a1838);
    p.poly([p.at(8.875, 0), p.at(9.125, 0), p.at(9, 0.875), p.at(8.75, 0.875)], 0x3a1838);
  }
  return p;
}
