/** 教室の壁、床、備品。大きさと置き場所は、同じ場所にあるオフィスの家具に合わせる */
import { dark, INK, isoObj, light, Px } from './pixel';
import type { Vec } from './pixel';
import { boards, canvasPx, clock, doorway, shell, wallShade, windowL } from './room';
import { SCREEN_PARTY, SCREEN_WORK } from './furniture';

const WOOD = 0xe0b072;
const WOOD_D = 0xa96a3c;
const PIPE = 0x8f98a6;
const PAPER = 0xfffdf5;
const CREAM = 0xf4ecd2;
const BOARD = 0x2f6b55;
const CHALK = 0xe9f4e6;

export function floor(): Px {
  const p = canvasPx();
  boards(p, 0xe0b67a, 0xd3a266, 0xebc994, 0xc48f56, 0xb98350);
  // 教壇
  p.top(0, 0.625, 0, 5.75, 2.5, dark(0xb97a48, 0.35));
  p.top(0, 0.625, 0, 5.625, 2.375, 0xc98d57);
  for (let y = 0.5; y < 2.375; y += 0.5) p.lineI([0.625, y, 0], [5.625, y, 0], 0xb97a48);
  // 上履きの線
  p.lineI([8.125, 1.25, 0], [9.5, 1.25, 0], 0xf4ecd2);
  wallShade(p);
  return p.outline();
}

const JI = ['.....#.....', '....#......', '.#########.', '.#.......#.', '.#########.', '.#.......#.', '.#########.', '.#.......#.', '.#.......#.', '.#########.'];
const SHU = ['#####.#####', '.#..#..#..#', '..#.#...#.#', '##..#.##..#', '.....#.....', '.#########.', '.#.......#.', '.#########.', '.#.......#.', '.#########.'];

export function walls(): Px {
  const p = canvasPx();
  shell(p, CREAM, 0xe6dcc0, 0x9cc0a0);
  windowL(p, 4.75, 6.5);
  windowL(p, 7.25, 9);
  windowL(p, 9.75, 11.5);

  // 左の壁: 掲示板
  p.faceX(0, 0.75, 2.5, 26, 54, 0x9a6a42);
  p.faceX(0, 0.875, 2.375, 28, 52, 0xd9a86c);
  for (const [y, z, c] of [[1.875, 41, PAPER], [1.375, 42, 0xffe9a0], [1, 40, 0xbfe3ee], [1.875, 30, 0xffc9d3], [1.25, 30, PAPER]] as const) {
    p.faceX(0, y, y + 0.375, z, z + 9, c);
    p.lineI([0, y + 0.375, z + 6], [0, y + 0.125, z + 6], dark(c, 0.4));
    p.lineI([0, y + 0.375, z + 4], [0, y + 0.125, z + 4], dark(c, 0.4));
  }

  // 右の壁: 黒板。先生の机で隠れない側に「自習」と書いてある
  p.faceY(0, 0.875, 5.75, 25, 60, WOOD_D);
  p.faceY(0, 1, 5.625, 28, 58, BOARD);
  p.faceY(0, 1, 5.625, 28, 30, dark(BOARD, 0.2));
  p.faceY(0, 0.875, 5.75, 25, 27, light(WOOD_D, 0.4));
  const write = (rows: readonly string[], x: number, z: number) => {
    const [ax, ay] = p.at(x, 0, z);
    rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') p.set(ax + i, ay + Math.floor(i / 2) + j, CHALK); }));
  };
  write(JI, 3.875, 51);
  write(SHU, 4.75, 51);
  p.lineI([1.25, 0, 52], [2.75, 0, 52], 0xf4d36a);
  p.lineI([1.25, 0, 47], [3.25, 0, 47], CHALK);
  p.lineI([1.25, 0, 42], [2.5, 0, 42], CHALK);
  for (const [x, c] of [[3.125, 0xffffff], [3.5, 0xffb0bd], [3.875, 0xf4d36a]] as const) p.lineI([x, 0, 28], [x + 0.25, 0, 28], c);

  // 時間割
  p.faceY(0, 6, 6.875, 30, 50, dark(CREAM, 0.4));
  p.faceY(0, 6, 6.875, 31, 50, PAPER);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) p.faceY(0, 6.125 + i * 0.25, 6.25 + i * 0.25, 33 + r * 4, 36 + r * 4, [0xf2a93b, 0x4c9ed9, 0x69b356, 0xe0708a][(r * 2 + i) % 4]!);
  clock(p, 0x4c78b8);
  doorway(p);
  return p;
}

export function teacherDesk(): Px {
  return isoObj(2, 1, 28, (p) => {
    p.box(0.125, 0.125, 0, 1.875, 0.875, 12, WOOD);
    p.faceY(0.875, 0.25, 1.75, 2, 10, dark(WOOD, 0.14));
    p.faceY(0.875, 0.375, 1.625, 3, 9, light(WOOD, 0.15));
    p.box(0, 0, 12, 2, 1, 15, WOOD_D, 0xe8bd84);
    // 出席簿、教科書の山、花びん
    p.box(0.75, 0.375, 15, 1.25, 0.75, 16, 0x2f3b52, 0x3f4d6a);
    p.box(0.125, 0.25, 15, 0.5, 0.625, 18, 0xd9483b);
    p.box(0.125, 0.25, 18, 0.5, 0.5, 20, 0x4c78b8);
    const [x, y] = p.at(1.625, 0.375, 15);
    const v = new Px(18, 24, 9, 20);
    v.rect(-2, -6, 4, 6, 0xbfe3ee);
    v.rect(1, -6, 1, 6, 0x8ab4c8);
    v.disc(0, -9, 4, 3, 0x58a34b);
    v.disc(-2, -11, 2, 2, 0xff6f91);
    v.disc(2, -12, 2, 2, 0xffd23e);
    p.stamp(v.outline(), x, y);
  });
}

export function teacherChair(): Px {
  return isoObj(1.25, 1, 40, (p) => {
    const c = 0x4f7f78;
    p.box(0.25, 0.125, 0, 1, 0.75, 4, PIPE);
    p.box(0.125, 0.125, 4, 1.125, 0.875, 9, c);
    p.box(0.125, 0, 9, 1.125, 0.25, 28, c);
    p.faceY(0.25, 0.25, 1, 12, 26, light(c, 0.16));
  });
}

const COVERS = [0xf0353c, 0xffb524, 0x35b79e, 0x4c78b8, 0x2f9e6b, 0x9a5fd0, 0xe8743b, 0x69b356];

/** 生徒の机。rear は、机の奥側に座って顔が見える席 */
export function desk(i: number, rear: boolean): Px {
  return isoObj(2, 1, 26, (p) => {
    for (const [x, y] of [[0.25, 0.125], [1.625, 0.125], [0.25, 0.75], [1.625, 0.75]] as Vec[]) p.box(x, y, 0, x + 0.125, y + 0.125, 7, PIPE);
    // 物入れ。教科書がはみ出している
    p.box(0.25, 0.125, 6, 1.75, 0.875, 10, 0x8d98a4);
    p.faceY(0.875, 0.375, 1.625, 7, 9, 0x3f4656);
    p.faceY(0.875, 0.5, 0.875, 7, 9, COVERS[(i + 3) % 8]!);
    p.faceY(0.875, 1, 1.25, 7, 9, PAPER);
    p.box(0.125, 0, 10, 1.875, 1, 12, WOOD, 0xf0cd94);
    p.lineI([0.25, 0.5, 12], [1.75, 0.5, 12], 0xe3b978);
    // 開いたノートと筆箱
    const y0 = rear ? 0.125 : 0.5;
    p.top(12, 0.625, y0, 1.25, y0 + 0.375, PAPER);
    p.lineI([0.875, y0, 12], [0.875, y0 + 0.375, 12], 0xb9adb4);
    p.lineI([1, y0 + 0.125, 12], [1.25, y0 + 0.125, 12], 0x8aa8c8);
    p.box(1.5, 0.375, 12, 1.75, 0.75, 14, COVERS[i % 8]!);
    p.lineI([1.375, y0 + 0.375, 12], [1.5, y0 + 0.125, 12], 0xf2b52f);
    p.box(0.25, 0.5, 12, 0.375, 0.625, 14, 0xfdf3df);
  });
}

/** 立てた教科書。奥の席は表紙が、手前の席は中身が見える。踊っている間は、裏に隠した漫画に変わる */
export function textbook(i: number, rear: boolean): Px[] {
  const cover = COVERS[(i * 3 + 1) % 8]!;
  const draw = (f: number) =>
    isoObj(1, 0.5, 20, (p) => {
      p.box(0, 0.125, 0, 1, 0.25, 12, rear ? cover : dark(cover, 0.1), PAPER);
      if (rear) {
        p.faceY(0.25, 0.5, 0.5625, 0, 12, dark(cover, 0.35));
        p.faceY(0.25, 0.625, 0.875, 6, 9, PAPER);
        p.faceY(0.25, 0.125, 0.375, 3, 9, light(cover, 0.3));
        return;
      }
      const party = f >= SCREEN_WORK;
      const tone = [0xff8fb4, 0xffd66b, 0x8be0d4, 0xb7a3ff][(f + i) % 4]!;
      p.faceY(0.25, 0.0625, 0.4375, 1, 11, party ? tone : PAPER);
      p.faceY(0.25, 0.5, 0.9375, 1, 11, party ? light(tone, 0.4) : PAPER);
      if (party) {
        p.faceY(0.25, 0.125, 0.375, 6, 10, PAPER);
        p.faceY(0.25, 0.625, 0.875, 2, 6, INK);
        return;
      }
      for (const z of [9, 7, 5, 3]) {
        p.lineI([0.125, 0.25, z], [0.375, 0.25, z], 0x9c98a8);
        if ((z + f) % 3) p.lineI([0.625, 0.25, z], [0.875, 0.25, z], 0x9c98a8);
      }
    });
  return rear ? [draw(0)] : Array.from({ length: SCREEN_WORK + SCREEN_PARTY }, (_, f) => draw(f));
}

/** 木とパイプの椅子。dir は furniture.ts の chair と同じ */
export function chair(dir: number): Px {
  return isoObj(1, 1, 26, (p) => {
    const c = 0xd9a05f;
    for (const [x, y] of [[0.125, 0.125], [0.75, 0.125], [0.125, 0.75], [0.75, 0.75]] as Vec[]) p.box(x, y, 0, x + 0.125, y + 0.125, 7, PIPE);
    const back = () => {
      if (dir === 0) { p.box(0.125, 0.125, 9, 0.25, 0.25, 22, PIPE); p.box(0.75, 0.125, 9, 0.875, 0.25, 22, PIPE); p.box(0.125, 0.125, 15, 0.875, 0.25, 22, c); }
      if (dir === 3) { p.box(0.125, 0.125, 9, 0.25, 0.25, 22, PIPE); p.box(0.125, 0.75, 9, 0.25, 0.875, 22, PIPE); p.box(0.125, 0.125, 15, 0.25, 0.875, 22, c); }
      if (dir === 2) p.box(0.125, 0.75, 9, 0.875, 0.875, 18, c);
      if (dir === 1) p.box(0.75, 0.125, 9, 0.875, 0.875, 18, c);
    };
    if (dir === 0 || dir === 3) back();
    p.box(0.125, 0.125, 7, 0.875, 0.875, 9, c);
    if (dir === 1 || dir === 2) back();
  });
}

/** 通学かばんの入った棚 */
export function lockers(): Px {
  return isoObj(0.625, 1.75, 54, (p) => {
    p.box(0, 0, 0, 0.5, 1.75, 38, WOOD, 0xf0cd94);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) {
      const y = 0.125 + i * 0.5;
      const z = 2 + r * 12;
      p.faceX(0.5, y, y + 0.5, z, z + 10, 0x6b4330);
      if ((r * 3 + i) % 5 === 4) continue;
      const c = [0x2f3b52, 0x7a3b3b, 0x3f5f4a, 0xd9483b][(r + i * 2) % 4]!;
      p.faceX(0.5, y + 0.125, y + 0.5, z, z + 7, c);
      p.faceX(0.5, y + 0.125, y + 0.5, z + 4, z + 5, light(c, 0.35));
    }
    // 地球儀
    const [x, y] = p.at(0.25, 0.5, 38);
    const g = new Px(18, 20, 9, 17);
    g.rect(-3, -2, 7, 2, WOOD_D);
    g.disc(0.5, -8, 5, 5.5, 0x4c9ed9);
    g.disc(-1, -9, 2, 2, 0x69b356);
    g.disc(2.5, -6, 1.6, 2, 0x69b356);
    g.set(-2, -11, 0xffffff);
    p.stamp(g.outline(), x, y);
    p.box(0.125, 1, 38, 0.375, 1.5, 42, 0xf2b52f);
  });
}

/** 足踏みオルガン。暴走すると鍵盤が光る */
export function organ(open: boolean): Px {
  return isoObj(1, 1.25, 34, (p) => {
    const c = 0x8a5236;
    p.box(0, 0, 0, 0.5, 1.25, 28, c);
    p.box(0.5, 0, 0, 0.875, 0.125, 14, c);
    p.box(0.5, 1.125, 0, 0.875, 1.25, 14, c);
    p.box(0.5, 0, 13, 0.875, 1.25, 16, c, PAPER);
    for (let k = 0; k < 9; k++) {
      const y = 0.125 + k * 0.125;
      if (open) p.top(16, 0.625, y, 0.875, y + 0.125, [0xff6f91, 0xffd23e, 0x46e0d0, 0x8a7bff][k % 4]!);
      p.lineI([0.625, y, 16], [0.875, y, 16], 0xb9adb4);
      if (k % 3 !== 2) p.top(17, 0.5, y, 0.75, y + 0.0625, INK);
    }
    p.faceX(0.5, 0.375, 0.875, 19, 26, PAPER);
    p.lineI([0.5, 0.875, 23], [0.5, 0.5, 23], INK);
    p.lineI([0.5, 0.875, 21], [0.5, 0.5, 21], INK);
  });
}

/** 金魚の水槽 */
export function aquarium(bubble: number): Px {
  return isoObj(0.625, 0.625, 42, (p) => {
    p.box(0, 0, 0, 0.625, 0.625, 18, WOOD);
    p.faceX(0.625, 0.125, 0.5, 3, 15, dark(WOOD, 0.4));
    p.box(0, 0, 18, 0.625, 0.625, 34, 0x7cc9e4, 0xc9f0f8);
    p.box(0, 0, 18, 0.625, 0.625, 21, 0xe6cf9a);
    const [x, y] = p.at(0.3125, 0.625, 27);
    const s = [0, 1, 2, 1][bubble]!;
    p.rect(x - 4 + s, y - 1, 3, 2, 0xf0604a);
    p.set(x - 1 + s, y, 0xffa08a);
    p.rect(x + 6 - s, y - 2, 3, 2, 0xffb524);
    p.rect(x - 7, y + 1, 1, 5, 0x3f8f4a);
    if (bubble) { p.set(x + 1, y + 4 - bubble * 2, 0xffffff); p.set(x + 3, y + 3 - bubble * 2, 0xffffff); }
  });
}

/** 掃除用具入れと、バケツにモップ */
export function broomCloset(): Px {
  return isoObj(1, 2.25, 52, (p) => {
    const c = 0x9fb0b8;
    p.box(0, 0, 0, 0.875, 1, 46, c);
    p.lineI([0.875, 0.5, 44], [0.875, 0.5, 2], dark(c, 0.5));
    for (const y of [0.125, 0.625]) for (const z of [36, 39]) p.lineI([0.875, y + 0.25, z], [0.875, y, z], dark(c, 0.5));
    p.faceX(0.875, 0.375, 0.5, 20, 25, INK);
    const [x, y] = p.at(0.5, 1.625);
    const q = new Px(30, 44, 15, 38);
    q.line([2, -4], [-6, -32], 0xd9a05f);
    q.line([3, -4], [-5, -32], 0xa96a3c);
    q.poly([[-7, -11], [6, -11], [4, 1], [-5, 1]], 0x4c9ed9);
    q.poly([[2, -11], [6, -11], [4, 1], [2, 1]], 0x2f74ac);
    q.disc(-0.5, -11, 6.5, 2.4, 0xbfe3ee);
    p.stamp(q.outline(), x, y);
  });
}

/** 給食のワゴン。暴走すると鍋のふたが踊る */
export function lunchWagon(phase: number): Px {
  return isoObj(1.25, 0.875, 50, (p) => {
    for (const [x, y] of [[0, 0], [1.125, 0], [0, 0.75], [1.125, 0.75]] as Vec[]) p.box(x, y, 0, x + 0.125, y + 0.125, 20, PIPE);
    p.box(0, 0, 5, 1.25, 0.875, 7, 0xc9d0d8);
    p.box(0.125, 0.25, 7, 1, 0.75, 13, 0xf2b52f);
    for (let i = 0; i < 5; i++) { const [x, y] = p.at(0.25 + i * 0.125, 0.625, 13); p.rect(x, y - 3, 2, 3, 0xffffff); }
    p.box(0, 0, 20, 1.25, 0.875, 22, 0xc9d0d8, 0xe9eef2);
    [[0.375, 0.5, 0], [0.9375, 0.375, 1]].forEach(([a, b, k]) => {
      const [x, y] = p.at(a!, b!, 22);
      const up = phase && (phase + k!) % 2 ? 4 : 0;
      p.rect(x - 7, y - 10, 14, 11, 0xb4bcc8);
      p.rect(x + 3, y - 10, 4, 11, 0x8790a0);
      p.rect(x - 5, y - 10, 2, 10, 0xe6ebf0);
      p.disc(x, y + 1, 7, 2.4, 0xa2abb8);
      p.disc(x, y - 10, 7, 2.6, up ? 0xd97a34 : 0xb4bcc8);
      p.disc(x, y - 11 - up, 7, 2.6, 0xe6ebf0);
      p.rect(x - 1, y - 15 - up, 3, 3, INK);
    });
  });
}

/** 牛乳パック */
export function milk(): Px {
  const p = new Px(10, 14, 5, 7);
  p.rect(-2, -2, 5, 6, 0xffffff);
  p.rect(2, -2, 1, 6, 0xc9d4e2);
  p.rect(-2, 0, 5, 2, 0x4c9ed9);
  p.rect(-1, -4, 3, 2, 0xf0604a);
  return p.outline();
}

/** 教材の棚 */
export function cabinet(): Px {
  return isoObj(1.25, 2, 44, (p) => {
    p.box(0, 0, 0, 1.125, 2, 19, WOOD, 0xf0cd94);
    p.faceX(1.125, 0.125, 1.875, 3, 16, 0x6b4330);
    for (let i = 0; i < 13; i++) {
      const y = 0.125 + i * 0.125;
      if (i % 6 !== 5) p.faceX(1.125, y, y + 0.125, 3, 11 + ((i * 7) % 4), COVERS[(i * 5) % 8]!);
    }
    p.faceY(2, 0.25, 0.875, 4, 15, dark(WOOD, 0.15));
    // 人体模型の代わりの石膏像
    const [x, y] = p.at(0.5, 0.625, 19);
    const b = new Px(22, 30, 11, 26);
    b.rect(-4, -4, 9, 4, 0xcfc8c0);
    b.poly([[-6, -4], [7, -4], [4, -10], [-3, -10]], PAPER);
    b.disc(0.5, -14, 4, 5, PAPER);
    b.rect(-3, -20, 7, 3, 0xe2dcd4);
    b.set(-2, -14, 0x9c94a0); b.set(1, -14, 0x9c94a0); b.rect(-1, -11, 2, 1, 0x9c94a0);
    p.stamp(b.outline(), x, y);
    // 顕微鏡
    const [mx, my] = p.at(0.5, 1.5, 19);
    const m = new Px(18, 22, 9, 18);
    m.rect(-4, -2, 9, 2, 0x3a3548);
    m.rect(2, -11, 2, 10, 0x54496f);
    m.line([-3, -5], [3, -14], 0x3a3548);
    m.line([-2, -5], [4, -14], 0x8d98a4);
    m.rect(-4, -5, 6, 1, 0x8d98a4);
    p.stamp(m.outline(), mx, my);
  });
}

/** 跳び箱 */
export function vaultingBox(): Px {
  return isoObj(1.125, 1, 34, (p) => {
    for (let k = 0; k < 4; k++) {
      const s = k * 0.0625;
      p.box(s, s / 2, k * 6, 1.125 - s, 1 - s / 2, k * 6 + 6, k % 2 ? 0xd9a05f : 0xe6b679);
      const [x, y] = p.at(0.5, 1 - s / 2, k * 6 + 4);
      p.rect(x - 1, y, 3, 2, 0x8a5636);
    }
    p.box(0.125, 0.0625, 24, 1, 0.9375, 29, 0xf7f3ea, 0xffffff);
  });
}
