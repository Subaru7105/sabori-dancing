/** 教室の壁、床、備品。大きさと置き場所は、同じ場所にあるオフィスの家具に合わせる */
import { dark, INK, isoObj, light, Px } from './pixel';
import type { Vec } from './pixel';
import { boards, canvasPx, clock, D0, D1, DOOR_FRAMES, doorway, GLASS, shell, wallShade, windowL } from './room';
import { DOOR } from './layout';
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
  for (const [y0, y1] of [[4.75, 6.5], [7.25, 9], [9.75, 11.5]] as const) {
    windowL(p, y0, y1);
    // 束ねたカーテン
    for (const [a, b] of [[y0 - 0.25, y0 + 0.125], [y1 - 0.125, y1 + 0.25]] as const) {
      p.faceX(0, a, b, 25, 59, 0xfff4dc);
      p.faceX(0, a + 0.125, a + 0.25, 25, 59, 0xe6d3ae);
      p.faceX(0, a, b, 37, 39, 0xd9a86c);
    }
    p.faceX(0, y0 - 0.25, y1 + 0.25, 58, 60, PIPE);
  }

  // 左の壁: 掲示板
  p.faceX(0, 0.75, 2.5, 26, 54, 0x9a6a42);
  p.faceX(0, 0.875, 2.375, 28, 52, 0xd9a86c);
  for (const [y, z, c] of [[1.875, 41, PAPER], [1.375, 42, 0xffe9a0], [1, 40, 0xbfe3ee], [1.875, 30, 0xffc9d3], [1.25, 30, PAPER]] as const) {
    p.faceX(0, y, y + 0.375, z, z + 9, c);
    p.lineI([0, y + 0.375, z + 6], [0, y + 0.125, z + 6], dark(c, 0.4));
    p.lineI([0, y + 0.375, z + 4], [0, y + 0.125, z + 4], dark(c, 0.4));
  }

  // 右の壁: 黒板。先生の席で隠れない側に、大きく「自習」と書いてある
  const [x0, x1] = [0.875, 6.375];
  p.faceY(0, x0, x1, 21, 54, WOOD_D);
  p.faceY(0, x0 + 0.125, x1 - 0.125, 24, 52, BOARD);
  p.faceY(0, x0 + 0.125, x1 - 0.125, 24, 26, dark(BOARD, 0.2));
  p.faceY(0, x0, x1, 21, 23, light(WOOD_D, 0.4));
  const write = (rows: readonly string[], x: number, z: number) => {
    const [ax, ay] = p.at(x, 0, z);
    rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (c === '#') for (let q = 0; q < 2; q++) p.rect(ax + i * 2 + q, ay + Math.floor((i * 2 + q) / 2) + j * 2, 1, 2, CHALK);
    }));
  };
  write(JI, 3.375, 49);
  write(SHU, 4.8125, 49);
  p.lineI([1.25, 0, 47], [2.5, 0, 47], 0xf4d36a);
  p.lineI([1.25, 0, 43], [2.25, 0, 43], CHALK);
  p.lineI([1.25, 0, 39], [2.5, 0, 39], CHALK);
  for (const [x, c] of [[4, 0xffffff], [4.375, 0xffb0bd], [4.75, 0xf4d36a]] as const) p.lineI([x, 0, 24], [x + 0.25, 0, 24], c);
  p.faceY(0, 5.25, 5.75, 23, 26, 0x4c78b8);

  // 校内放送のスピーカーと時間割
  p.faceY(0, 3.25, 4, 56, 63, dark(WOOD_D, 0.3));
  p.faceY(0, 3.375, 3.875, 57, 62, 0xe6d3ae);
  p.faceY(0, 6.75, 7.5, 24, 42, PAPER);
  p.faceY(0, 6.75, 7.5, 24, 25, dark(CREAM, 0.4));
  for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) p.faceY(0, 6.75 + i * 0.25, 6.875 + i * 0.25, 26 + r * 4, 29 + r * 4, [0xf2a93b, 0x4c9ed9, 0x69b356, 0xe0708a][(r * 2 + i) % 4]!);
  clock(p, 0x4c78b8);
  doorway(p, (q, x, y) => {
    q.poly([[x - 9, y - 8], [x + 9, y + 1], [x + 9, y + 11], [x - 9, y + 2]], INK);
    q.poly([[x - 8, y - 6], [x + 8, y + 2], [x + 8, y + 9], [x - 8, y + 1]], PAPER);
    // 2-A
    [['##..', '..#.', '.#..', '#...', '###.'], ['....', '....', '##..', '....', '....'], ['.#..', '#.#.', '###.', '#.#.', '#.#.']].forEach((g, k) =>
      g.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') q.set(x - 6 + k * 4 + i, y - 3 + k * 2 + j, INK); })));
  });
  return p;
}

/** 引き戸。frame が進むほど、壁に沿って左へ開く */
export function slidingDoor(frame: number): Px {
  const p = canvasPx();
  const shift = (frame / (DOOR_FRAMES - 1)) * 1.5;
  const at = (u: number) => D0 - shift + (D1 - D0) * u;
  const face = (u0: number, u1: number, z0: number, z1: number, c: number) => p.faceY(0, at(u0), at(u1), z0, z1, c);
  const c = 0xd9a86c;
  face(0, 1, 1, DOOR.height, c);
  face(0, 0.08, 1, DOOR.height, light(c, 0.3));
  face(0.14, 0.88, 4, 15, dark(c, 0.2));
  face(0.2, 0.88, 4, 14, light(c, 0.15));
  face(GLASS.u0 - 0.06, GLASS.u1 + 0.06, GLASS.z0 - 2, GLASS.z1 + 2, PAPER);
  face(GLASS.u0, GLASS.u1, GLASS.z0, GLASS.z1, frame === 0 ? 0x6d7ea8 : 0xcfe6ea);
  return p.outline();
}

/** 引き戸の取っ手。turned で、ガタつく */
export function handle(turned: boolean): Px {
  const p = new Px(12, 10, 6, 5);
  p.rect(turned ? 0 : 1, -3, 2, 6, 0x6b4330);
  p.rect(turned ? 0 : 1, -3, 1, 5, 0x3a2430);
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

/** 1人用の机。大きさ 2x1 の中央に、幅 1.25 で描く */
export function desk(i: number): Px {
  return isoObj(2, 1, 26, (p) => {
    for (const [x, y] of [[0.5, 0.125], [1.375, 0.125], [0.5, 0.75], [1.375, 0.75]] as Vec[]) p.box(x, y, 0, x + 0.125, y + 0.125, 8, PIPE);
    p.box(0.5, 0.125, 7, 1.5, 0.875, 10, 0x8d98a4);
    p.faceY(0.875, 0.625, 1.375, 7, 10, 0x3f4656);
    p.faceY(0.875, 0.625, 0.875, 7, 9, COVERS[(i + 3) % 8]!);
    p.faceY(0.875, 1, 1.125, 7, 9, PAPER);
    p.box(0.375, 0, 10, 1.625, 1, 12, WOOD, 0xf0cd94);
    p.lineI([0.5, 0.75, 12], [1.5, 0.75, 12], 0xe3b978);
    // 開いたノート、鉛筆、消しゴム
    p.top(12, 0.75, 0.5, 1.25, 0.875, PAPER);
    p.lineI([1, 0.5, 12], [1, 0.875, 12], 0xb9adb4);
    p.lineI([1.375, 0.875, 12], [1.5, 0.625, 12], 0xf2b52f);
    p.box(1.375, 0.25, 12, 1.5, 0.5, 14, COVERS[i % 8]!);
    // 横に掛けた通学かばん
    p.box(1.625, 0.25, 2, 1.75, 0.75, 8, [0x2f3b52, 0x7a3b3b, 0x3f5f4a][i % 3]!);
  });
}

/** 立てた教科書。踊っている間は、中に隠した漫画に変わる */
export function textbook(i: number): Px[] {
  const cover = COVERS[(i * 3 + 1) % 8]!;
  const draw = (f: number) =>
    isoObj(1, 0.5, 20, (p) => {
      p.box(0.125, 0.125, 0, 0.875, 0.25, 9, cover, PAPER);
      const party = f >= SCREEN_WORK;
      const tone = [0xff8fb4, 0xffd66b, 0x8be0d4, 0xb7a3ff][(f + i) % 4]!;
      p.faceY(0.25, 0.1875, 0.5, 1, 9, party ? tone : PAPER);
      p.faceY(0.25, 0.5, 0.8125, 1, 9, party ? light(tone, 0.4) : 0xf1e8d4);
      if (party) {
        p.faceY(0.25, 0.25, 0.4375, 4, 7, PAPER);
        p.faceY(0.25, 0.5625, 0.75, 2, 5, INK);
        return;
      }
      for (const z of [7, 5, 3]) {
        p.lineI([0.25, 0.25, z], [0.375, 0.25, z], 0x9c98a8);
        if ((z + f) % 3) p.lineI([0.625, 0.25, z], [0.75, 0.25, z], 0x9c98a8);
      }
    });
  return Array.from({ length: SCREEN_WORK + SCREEN_PARTY }, (_, f) => draw(f));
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

/** 窓の下の低いロッカー */
export function lockers(): Px {
  return isoObj(0.75, 2.125, 30, (p) => {
    p.box(0, 0, 0, 0.75, 2.125, 19, WOOD, 0xf0cd94);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      const y = 0.125 + i * 0.5;
      const z = 2 + r * 8;
      p.faceX(0.75, y, y + 0.375, z, z + 7, 0x6b4330);
      if ((r * 3 + i) % 5 === 4) continue;
      const c = [0x2f3b52, 0x7a3b3b, 0x3f5f4a, 0xd9483b][(r + i * 2) % 4]!;
      p.faceX(0.75, y, y + 0.375, z, z + 5, c);
      p.faceX(0.75, y, y + 0.375, z + 3, z + 4, light(c, 0.35));
    }
    p.box(0.125, 0.25, 19, 0.5, 0.625, 22, 0x4c78b8);
    p.box(0.125, 1.25, 19, 0.5, 1.875, 21, PAPER);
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

/** 掃除用具入れ。暴走すると、扉がバタついてほうきが見える */
export function broomCloset(phase: number): Px {
  return isoObj(1.25, 0.875, 50, (p) => {
    const c = 0x9fb0b8;
    p.box(0, 0, 0, 1.25, 0.875, 46, c);
    p.faceY(0.875, 0.125, 1.125, 3, 43, light(c, 0.15));
    p.lineI([0.625, 0.875, 43], [0.625, 0.875, 3], dark(c, 0.5));
    for (const x of [0.25, 0.75]) for (const z of [36, 39]) p.lineI([x, 0.875, z], [x + 0.25, 0.875, z], dark(c, 0.5));
    p.faceY(0.875, 0.5, 0.5625, 20, 25, INK);
    if (phase % 2 === 0) return;
    p.faceY(0.875, 0.625, 1.125, 3, 43, 0x3a3548);
    p.faceY(0.875, 0.75, 0.8125, 10, 40, 0xd9a05f);
    p.faceY(0.875, 0.6875, 0.9375, 4, 12, 0xf2d08a);
    p.faceY(0.875, 1, 1.0625, 12, 40, 0xa96a3c);
    p.faceY(0.875, 0.9375, 1.125, 4, 12, 0xe6ebf0);
  });
}

/** 黒板消し */
export function eraser(): Px {
  const p = new Px(14, 12, 7, 6);
  p.rect(-4, -3, 8, 3, 0x4c78b8);
  p.rect(-4, 0, 8, 3, 0xfff1d0);
  p.rect(-4, -3, 8, 1, 0x8ab0dc);
  return p.outline();
}
