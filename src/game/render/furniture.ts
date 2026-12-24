/** 家具と小物。原点は占有する四角の奥の角の床 */
import { dark, INK, isoObj, light, mix, Px } from './pixel';
import type { Vec } from './pixel';

const WOOD = 0xd9a05f;
const WOOD_D = 0xa96a3c;
const WHITE = 0xf7efe0;
const PLASTIC = 0xe9dcc8;
const METAL = 0xb9b2b8;
const LEAF = 0x58a34b;
const TERRA = 0xd2703f;
const PAPER = 0xfffdf5;
const TEAL = 0x2f8f8b;

type Prop = 'mug' | 'plant' | 'books' | 'papers' | 'duck' | 'photo' | 'notes' | 'drink' | 'tray' | 'figure';

function prop(p: Px, kind: Prop, x: number, y: number, z: number, tone: number): void {
  const [a, b] = p.at(x, y, z);
  const q = new Px(24, 28, 12, 22);
  switch (kind) {
    case 'mug': q.rect(-2, -5, 4, 5, tone); q.rect(1, -5, 1, 5, dark(tone)); q.set(2, -3, tone); q.set(3, -3, tone); q.set(2, -1, tone); q.rect(-2, -5, 4, 1, 0x5b3324); break;
    case 'drink': q.rect(-2, -7, 4, 7, tone); q.rect(1, -7, 1, 7, dark(tone)); q.rect(-2, -7, 4, 1, 0xffffff); q.set(1, -9, 0xf2545b); q.set(0, -8, 0xf2545b); break;
    case 'plant': q.rect(-2, -4, 5, 4, TERRA); q.rect(2, -4, 1, 4, dark(TERRA)); q.disc(0.5, -7, 4, 3.6, LEAF); q.set(-1, -9, light(LEAF)); q.set(-2, -8, light(LEAF)); q.set(1, -7, dark(LEAF, 0.4)); q.set(3, -6, dark(LEAF, 0.4)); break;
    case 'books': q.box(-0.25, -0.125, 0, 0.25, 0.25, 3, tone); q.box(-0.125, -0.125, 3, 0.25, 0.25, 6, 0xf2c14e); q.box(-0.25, -0.125, 6, 0.125, 0.25, 8, 0xd2525a); break;
    case 'papers': q.box(-0.25, -0.25, 0, 0.25, 0.25, 2, 0xe8dcc8, PAPER); q.line([-3, -2], [2, 1], 0xb9adb4); q.line([-1, -3], [4, 0], 0xb9adb4); break;
    case 'duck': q.disc(0, -2, 3.4, 2.4, 0xffd23e); q.disc(-1.5, -5, 2.2, 2.2, 0xffd23e); q.rect(-5, -5, 2, 1, 0xf07a28); q.set(-2, -6, INK); q.set(2, -2, 0xe0a01e); break;
    case 'photo': q.poly([[-3, -7], [3, -4], [3, 2], [-3, -1]], tone); q.poly([[-2, -5], [2, -3], [2, 0], [-2, -2]], 0xbfe3ee); q.set(0, -2, 0xf6b08a); break;
    case 'notes': q.poly([[-3, -1], [0, -3], [3, -1], [0, 1]], 0xffe15a); q.poly([[1, 1], [4, -1], [7, 1], [4, 3]], 0xff9db0); break;
    case 'tray': q.box(-0.25, -0.25, 0, 0.375, 0.25, 2, 0x6f6a80); q.box(-0.25, -0.25, 4, 0.375, 0.25, 6, 0x6f6a80); q.top(7, -0.125, -0.125, 0.25, 0.125, PAPER); break;
    case 'figure': q.rect(-1, -4, 3, 4, tone); q.rect(-1, -7, 3, 3, 0xffd9b5); q.rect(-1, -8, 3, 1, 0x33202c); q.set(-2, -5, tone); q.set(2, -6, tone); break;
  }
  p.stamp(q.outline(dark(INK, 0)), a, b);
}

export interface DeskStyle {
  /** 社員が奥側に座る机か */
  rear: boolean;
  props: readonly (readonly [Prop, number, number, number])[];
}

/** 社員の机 2x1。高さ12 */
export function desk(style: DeskStyle): Px {
  return isoObj(2, 1, 26, (p) => {
    p.faceY(0.5, 0, 2, 0, 10, dark(WOOD_D, 0.5));
    // 引き出しと脚
    p.box(1.375, 0.125, 0, 1.875, 0.875, 10, PLASTIC);
    for (const z of [1, 4, 7]) { p.faceY(0.875, 1.5, 1.75, z, z + 2, light(PLASTIC, 0.5)); p.faceY(0.875, 1.5, 1.75, z, z + 1, dark(PLASTIC, 0.3)); }
    p.box(0.125, 0.125, 0, 0.25, 0.875, 10, PLASTIC);
    p.box(0, 0, 9, 2, 1, 12, WOOD, 0xf0c684);
    for (const y of [0.25, 0.625]) p.lineI([0.125, y, 12], [1.875, y, 12], 0xe6b873);
    // キーボードとマウス
    const ky = style.rear ? 0.125 : 0.625;
    p.top(12, 0.625, ky, 1.25, ky + 0.25, 0xfffaf0);
    p.lineI([0.625, ky + 0.25, 12], [1.25, ky + 0.25, 12], 0xb8a99b);
    p.lineI([0.75, ky + 0.125, 12], [1.25, ky + 0.125, 12], 0xcabfb4);
    const [mx, my] = p.at(style.rear ? 0.5 : 1.5, ky + 0.125, 12);
    p.rect(mx - 1, my - 1, 3, 2, 0xfffaf0);
    p.rect(mx - 1, my + 1, 3, 1, 0xa3958c);
    for (const [k, x, y, tone] of style.props) prop(p, k, x, y, 12, tone);
  });
}

/** 上司の机 2x1。重厚な木 */
export function bossDesk(): Px {
  const c = 0x9a4f35;
  return isoObj(2, 1, 26, (p) => {
    p.box(0.125, 0.125, 0, 1.875, 0.875, 12, c);
    p.faceY(0.875, 0.25, 0.75, 2, 10, dark(c, 0.3)); p.faceY(0.875, 0.375, 0.75, 3, 10, light(c, 0.12));
    p.faceY(0.875, 1.25, 1.75, 2, 10, dark(c, 0.3)); p.faceY(0.875, 1.375, 1.75, 3, 10, light(c, 0.12));
    p.faceY(0.875, 0.875, 1.125, 2, 10, 0xf2c14e); p.faceY(0.875, 0.875, 1.125, 4, 8, 0xd9483b);
    p.faceX(1.875, 0.25, 0.75, 2, 10, dark(c, 0.45));
    p.box(0, 0, 12, 2, 1, 15, c, 0xc9774c);
    p.top(15, 0.125, 0.125, 1.875, 0.875, 0xb9653f);
    p.top(15, 0.625, 0.125, 1.375, 0.75, 0x3f7a5b);
    p.top(15, 0.75, 0.25, 1.125, 0.625, PAPER);
    // 金の名札
    p.box(0.75, 0.75, 15, 1.375, 0.875, 18, 0xf0b93a);
    p.lineI([0.875, 0.875, 16], [1.25, 0.875, 16], 0x8a5a1c);
    // 赤い電話
    const [x, y] = p.at(1.625, 0.375, 15);
    const q = new Px(20, 20, 10, 14);
    q.poly([[-4, 0], [0, -2], [4, 0], [4, 2], [0, 4], [-4, 2]], 0xd9363e);
    q.rect(-5, -5, 3, 2, 0xf0545a); q.rect(-3, -4, 6, 2, 0xf0545a); q.rect(2, -3, 3, 2, 0xd9363e); q.rect(-1, 0, 2, 2, 0xfff2df);
    p.stamp(q.outline(), x, y);
    prop(p, 'tray', 0.25, 0.375, 15, 0);
  });
}

/** レベル6で上司の机がDJブースになる */
export function djDeck(phase: number): Px {
  return isoObj(2, 1, 30, (p) => {
    p.box(0.125, 0.125, 15, 1.875, 0.875, 19, 0x3a3350, 0x54496f);
    [0.5, 1.5].forEach((x, i) => {
      const [a, b] = p.at(x, 0.5, 19);
      p.disc(a, b, 9, 4.6, 0x1f1a2b);
      p.disc(a, b, 5.5, 2.8, 0x3b3350);
      p.disc(a, b, 3, 1.6, i ? 0xff5f8f : 0x46e0d0);
      const t = (phase / 4) * Math.PI * 2;
      p.set(a + Math.cos(t) * 6.5, b + Math.sin(t) * 3, 0xffffff);
      p.set(a - Math.cos(t) * 6.5, b - Math.sin(t) * 3, 0x8d82b0);
    });
    p.lineI([1, 0.25, 19], [1, 0.75, 19], 0xffe15a);
    for (let i = 0; i < 6; i++) p.faceY(0.875, 0.25 + i * 0.25, 0.375 + i * 0.25, 16, 18, [0xff5f8f, 0xffe15a, 0x46e0d0, 0x8a7bff][(i + phase) % 4]!);
  });
}

export const SCREEN_WORK = 3;
export const SCREEN_PARTY = 4;

/** 正面に画面が見えるモニター。0..2 は仕事、3..6 はパーティー */
export function monitorFront(frame: number, kind: number): Px {
  return isoObj(1, 0.5, 20, (p) => {
    p.top(0, 0.25, 0.125, 0.75, 0.375, METAL);
    p.faceY(0.25, 0.375, 0.625, 0, 4, dark(METAL, 0.3));
    p.box(0, 0.125, 3, 1, 0.25, 17, WHITE, light(WHITE, 0.6));
    const work = frame < SCREEN_WORK;
    const f = frame - SCREEN_WORK;
    const bg = work ? [0x24506e, 0xfdf9ee, 0x2d6b5e][kind % 3]! : [0xff4f8b, 0xffc02e, 0x35d0c0, 0x7a5cff][f]!;
    p.faceY(0.25, 0.125, 0.875, 5, 15, bg);
    const [x, y] = p.at(0.125, 0.25, 15);
    const row = (i: number, r: number, n: number, c: number) => { for (let k = 0; k < n && i + k < 11; k++) p.set(x + i + k, y + r + Math.floor((i + k) / 2) + 1, c); };
    if (!work) {
      [3, 6, 4, 7, 5, 3].forEach((h, i) => { const n = ((h + f * 3 + i * 2) % 7) + 2; for (let r = 0; r < n; r++) row(1 + i * 2, 8 - r, 1, 0xffffff); });
    } else if (kind % 3 === 0) {
      [[1, 5, 0x9ee7ff], [3, 6, 0xffd66b], [3, 4, 0x9ee7ff], [1, 7, 0xff9db0]].forEach(([i, n, c], r) => row(i!, r * 2 + 1, r === 3 ? [3, 5, 7][frame]! : n!, c!));
    } else if (kind % 3 === 1) {
      row(0, 0, 11, 0x4f8f5b);
      [3, 5, 7, 6].forEach((h, i) => { for (let r = 0; r < h; r++) row(1 + i * 3 - (i > 2 ? 1 : 0), 8 - r, 2, [0xe0564f, 0xf2a93b, 0x4c9ed9, 0x69b356][i]!); });
    } else {
      [6, 8, 5, 8].forEach((n, r) => row(1, r * 2 + 1, r === frame ? n + 1 : n, r === 0 ? 0xffffff : 0x9be3c4));
    }
  });
}

/** 背面が見えるモニター */
export function monitorBack(sticker: number): Px {
  return isoObj(1, 0.5, 20, (p) => {
    p.top(0, 0.25, 0.125, 0.75, 0.375, METAL);
    p.faceY(0.25, 0.375, 0.625, 0, 4, dark(METAL, 0.3));
    p.box(0, 0.125, 3, 1, 0.25, 15, PLASTIC, light(PLASTIC, 0.6));
    p.faceY(0.25, 0.25, 0.75, 6, 12, dark(PLASTIC, 0.14));
    const [x, y] = p.at(0.5, 0.25, 9);
    p.rect(x - 1, y - 1, 3, 3, sticker);
  });
}

/** 事務椅子。dir: 背もたれの側 0=奥(-y) 1=右(+x) 2=手前(+y) 3=左(-x) */
export function chair(dir: number, c = TEAL): Px {
  return isoObj(1, 1, 26, (p) => {
    const [cx, cy] = p.at(0.5, 0.5);
    for (const [a, b] of [[-7, 0], [7, 0], [-4, 3], [5, 3], [0, -3]] as Vec[]) { p.line([cx, cy - 1], [cx + a, cy + b], 0x5a4a58); p.rect(cx + a - 1, cy + b, 2, 2, 0x2e2230); }
    p.rect(cx - 1, cy - 7, 3, 7, 0x6d5c6c);
    const back = () => {
      if (dir === 0) { p.box(0.125, 0.125, 9, 0.875, 0.25, 23, c); p.faceY(0.25, 0.25, 0.75, 12, 21, light(c, 0.2)); }
      if (dir === 3) { p.box(0.125, 0.125, 9, 0.25, 0.875, 23, c); p.faceX(0.25, 0.25, 0.75, 12, 21, dark(c, 0.05)); }
      if (dir === 2) { p.box(0.125, 0.75, 9, 0.875, 0.875, 18, c); p.lineI([0.25, 0.875, 12], [0.75, 0.875, 12], dark(c, 0.3)); }
      if (dir === 1) { p.box(0.75, 0.125, 9, 0.875, 0.875, 18, c); p.lineI([0.875, 0.25, 12], [0.875, 0.75, 12], dark(c, 0.45)); }
    };
    if (dir === 0 || dir === 3) back();
    p.box(0.125, 0.125, 6, 0.875, 0.875, 9, c);
    if (dir === 1 || dir === 2) back();
  });
}

export function bossChair(): Px {
  return isoObj(1.25, 1, 40, (p) => {
    const c = 0x5b2b36;
    p.box(0.125, 0.125, 4, 1.125, 0.875, 10, c);
    p.box(0.125, 0, 8, 1.125, 0.25, 36, c);
    p.faceY(0.25, 0.25, 1, 11, 33, light(c, 0.14));
    for (const z of [17, 24]) p.lineI([0.25, 0.25, z], [1, 0.25, z], dark(c, 0.35));
    for (const x of [0.5, 0.75]) for (const z of [20, 27]) { const [a, b] = p.at(x, 0.25, z); p.set(a, b, 0xf2c14e); }
  });
}

export function copier(open = false): Px {
  return isoObj(1, 1.25, 34, (p) => {
    p.box(0.125, 0.125, 0, 0.875, 1.125, 20, PLASTIC);
    for (const z of [3, 9]) { p.faceX(0.875, 0.25, 1, z, z + 4, dark(PLASTIC, 0.12)); p.faceX(0.875, 0.5, 0.75, z + 2, z + 3, 0x6d5c6c); }
    p.box(0.875, 0.375, 14, 1, 0.875, 16, 0x8d8290);
    p.box(0, 0, 20, 1, 1.25, 25, WHITE, 0xf4e9d6);
    p.faceX(1, 0.125, 0.5, 21, 24, 0x3d3548);
    const [x, y] = p.at(1, 0.375, 23);
    p.set(x, y, 0x5fe08a); p.set(x + 2, y - 1, 0xff6a5a);
    if (open) {
      p.top(25, 0.125, 0.125, 0.875, 1.125, 0xc9fff2);
      p.poly([p.at(0, 0, 25), p.at(0, 1.25, 25), p.at(-0.25, 1.25, 34), p.at(-0.25, 0, 34)], WHITE);
    } else p.box(0.125, 0.125, 25, 0.875, 1.125, 28, 0x7f7488, 0x9d92a4);
  });
}

export function vending(party = 0): Px {
  const c = 0xe0483f;
  return isoObj(1.25, 0.875, 50, (p) => {
    p.box(0, 0, 1, 1.25, 0.875, 46, c);
    p.faceY(0.875, 0.125, 0.875, 16, 42, party ? 0xfff6b0 : 0xeafaf4);
    const cans = [0xe0483f, 0x3f8fd6, 0xf2b52f, 0x58a34b, 0x9a5fd0, 0xf07a28];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) {
      const [x, y] = p.at(0.125, 0.875, 39 - r * 9);
      const k = cans[(r * 2 + i + party) % 6]!;
      const a = x + 1 + i * 4;
      const b = y + Math.floor((1 + i * 4) / 2);
      p.rect(a, b, 2, 5, k); p.set(a, b, light(k, 0.6)); p.rect(a, b + 5, 2, 1, 0xa9b8b4);
    }
    p.faceY(0.875, 0.25, 0.875, 4, 10, 0x4a2430);
    p.faceY(0.875, 1, 1.125, 22, 34, 0xfbe9c8);
    p.faceY(0.875, 1, 1.125, 28, 31, 0x3a3548);
    p.lineI([0.125, 0.875, 44], [1.125, 0.875, 44], 0xffe9b0);
    p.faceX(1.25, 0.125, 0.75, 6, 42, dark(c, 0.36));
  });
}

export function bookshelf(): Px {
  return isoObj(0.625, 1.75, 54, (p) => {
    p.box(0, 0, 0, 0.5, 1.75, 48, WOOD_D, 0xc98a53);
    const tones = [0xd9483b, 0xf2b52f, 0x3f8f8b, 0x4c78b8, 0xf0e2c4, 0x8f5bb0, 0x69b356, 0xf07a28];
    for (let r = 0; r < 4; r++) {
      const z = 3 + r * 11;
      p.faceX(0.5, 0.125, 1.625, z, z + 9, 0x5c3227);
      for (let i = 0; i < 12; i++) {
        const y = 0.125 + i * 0.125;
        if ((r * 5 + i * 3) % 11 === 0) continue;
        const k = tones[(r * 3 + i * 5 + (i >> 1)) % 8]!;
        const h = 6 + ((r + i * 7) % 3);
        p.faceX(0.5, y, y + 0.125, z, z + h, k);
        const [x, yy] = p.at(0.5, y + 0.125, z + h);
        p.rect(x, yy, 1, h - 1, light(k, 0.25));
      }
    }
    prop(p, 'plant', 0.25, 0.375, 48, 0);
    prop(p, 'papers', 0.25, 1.25, 48, 0);
  });
}

export function cooler(bubble: number): Px {
  return isoObj(0.625, 0.625, 42, (p) => {
    p.box(0.0, 0.0, 0, 0.625, 0.625, 22, WHITE);
    p.faceX(0.625, 0.125, 0.5, 10, 18, 0x8d8290);
    const [x, y] = p.at(0.625, 0.375, 17);
    p.rect(x, y, 1, 2, 0x4c9ed9); p.rect(x + 3, y - 1, 1, 2, 0xe0483f);
    const [cx, cy] = p.at(0.3125, 0.3125, 22);
    p.rect(cx - 5, cy - 13, 11, 12, 0x9fdcf0);
    p.disc(cx + 0.5, cy - 1, 5.5, 2.6, 0x7cc3e4);
    p.disc(cx + 0.5, cy - 13, 5.5, 2.6, 0xd9f5fb);
    p.rect(cx - 4, cy - 11, 2, 9, 0xe2f8fc); p.rect(cx + 4, cy - 12, 2, 11, 0x6db3d8);
    if (bubble > 0) { p.rect(cx + 1, cy - 2 - bubble * 3, 2, 2, 0xffffff); p.set(cx - 1, cy - 1 - bubble * 2, 0xffffff); }
  });
}

/** 植物。kind 0:丸い木 1:モンステラ風 2:細い葉 */
export function plant(kind: number): Px {
  const p = new Px(52, 66, 26, 58);
  const pot = [TERRA, 0xf4ead6, 0x3f8f8b][kind]!;
  p.poly([[-7, -10], [8, -10], [6, 0], [-5, 0]], pot);
  p.poly([[3, -10], [8, -10], [6, 0], [3, 0]], dark(pot, 0.28));
  p.disc(0.5, -10, 8, 3.4, light(pot, 0.25));
  p.disc(0.5, -10, 6, 2.2, 0x5b3a2e);
  p.disc(0.5, 0, 5.5, 1.8, dark(pot, 0.2));
  if (kind === 0) {
    p.rect(-1, -22, 3, 12, 0x8a5636);
    p.disc(0.5, -30, 12, 12, LEAF);
    p.disc(3, -27, 9, 9, dark(LEAF, 0.22));
    p.disc(-0.5, -32, 9.5, 9, LEAF);
    p.disc(-3, -35, 5, 4, light(LEAF, 0.3));
    for (let i = 0; i < 40; i++) { const a = i * 2.4; const r = Math.sqrt(i) * 1.7; const x = Math.cos(a) * r; const y = -30 + Math.sin(a) * r; p.set(x, y, i % 3 ? dark(LEAF, 0.32) : light(LEAF, 0.45)); }
    for (const [x, y] of [[-7, -27], [6, -34], [2, -23]] as Vec[]) p.rect(x, y, 2, 2, 0xff8a4a);
  } else {
    const n = kind === 1 ? 8 : 9;
    const leaves = Array.from({ length: n }, (_, i) => ({ a: -Math.PI / 2 + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * 2.5) / n, l: (kind === 1 ? 24 : 30) - Math.ceil(i / 2) * 1.5 })).reverse();
    leaves.forEach(({ a, l }, i) => {
      const q = new Px(52, 66, 26, 58);
      const c = i % 2 ? LEAF : dark(LEAF, 0.15);
      for (let k = 0; k <= l; k += 0.5) {
        const t = k / l;
        const x = Math.cos(a) * k;
        const y = -11 + Math.sin(a) * k + t * t * Math.abs(Math.cos(a)) * 9;
        const w = kind === 1 ? (t < 0.35 ? 0.6 : Math.sin(((t - 0.35) / 0.65) * Math.PI) * 5 + 0.6) : Math.sin(t * Math.PI) * 2.2 + 0.5;
        q.disc(x + 0.5, y, w, Math.max(0.6, w * 0.8), c);
      }
      for (let k = 3; k < l; k += 0.5) { const t = k / l; q.set(Math.cos(a) * k, -11 + Math.sin(a) * k + t * t * Math.abs(Math.cos(a)) * 9, light(c, 0.35)); }
      p.stamp(q, 0, 0, dark(LEAF, 0.6));
    });
  }
  return p.outline();
}

export function reception(): Px {
  return isoObj(1.25, 2, 40, (p) => {
    p.box(0, 0, 0, 1.125, 2, 18, 0xe9cfa4);
    for (let y = 0.125; y < 2; y += 0.25) p.faceX(1.125, y, y + 0.125, 2, 16, dark(0xe9cfa4, 0.4));
    p.faceY(2, 0.125, 1, 3, 15, TEAL); p.faceY(2, 0.25, 0.875, 5, 13, light(TEAL, 0.25));
    const [sx, sy] = p.at(0.5625, 2, 10);
    p.disc(sx + 0.5, sy + 0.5, 3, 3, 0xffe9b0); p.rect(sx - 1, sy, 1, 1, INK); p.rect(sx + 2, sy + 1, 1, 1, INK); p.rect(sx, sy + 2, 2, 1, INK);
    p.box(-0.125, -0.0, 18, 1.25, 2.125, 21, WOOD_D, 0xd9955a);
    // 呼び鈴、花、案内板
    const [bx, by] = p.at(0.625, 0.5, 21);
    const bell = new Px(14, 12, 7, 8);
    bell.disc(0.5, -1, 4, 3, 0xf2c14e); bell.rect(-3, 1, 7, 1, 0x8a5a1c); bell.set(-1, -3, 0xffffff); bell.set(0, -5, 0x8a5a1c);
    p.stamp(bell.outline(), bx, by);
    prop(p, 'papers', 0.5, 1, 21, 0);
    const [fx, fy] = p.at(0.5, 1.625, 21);
    const v = new Px(24, 30, 12, 24);
    v.rect(-2, -7, 5, 7, 0x4c9ed9); v.rect(2, -7, 1, 7, dark(0x4c9ed9));
    v.disc(0.5, -11, 6, 4, LEAF);
    for (const [x, y, c] of [[-4, -13, 0xff6f91], [1, -16, 0xffd23e], [5, -12, 0xffffff], [-1, -10, 0xff6f91], [3, -9, 0xffd23e]] as [number, number, number][]) { v.disc(x, y, 2, 2, c); v.set(x - 0.5, y - 0.5, mix(c, 0xb05020, 0.5)); }
    p.stamp(v.outline(), fx, fy);
  });
}

export function meetingTable(): Px {
  return isoObj(1.5, 2, 26, (p) => {
    for (const [x, y] of [[0.25, 0.25], [1.125, 0.25], [0.25, 1.625], [1.125, 1.625]] as Vec[]) p.box(x, y, 0, x + 0.125, y + 0.125, 9, WOOD_D);
    p.box(0, 0, 9, 1.5, 2, 12, 0xc27a45, 0xe0a267);
    p.top(12, 0.25, 0.25, 1.25, 1.75, 0xeab57c);
    // 食べかけのドーナツ箱と資料
    p.top(12, 0.5, 0.75, 1.125, 1.25, 0xf5a8b8);
    for (const [x, y, c] of [[0.625, 0.875, 0xa9683f], [0.875, 0.875, 0xffe15a], [0.625, 1.125, 0xff6f91], [0.875, 1.125, 0xa9683f]] as [number, number, number][]) { const [a, b] = p.at(x, y, 13); p.rect(a - 2, b, 4, 2, c); p.rect(a - 1, b, 2, 1, 0xfff2df); }
    prop(p, 'papers', 0.5, 0.375, 12, 0);
    prop(p, 'mug', 1.125, 0.5, 12, 0x4c9ed9);
    prop(p, 'papers', 1, 1.625, 12, 0);
    prop(p, 'mug', 0.375, 1.625, 12, 0xffffff);
  });
}

/** 小さな木の椅子。back は背もたれの側 0=奥 1=右 2=手前 3=左 */
export function stool(back: number): Px {
  const c = 0xe8743b;
  return isoObj(0.75, 0.75, 24, (p) => {
    for (const [x, y] of [[0.125, 0.125], [0.5, 0.125], [0.125, 0.5], [0.5, 0.5]] as Vec[]) p.box(x, y, 0, x + 0.125, y + 0.125, 7, 0x7a4b34);
    const b = () => (back === 0 ? p.box(0, 0, 7, 0.75, 0.125, 20, c) : back === 3 ? p.box(0, 0, 7, 0.125, 0.75, 20, c) : back === 1 ? p.box(0.625, 0, 7, 0.75, 0.75, 20, c) : p.box(0, 0.625, 7, 0.75, 0.75, 20, c));
    if (back === 0 || back === 3) b();
    p.box(0, 0, 7, 0.75, 0.75, 9, c);
    if (back === 1 || back === 2) b();
  });
}

/** 左の壁ぎわのソファ。+x を向く */
export function sofa(): Px {
  const c = 0xe58b3a;
  return isoObj(1, 2.25, 28, (p) => {
    p.box(0, 0, 2, 0.25, 2.25, 20, c);
    p.box(0, 0, 2, 0.875, 0.25, 14, c);
    p.box(0.25, 0.25, 2, 0.875, 2, 9, c);
    p.lineI([0.25, 1.125, 9], [0.875, 1.125, 9], dark(c, 0.35));
    p.lineI([0.875, 1.125, 9], [0.875, 1.125, 2], dark(c, 0.45));
    const [x, y] = p.at(0.375, 0.625, 9);
    const q = new Px(20, 20, 10, 14);
    q.poly([[-4, -7], [4, -9], [5, -1], [-3, 1]], TEAL); q.line([-2, -5], [3, -2], light(TEAL, 0.5)); q.line([3, -6], [-1, -1], light(TEAL, 0.5));
    p.stamp(q.outline(), x, y);
    p.box(0, 2, 2, 0.875, 2.25, 14, c);
  });
}

export function boxes(): Px {
  const c = 0xcf9a5c;
  return isoObj(1.125, 1, 34, (p) => {
    p.box(0, 0, 0, 1, 0.875, 13, c); p.top(13, 0.375, 0, 0.625, 0.875, 0xf0d9a8); p.faceY(0.875, 0.375, 0.625, 8, 13, 0xf0d9a8);
    p.box(0.125, 0.125, 13, 0.75, 0.75, 23, dark(c, 0.06)); p.top(23, 0.125, 0.375, 0.75, 0.5, 0xf0d9a8); p.faceX(0.75, 0.375, 0.5, 18, 23, dark(0xf0d9a8, 0.2));
    p.faceY(0.75, 0.25, 0.5, 15, 19, 0xd9483b);
  });
}

export function trash(): Px {
  const p = new Px(22, 28, 11, 22);
  p.poly([[-5, -11], [6, -11], [5, 0], [-4, 0]], 0x8d8aa0); p.poly([[2, -11], [6, -11], [5, 0], [2, 0]], 0x67637c); p.disc(0.5, 0, 4.5, 1.8, 0x7c788f);
  p.disc(0.5, -11, 6, 2.6, 0xb7b4c6); p.disc(0.5, -11, 4.5, 1.6, 0x3e384c);
  p.disc(-1, -13, 2.6, 2.4, PAPER); p.disc(2.5, -12.5, 2, 1.8, 0xe8dcc8);
  return p.outline();
}

/** レベル6で現れるスピーカー。phase 1 で膨らむ */
export function speaker(phase: number): Px {
  return isoObj(1, 0.875, 50, (p) => {
    p.box(0, 0, 0, 1, 0.875, 42, 0x3a3048, 0x5d5070);
    for (const [z, r] of [[12, 5], [30, 4]] as Vec[]) {
      const [x, y] = p.at(0.5, 0.875, z);
      const k = r + phase;
      p.disc(x + 0.5, y, k, k + 1, 0x14101c); p.disc(x + 0.5, y, k - 1.5, k - 0.5, phase ? 0xff5f8f : 0x6a5c86); p.disc(x + 0.5, y, 1.6, 1.8, 0xf4e9ff);
    }
  });
}
