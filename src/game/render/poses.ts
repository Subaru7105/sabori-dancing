/** 仕事、ダンス、歩行の姿勢。すべて時間や位相の関数 */
import type { Pose } from './people';

const TAU = Math.PI * 2;
const sin = (t: number) => Math.sin(t * TAU);
/** 端で止めて、中間を速く抜ける。キレを出すための波 */
const snap = (t: number) => Math.max(-1, Math.min(1, sin(t) * 1.8));
const hop = (t: number) => Math.abs(Math.sin(t * Math.PI));

/** t: 4拍を 0..1 とする位相、a: 動きの大きさ 0..1 */
export type Dance = (t: number, a: number) => Pose;

/** 主人公。左右に腕を振り上げ、最後の拍で飛ぶ */
const player: Dance = (t, a) => {
  const s = snap(t * 2);
  if (a < 0.4) {
    return {
      hip: [s * 2, -10 - hop(t * 4)], sh: [-s, -10], head: [s, -6 + hop(t * 4)],
      l: [-2 + s * 2, 3 - s * 2], r: [1 + s * 2, 3 + s * 2], lf: [-4, s > 0.5 ? -2 : 0], rf: [4, s < -0.5 ? -2 : 0], face: 'happy',
    };
  }
  if (a > 0.8 && t >= 0.75) {
    const j = Math.sin(((t - 0.75) / 0.25) * Math.PI);
    return { hip: [0, -11 - j * 9], sh: [0, -10], l: [-8, -10], r: [8, -10], lf: [-6 - j * 2, -j * 9], rf: [6 + j * 2, -j * 9], rk: -1, face: 'joy' };
  }
  const right = s > 0;
  return {
    hip: [s * 4 * a, -10 - hop(t * 4) * 2], sh: [-s * 2 * a, -10], head: [-s * 2, -6],
    l: right ? [-4, 4] : [-9, -9 * a], r: right ? [9, -10 * a] : [4, 4],
    lf: right ? [-3, 0] : [-9 * a, -3 * a], rf: right ? [9 * a, -3 * a] : [3, 0], rk: -1, face: a > 0.6 ? 'joy' : 'happy',
  };
};

/** ディスコの指差し */
const disco: Dance = (t, a) => {
  const s = snap(t * 2);
  const up = s > 0;
  return {
    hip: [-s * 3 * a, -10 - hop(t * 4) * 1.5], sh: [s * 2 * a, -10], head: [s * a, -6],
    r: up ? [9, -4 - 8 * a] : [-7 * a, 9], l: [-3, 8], le: [-5, 4],
    lf: [-4 - a * 2, 0], rf: [5 + a * 3, up ? -1 : 0], rk: -1, face: 'joy',
  };
};

/** 両手を頭上で大きく振る */
const wave: Dance = (t, a) => {
  const s = sin(t * 2);
  return {
    hip: [-s * 3 * a, -11 - hop(t * 4)], sh: [s * 2 * a, -10], head: [s * 2 * a, -6],
    l: [-5 + s * 6, -6 - a * 6 + Math.max(0, s) * 1], r: [5 + s * 6, -6 - a * 6],
    lf: [-3, s > 0.6 ? -3 * a : 0], rf: [3, s < -0.6 ? -3 * a : 0], face: 'happy',
  };
};

/** びくびくしながらツイスト。落ち着いて周りを見られない */
const twist: Dance = (t, a) => {
  const s = snap(t * 4);
  const peek = t > 0.5;
  return {
    flip: peek, hip: [s * 2 * a, -9 - a], sh: [-s * 2 * a, -10 + a], head: [s, -6],
    l: [-1 - s * 4 * a, 3 + s * 3 * a], r: [1 - s * 4 * a, 3 - s * 3 * a],
    lf: [-2 + s * 3 * a, 0], rf: [2 + s * 3 * a, 0], rk: 1, face: a > 0.8 ? 'happy' : 'panic',
  };
};

/** 全力のジャンプと拳 */
const pump: Dance = (t, a) => {
  const p = (t * 4) % 1;
  const j = Math.sin(p * Math.PI);
  const left = t * 4 % 2 >= 1;
  const down = j < 0.4;
  const punch: [number, number] = [3, down ? 0 : -7 - 6 * a];
  return {
    flip: left, hip: [0, -9 - j * 11 * a - (down ? 0 : 1)], sh: [0, down ? -9 : -10], head: [0, down ? -5 : -6],
    r: [punch[0] + 2, punch[1]], l: [-4, down ? 6 : 1], le: [-5, 4],
    lf: [-5, -j * 11 * a], rf: [5, -j * 11 * a - (down ? 0 : 3)], rk: -1, face: 'joy',
  };
};

/** ロボット。角ばった姿勢を1拍に2つ、間をつながずに切り替える */
const robot: Dance = (t, a) => {
  const k = Math.floor(t * 8);
  const L: Pose[] = [
    { l: [-6, -6], le: [-6, 0], r: [6, 6], re: [6, 0] },
    { l: [-6, -6], le: [-6, 0], r: [6, -6], re: [6, 0], head: [1, -6] },
    { l: [-6, 6], le: [-6, 0], r: [6, -6], re: [6, 0], head: [-1, -6] },
    { l: [-6, 6], le: [-6, 0], r: [6, 6], re: [6, 0], hip: [2, -10] },
    { l: [-9, 0], le: [-5, 3], r: [-4, 4], re: [2, 5], hip: [-2, -11] },
    { l: [-9, 0], le: [-5, 3], r: [-4, 0], re: [2, 5], flip: true },
    { l: [-6, -6], le: [-6, 0], r: [6, 6], re: [6, 0], flip: true, hip: [2, -10] },
    { l: [-1, 11], r: [1, 11], sh: [0, -9], head: [-2, -4] },
  ];
  const p = L[k]!;
  return { ...p, lf: [-3 - (k % 2) * 2 * a, k % 4 === 1 ? -3 * a : 0], rf: [3 + (k % 2) * 2 * a, k % 4 === 3 ? -3 * a : 0], face: 'calm' };
};

/** ランニングマン */
const running: Dance = (t, a) => {
  const p = (t * 2) % 1;
  const s = snap(p);
  const h = hop(t * 4);
  return {
    hip: [0, -10 - h * 2 * a], sh: [-2 * a, -10],
    l: [-3 - s * 5 * a, 2 - Math.max(0, s) * 6 * a], r: [2 + s * 5 * a, 2 - Math.max(0, -s) * 6 * a],
    lf: s > 0 ? [-6 * a - 1, -7 * a * h] : [5 * a - 3, 0], rf: s > 0 ? [7 * a, -1] : [-4 * a, -7 * a * h], face: a > 0.8 ? 'joy' : 'happy',
  };
};

/** 両腕を広げて回転し、最後に決めポーズ */
const spin: Dance = (t, a) => {
  if (a < 0.7) {
    const s = sin(t * 2);
    return { hip: [s * 2, -10 - hop(t * 4)], l: [-3, 4 - s * 3], r: [3, 4 + s * 3], lf: [-4, 0], rf: [4, 0], face: 'calm' };
  }
  if (t >= 0.75) return { hip: [2, -9], sh: [2, -9], head: [2, -6], l: [-8, 8], r: [9, -10], lf: [-9, 0], rf: [5, 0], rk: -1, face: 'joy' };
  const q = Math.floor(t * 16) % 4;
  const wide: [number, number] = q % 2 ? [-7, 4] : [-11, 1];
  return {
    back: q === 1 || q === 2, flip: q === 1 || q === 3 ? q === 3 : false,
    hip: [0, -11 - (q % 2)], l: wide, r: [-wide[0], wide[1]], lf: [-1, 0], rf: [2, q % 2 ? -4 : -3], face: 'happy',
  };
};

/** CAST と同じ順 */
export const DANCES: readonly Dance[] = [player, disco, wave, twist, pump, robot, running, spin];

export const DANCE_STEPS = 16;
export const AMPS = [0.35, 0.7, 1] as const;

/** 仕事中の姿勢。順番は WORK の定数に対応する */
export const WORK = { typeA: 0, typeB: 1, mouse: 2, think: 3, sip: 4, blink: 5, look: 6 } as const;

export function workPoses(back: boolean): Pose[] {
  const elbows: Pose = back ? { le: [-1, 6], re: [3, 5] } : { le: [-3, 5], re: [1, 6] };
  const sit: Pose = back
    ? { ...elbows, back, hip: [0, -8], sh: [1, -9], lf: [-1, 0], rf: [5, -1] }
    : { ...elbows, hip: [0, -8], sh: [-1, -9], lf: [-6, 0], rf: [-1, 1] };
  const k = back ? 1 : -1;
  return [
    { ...sit, l: [k * 5 + 1, 5], r: [k * 5, 3] },
    { ...sit, l: [k * 5 + 1, 3], r: [k * 5, 5] },
    { ...sit, l: [k * 5 + 1, 4], r: [k * 3 + 3, 6] },
    { ...sit, l: [k * 5 + 1, 5], r: back ? [3, -1] : [-4, -1], re: back ? [5, 4] : [3, 5], head: [k, -5] },
    { ...sit, l: [k * 5 + 1, 5], r: back ? [4, -1] : [-4, -2], re: back ? [6, 4] : [4, 4], item: 'mug', face: 'blink' },
    { ...sit, l: [k * 5 + 1, 5], r: [k * 5, 5], face: 'blink' },
    { ...sit, l: [k * 5 + 1, 5], r: [k * 5, 4], head: [k * 2, -5] },
  ];
}

/** 見つかった瞬間。踊りかけのまま固まる */
export const FROZEN: readonly Pose[] = [0, 1].map((i) => ({
  hip: [2, -11], sh: [-2, -10], head: [i, -6], l: [-8, -10], r: [9, -7 + i], re: [7, 0], lf: [-3, 0], rf: [8, -7], rk: -1, face: 'panic',
}));

/** 机に突っ伏す */
export const SLUMP: readonly Pose[] = [0, 1].map((i) => ({
  hip: [1, -8], sh: [-5, -4 - i], head: [-4, 1], l: [-7, 4], r: [-9, 6], re: [2, 6], legs: false, face: 'blink',
}));

/** 背中向きの席での突っ伏し */
export const SLUMP_BACK: readonly Pose[] = [0, 1].map((i) => ({
  back: true, hip: [-1, -8], sh: [4, -5 - i], head: [4, 0], l: [9, 3], r: [6, 3], legs: false,
}));

const walk = (back: boolean): Pose[] =>
  Array.from({ length: 8 }, (_, i) => {
    const s = sin(i / 8);
    const c = Math.cos((i / 8) * TAU);
    const k = back ? 1 : -1;
    return {
      back, hip: [0, -11 - Math.abs(c)], sh: [k, -10],
      l: [k * s * 5 - 2, 9], r: [-k * s * 5 + 2, 9],
      lf: [-2 - k * s * 5, -Math.max(0, -c) * 3], rf: [2 + k * s * 5, -Math.max(0, c) * 3], lk: -k, rk: -k,
    } satisfies Pose;
  });

/** 席へ戻る高速移動。前のめりで腕を後ろに流す。前半が正面（左下向き）、後半が背中（右上向き） */
export const DASH: readonly Pose[] = [false, true].flatMap((back) =>
  [0, 1, 2, 3].map((i): Pose => {
    const k = back ? 1 : -1;
    const s = [1, 0.2, -1, -0.2][i]!;
    return {
      back, hip: [k * 2, -10], sh: [k * 5, -7], head: [k * 3, -5],
      l: [-k * 9, 1 + (i % 2)], r: [-k * 10, -1 - (i % 2)],
      lf: [s * 9, s * k > 0 ? -1 : -5], rf: [-s * 9, s * k > 0 ? -5 : -1], lk: -k, rk: -k, face: 'panic',
    };
  }),
);

const bossSit: Pose = { hip: [0, -8], sh: [-1, -10], lf: [-6, 0], rf: [-1, 1] };
/** 上司のコマ。範囲は BOSS_FRAMES を参照 */
export const BOSS_POSES: readonly Pose[] = [
  { ...bossSit, l: [-6, 5], r: [-5, 4], item: 'pen' },
  { ...bossSit, l: [-6, 5], r: [-4, 5], item: 'pen' },
  { ...bossSit, l: [-5, 3], r: [-7, 2], item: 'paper' },
  { ...bossSit, l: [-5, 5], r: [-5, 5], face: 'blink' },
  { hip: [0, -10], l: [-4, 7], r: [4, 7] },
  { hip: [0, -11], l: [-2, 10], r: [2, 10] },
  ...walk(false),
  ...walk(true),
  // 激怒。拳を震わせる2コマと、指を突きつける2コマ
  { hip: [0, -11], sh: [0, -11], l: [-6, 7], le: [-6, 3], r: [6, -8], re: [7, 0], lf: [-5, 0], rf: [5, 0], rk: -1, face: 'angry' },
  { hip: [0, -11], sh: [0, -10], l: [-6, 7], le: [-6, 3], r: [5, -9], re: [7, 0], lf: [-5, 0], rf: [5, 0], rk: -1, face: 'angry' },
  { hip: [-1, -11], sh: [-2, -10], l: [-13, 1], r: [4, 6], re: [6, 3], lf: [-7, 0], rf: [4, 0], rk: -1, face: 'angry' },
  { hip: [-1, -11], sh: [-2, -11], l: [-13, 0], r: [4, 6], re: [6, 3], lf: [-7, 0], rf: [4, 0], rk: -1, face: 'angry' },
];
export const BOSS_FRAMES = { write: 0, read: 2, blink: 3, rise: 4, stand: 5, front: 6, back: 14, rage: 22 } as const;
