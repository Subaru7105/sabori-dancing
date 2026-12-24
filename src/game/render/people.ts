/** 社員と上司の見た目。姿勢の数値から1コマずつ描く */
import { dark, INK, light, mix, Px } from './pixel';
import type { Vec } from './pixel';

export const FRAME_W = 64;
export const FRAME_H = 72;
export const FOOT_X = 32;
export const FOOT_Y = 62;

export type Face = 'calm' | 'blink' | 'happy' | 'joy' | 'shy' | 'panic' | 'angry' | 'down';

export interface Pose {
  /** 背中向き（右上を向く）。省略時は左下を向く */
  back?: boolean;
  flip?: boolean;
  /** 足元からの腰の位置 */
  hip?: Vec;
  /** 腰から肩の中心 */
  sh?: Vec;
  /** 肩から頭の中心 */
  head?: Vec;
  /** 肩関節から手。l は画面左、r は画面右 */
  l?: Vec;
  r?: Vec;
  /** 肘を曲げる向き。座標を渡すと肘の位置そのもの */
  le?: number | Vec;
  re?: number | Vec;
  lf?: Vec;
  rf?: Vec;
  /** 膝の向き。1 で画面左（正面の進行方向） */
  lk?: number;
  rk?: number;
  face?: Face;
  legs?: boolean;
  item?: 'mug' | 'pen' | 'paper';
}

export interface Look {
  skin: number;
  hair: number;
  /** 頭の列 -7..7 ごとの、髪の下端。正面と背面 */
  front: string;
  rear: string;
  shirt: number;
  sleeve?: number;
  pants: number;
  shoes: number;
  /** 胴の幅の増分と、足の長さの増分 */
  wide?: number;
  tall?: number;
  skirt?: boolean;
  bare?: boolean;
  extras: readonly Extra[];
  accent?: number;
}
type Extra = 'hood' | 'tie' | 'suit' | 'glasses' | 'shades' | 'headphones' | 'bun' | 'pony' | 'afro' | 'moustache' | 'suspenders' | 'vest' | 'stripes' | 'cardigan' | 'spiky' | 'bald' | 'slick' | 'beard' | 'bow' | 'lips' | 'brows' | 'long';

// 髪の下端は 1文字=1列。'0'=-8 … 'd'=5（16進）。'.' は髪なし
const DOME = [-2, -5, -6, -7, -7, -8, -8, -8, -8, -8, -7, -7, -6, -5, -2];

export const CAST: readonly Look[] = [
  // 0 主人公: 真っ赤なパーカー
  { skin: 0xf9cfa4, hair: 0x4a2f38, front: '776556456545789', rear: 'aabbccccbba9875', shirt: 0xf0353c, pants: 0x3f5f9e, shoes: 0xfdf6ea, extras: ['hood', 'spiky'] },
  // 1 アフロのディスコ好き
  { skin: 0xa9683f, hair: 0x40272a, front: '665444444445899', rear: 'bbbbbbbbbbb9877', shirt: 0xffb524, pants: 0x7c4530, shoes: 0xfff1d8, extras: ['afro', 'shades', 'stripes'], accent: 0xf4701f },
  // 2 金髪ポニーテール
  { skin: 0xffd9b5, hair: 0xf7b93e, front: '987654455556899', rear: 'aabbccccba98764', shirt: 0x35b79e, pants: 0xfff0d6, shoes: 0xe35d5b, skirt: true, bare: true, extras: ['pony', 'lips'], accent: 0xef5a7a },
  // 3 気弱なメガネ
  { skin: 0xf6d1ae, hair: 0x9a5b34, front: '877776666667888', rear: 'aabbbbbbba98764', shirt: 0x86b2d8, sleeve: 0xfaf3e6, pants: 0x7a6a58, shoes: 0x5b3a2e, wide: -1, extras: ['vest', 'glasses'] },
  // 4 恰幅のいい口ひげ
  { skin: 0xf2b88c, hair: 0x6d4230, front: '.............9a', rear: '99aaaaaaaa98764', shirt: 0xfffaf0, pants: 0x47618a, shoes: 0x3d2a2e, wide: 3, extras: ['bald', 'moustache', 'suspenders'], accent: 0x2f9e6b },
  // 5 紫髪にヘッドホン
  { skin: 0xffdfc6, hair: 0x9a5fd0, front: 'dcb975566457bcd', rear: 'ddddddddddca875', shirt: 0x3c3a4e, pants: 0x2f2c3c, shoes: 0xff7ab0, wide: -1, extras: ['headphones', 'hood', 'long'], accent: 0x44e0d0 },
  // 6 お団子の才女
  { skin: 0xd99a6c, hair: 0x2f2434, front: '765444456788999', rear: 'aabbbbbbba98764', shirt: 0x8f5bb0, pants: 0x5b3b78, shoes: 0x2f2434, skirt: true, extras: ['bun', 'glasses', 'suit', 'lips'], accent: 0xffd35a },
  // 7 白髪のベテラン
  { skin: 0xf4c9a2, hair: 0xe9e4dc, front: '876433333347aab', rear: 'bbbbbbbbbb98764', shirt: 0x7e9a4a, sleeve: 0x7e9a4a, pants: 0x8a5f3d, shoes: 0x4a2c22, tall: 1, extras: ['beard', 'cardigan', 'bow'], accent: 0xd9483b },
];

export const BOSS: Look = {
  skin: 0xeeb083, hair: 0x2b2533, front: '876433333334899', rear: 'aabbbbbbba98764', shirt: 0x34456e, pants: 0x2a3658, shoes: 0x241a22,
  wide: 4, tall: 3, extras: ['slick', 'suit', 'tie', 'moustache', 'brows'], accent: 0xd62f38,
};

const NAVY = 0x3a4a78;
const SLACKS = 0x5f6782;
const TIGHTS = 0x3a3548;
/** 教室の顔ぶれ。席と踊りは CAST の同じ番号と共通 */
export const STUDENTS: readonly Look[] = [
  // 0 主人公: 白シャツに真っ赤なニットベスト
  { skin: 0xf9cfa4, hair: 0x4a2f38, front: '776556456545789', rear: 'aabbccccbba9875', shirt: 0xf0353c, sleeve: 0xfff8ec, pants: NAVY, shoes: 0xfdf6ea, extras: ['vest', 'spiky'] },
  // 1 アフロの人気者。シャツ姿
  { skin: 0xa9683f, hair: 0x40272a, front: '665444444445899', rear: 'bbbbbbbbbbb9877', shirt: 0xfff4dc, pants: NAVY, shoes: 0xfff1d8, extras: ['afro', 'tie'], accent: 0xf4701f },
  // 2 金髪ポニーテール。クリーム色のカーディガン
  { skin: 0xffd9b5, hair: 0xf7b93e, front: '987654455556899', rear: 'aabbccccba98764', shirt: 0xf6dfa8, pants: TIGHTS, shoes: 0x5b3a2e, skirt: true, extras: ['pony', 'lips', 'bow'], accent: 0xef5a7a },
  // 3 気弱なメガネ
  { skin: 0xf6d1ae, hair: 0x9a5b34, front: '877776666667888', rear: 'aabbbbbbba98764', shirt: 0x86b2d8, sleeve: 0xfaf3e6, pants: SLACKS, shoes: 0x5b3a2e, wide: -1, extras: ['vest', 'glasses'] },
  // 4 柔道部。ボタンを留めた学ラン
  { skin: 0xf2b88c, hair: 0x33262e, front: '655444444445677', rear: '99aaaaaaaa98764', shirt: 0x34395a, pants: 0x34395a, shoes: 0x3d2a2e, wide: 3, extras: ['brows'] },
  // 5 紫髪にヘッドホン
  { skin: 0xffdfc6, hair: 0x9a5fd0, front: 'dcb975566457bcd', rear: 'ddddddddddca875', shirt: NAVY, pants: TIGHTS, shoes: 0xff7ab0, wide: -1, skirt: true, extras: ['headphones', 'long', 'bow'], accent: 0x44e0d0 },
  // 6 お団子の学級委員
  { skin: 0xd99a6c, hair: 0x2f2434, front: '765444456788999', rear: 'aabbbbbbba98764', shirt: NAVY, pants: TIGHTS, shoes: 0x2f2434, skirt: true, extras: ['bun', 'glasses', 'suit', 'lips'], accent: 0xffd35a },
  // 7 いつも寝ている銀髪
  { skin: 0xf4c9a2, hair: 0xcfd3dc, front: '988765443345788', rear: 'bbbbbbbbbb98764', shirt: NAVY, pants: SLACKS, shoes: 0x4a2c22, tall: 1, extras: ['suit', 'tie'], accent: 0xd9483b },
];

/** 教室の見張り役。茶色のスーツにメガネ */
export const TEACHER: Look = {
  skin: 0xe9b088, hair: 0x4a3a3c, front: '876433333334899', rear: 'aabbbbbbba98764', shirt: 0x8a6242, pants: 0x5f4634, shoes: 0x2f2024,
  wide: 4, tall: 3, extras: ['slick', 'suit', 'tie', 'glasses', 'brows'], accent: 0x2f9e6b,
};

const layer = () => new Px(FRAME_W, FRAME_H, FOOT_X, FOOT_Y);

function limb(px: Px, a: Vec, k: Vec, b: Vec, w: number, c: number, edge = dark(c, 0.55)): void {
  const p = layer();
  const s = dark(c, 0.22);
  const seg = (u: Vec, v: Vec) => {
    const n = Math.max(1, Math.ceil(Math.hypot(v[0] - u[0], v[1] - u[1]) * 1.5));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(u[0] + ((v[0] - u[0]) * i) / n - w / 2);
      const y = Math.round(u[1] + ((v[1] - u[1]) * i) / n - w / 2);
      for (let q = 0; q < w; q++) for (let r = 0; r < w; r++) {
        if (w > 3 && (q === 0 || q === w - 1) && (r === 0 || r === w - 1)) continue;
        const shaded = q === w - 1;
        if (!shaded || p.get(x + q, y + r) < 0) p.set(x + q, y + r, shaded ? s : c);
      }
    }
  };
  seg(a, k);
  seg(k, b);
  px.stamp(p, 0, 0, edge);
}

function joint(a: Vec, b: Vec, len: number, bend: number): Vec {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.max(0.01, Math.hypot(dx, dy));
  // 曲げすぎると肘や膝が翼のように張り出すため、上限を設ける
  const h = Math.min(3.6, Math.sqrt(Math.max(0, len * len - (d / 2) ** 2)));
  return [(a[0] + b[0]) / 2 + (-dy / d) * h * bend, (a[1] + b[1]) / 2 + (dx / d) * h * bend];
}

const reach = (a: Vec, b: Vec, max: number): Vec => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return d <= max ? b : [a[0] + ((b[0] - a[0]) * max) / d, a[1] + ((b[1] - a[1]) * max) / d];
};

function drawHead(px: Px, cx: number, cy: number, look: Look, back: boolean, face: Face): void {
  const has = (e: Extra) => look.extras.includes(e);
  const p = layer();
  const x0 = Math.round(cx);
  const y0 = Math.round(cy);
  const put = (u: number, v: number, c: number) => p.set(x0 + u, y0 + v, c);
  const { skin, hair } = look;
  const skinD = dark(skin, 0.2);
  const HALF = [3, 5, 6, 6, 6, 6, 6, 6, 6, 6, 5, 3];
  HALF.forEach((h, j) => {
    for (let u = -h; u <= h; u++) put(u, j - 6, (back ? u < 5 : u >= 5) || j > 10 ? skinD : u < -3 && j < 9 ? light(skin, 0.18) : skin);
  });
  const hairD = dark(hair, 0.3);
  const hairL = light(hair, 0.28);

  if (has('pony')) {
    const s = back ? -1 : 1;
    for (let v = -5; v < 7; v++) for (let q = 0; q < (v < -2 || v > 4 ? 3 : 4); q++) put(s * (7 + q) + (v > 3 ? -s : 0), v, q > 1 ? hairD : hair);
    put(s * 7, -4, look.accent!);
    put(s * 7, -3, look.accent!);
  }
  if (has('bun')) {
    for (let v = -13; v < -7; v++) for (let q = -3; q <= 3; q++) if (Math.abs(q) + Math.abs(v + 10) < 5) put(q + (back ? -1 : 2), v, q > 1 ? hairD : q < -1 && v < -10 ? hairL : hair);
  }

  if (!back) {
    const eye = 0x33202c;
    if (face === 'blink' || face === 'shy') [-5, -4, 0, 1].forEach((u) => put(u, 1, eye));
    else if (face === 'happy' || face === 'joy') [[-5, 1], [-4, 0], [-3, 1], [0, 1], [1, 0], [2, 1]].forEach(([u, v]) => put(u!, v!, eye));
    else if (face === 'panic') {
      [-5, 0].forEach((u) => {
        for (let q = 0; q < 3; q++) for (let r = -1; r < 2; r++) put(u + q, r, 0xffffff);
        put(u + 1, 0, eye);
      });
    } else if (face === 'angry') {
      [[-5, 0], [-4, 0], [-4, 1], [0, 1], [1, 0], [0, 0]].forEach(([u, v]) => put(u!, v!, eye));
      [[-5, 0], [1, 1]].forEach(([u, v]) => put(u!, v!, 0xffffff));
    } else [-4, 1].forEach((u) => { put(u, 0, eye); put(u, 1, eye); });

    if (face !== 'angry') { put(-6, 2, mix(skin, 0xf2606a, 0.35)); put(-5, 2, mix(skin, 0xf2606a, 0.35)); put(2, 2, mix(skin, 0xf2606a, 0.4)); put(3, 2, mix(skin, 0xf2606a, 0.4)); }
    const m = has('lips') ? 0xd6404e : 0x8c3b3a;
    if (face === 'joy') { [-3, -2, -1, 0].forEach((u) => put(u, 3, 0x7a2430)); [-2, -1].forEach((u) => put(u, 4, 0xf0707a)); }
    else if (face === 'happy') { put(-3, 3, m); put(-2, 4, m); put(-1, 4, m); put(0, 3, m); }
    else if (face === 'panic') { [-3, -2, -1, 0].forEach((u) => { put(u, 3, u % 2 ? 0x7a2430 : 0xffffff); put(u, 4, 0x7a2430); }); }
    else if (face === 'angry') { [-3, -2, -1, 0, 1].forEach((u) => { put(u, 3, 0x6a1a24); put(u, 4, u % 2 ? 0xffffff : 0x6a1a24); }); }
    else { put(-2, 3, m); put(-1, 3, m); }
    // 耳
    put(5, 0, skinD); put(5, 1, skinD); put(4, 0, dark(skin, 0.3));
  } else {
    put(3, 0, skin); put(3, 1, skin); put(4, 1, dark(skin, 0.35));
  }

  const bottoms = back ? look.rear : look.front;
  const spike = has('spiky') ? [0, -1, 0, -1, -2, 0, -1, -2, 0, -1, -2, 0, -1, 0, 0] : null;
  for (let i = 0; i < 15; i++) {
    const code = bottoms[i]!;
    if (code === '.') continue;
    const u = i - 7;
    const end = parseInt(code, 16) - 8;
    const puff = has('afro') ? (Math.abs(u) > 5 ? -1 : Math.abs(u) > 3 ? -2 : -3) : 0;
    for (let v = (has('bald') ? 0 : DOME[i]! + puff + (spike ? spike[back ? 14 - i : i]! : 0)); v <= end; v++) {
      const top = DOME[i]! + puff;
      const c = v === end || u > 4 ? hairD : (v - top === 2 || v - top === 1) && u > -6 && u < 1 && (!has('afro') || (u + v) % 2 === 0) ? hairL : hair;
      put(u, v, c);
    }
  }
  if (has('bald')) { [-3, -2].forEach((u) => put(u, -4, 0xfff4e0)); put(-4, -3, 0xfff4e0); if (back) for (let u = -6; u < 4; u++) put(u, 0, hair); }
  if (has('afro')) for (let v = -7; v < 2; v++) {
    const w = v < -6 || v > 0 ? 1 : 2;
    for (let q = 1; q <= w; q++) { put(-7 - q, v, q === w ? hair : hair); put(7 + q, v, hairD); }
  }
  if (has('slick')) { for (let u = -4; u < 5; u++) if (u % 2) put(u, -6, hairL); if (!back) { put(5, -1, 0x9a94a0); put(6, -1, 0x9a94a0); put(5, -2, 0x9a94a0); } }
  if (has('moustache') && !back) { [-4, -3, -2, -1, 0, 1].forEach((u) => put(u, 2, hair)); put(-5, 3, hair); put(2, 3, hair); }
  if (has('brows') && !back) { const a = face === 'angry'; [[-6, a ? -3 : -2], [-5, a ? -2 : -2], [-4, a ? -1 : -2], [0, a ? -1 : -2], [1, a ? -2 : -2], [2, a ? -3 : -2]].forEach(([u, v]) => put(u!, v!, hair)); }
  if (has('beard') && !back) { for (let u = -5; u < 5; u++) for (let v = 4; v < 7 - Math.abs(u) / 3; v++) put(u, v, v > 5 ? hairD : hair); [-3, -2, 0, 1].forEach((u) => put(u, 2, hair)); }
  if (has('glasses') && !back) {
    [-6, 0].forEach((u) => { for (let q = 0; q < 4; q++) { put(u + q, -1, INK); put(u + q, 2, INK); } for (let r = 0; r < 2; r++) { put(u, r, INK); put(u + 3, r, INK); } put(u + 2, 0, 0xffffff); });
    put(-1, 0, INK); put(4, 0, INK); put(-2, 0, INK);
  }
  if (has('shades') && !back) { for (let u = -6; u < 5; u++) put(u, -1, 0x2a2030); [-6, -5, -4, 0, 1, 2].forEach((u) => { put(u, 0, 0x2a2030); put(u, 1, 0x4a3560); }); put(-5, 0, 0xff8a4a); put(1, 0, 0xff8a4a); }
  if (has('headphones')) {
    const c = look.accent!;
    for (let u = -5; u < 6; u++) put(u, Math.abs(u) > 3 ? -8 : -9, 0xf4f0fa);
    const s = back ? 2 : 4;
    for (let v = -3; v < 3; v++) for (let q = 0; q < 3; q++) put(s + q, v, q === 0 ? light(c, 0.4) : c);
    for (let v = -7; v < -3; v++) put(back ? 5 : 6, v, 0xf4f0fa);
    for (let v = -2; v < 2; v++) put(-7, v, c);
  }
  px.stamp(p, 0, 0, dark(hair, 0.45));
}

export function drawPerson(look: Look, pose: Pose): Px {
  const px = layer();
  const has = (e: Extra) => look.extras.includes(e);
  const back = !!pose.back;
  const wide = look.wide ?? 0;
  const tall = look.tall ?? 0;
  const hip: Vec = pose.hip ? [pose.hip[0], pose.hip[1] - (pose.legs === false ? 0 : tall)] : [0, -11 - tall];
  const so = pose.sh ?? [0, -10];
  const sh: Vec = [hip[0] + so[0], hip[1] + so[1]];
  const ho = pose.head ?? [0, -6];
  const half = 5 + wide / 2;
  const sleeve = look.sleeve ?? look.shirt;
  const legC = look.bare ? look.skin : look.pants;

  if (pose.legs !== false) {
    const leg = (side: number, foot: Vec, knee: number) => {
      const a: Vec = [hip[0] + side * (2.4 + wide / 4), hip[1]];
      const f: Vec = [foot[0] + (side * wide) / 4, foot[1] - 2];
      const e = reach(a, f, 14);
      limb(px, a, joint(a, e, 5 + tall / 2, knee), e, 4, legC);
      const s = layer();
      const fx = Math.round(e[0]);
      const fy = Math.round(e[1]);
      for (let i = -3; i < 3; i++) for (let j = 0; j < 3; j++) if (!(j === 0 && (back ? i > 1 : i < -1))) s.set(fx + i + (back ? 1 : 0), fy + j - 1, j === 2 ? dark(look.shoes, 0.3) : look.shoes);
      px.stamp(s, 0, 0, dark(look.shoes, 0.6));
    };
    leg(-1, pose.lf ?? [-3, 0], pose.lk ?? 1);
    leg(1, pose.rf ?? [3, 0], pose.rk ?? 1);
  }

  const arm = (side: number, hand: Vec, bend?: number | Vec) => {
    const a: Vec = [sh[0] + side * (half - 0.5), sh[1] + 2];
    const e = reach(a, [a[0] + hand[0], a[1] + hand[1]], 13);
    // 省略時は肘を外側か下へ向ける
    const natural = Math.abs(hand[0]) > Math.abs(hand[1]) ? Math.sign(hand[0]) : -Math.sign(hand[1]) * side;
    const k: Vec = typeof bend === 'object' ? [a[0] + bend[0], a[1] + bend[1]] : joint(a, e, 6.4, bend ?? natural);
    const w = wide > 2 ? 4 : 3;
    limb(px, a, k, e, w, side < 0 && !back ? dark(sleeve, 0.1) : sleeve);
    const h = layer();
    h.rect(Math.round(e[0] - 1.5), Math.round(e[1] - 1.5), 3, 3, look.skin);
    h.set(Math.round(e[0] - 1.5) + 2, Math.round(e[1] - 1.5) + 2, dark(look.skin, 0.25));
    px.stamp(h, 0, 0, dark(look.skin, 0.5));
    if (pose.item && side > 0) {
      const t = layer();
      const x = Math.round(e[0]);
      const y = Math.round(e[1]);
      if (pose.item === 'mug') { t.rect(x - 4, y - 4, 4, 5, 0xffffff); t.rect(x - 4, y - 2, 4, 1, 0xe0564f); }
      else if (pose.item === 'pen') t.line([x - 3, y + 3], [x + 1, y - 3], 0xf2c14e);
      else { t.rect(x - 8, y - 5, 9, 9, 0xfffdf5); t.rect(x - 6, y - 3, 5, 1, 0x9c98a8); t.rect(x - 6, y - 1, 4, 1, 0x9c98a8); t.rect(x - 6, y + 1, 5, 1, 0x9c98a8); }
      px.stamp(t, 0, 0, INK);
    }
  };

  const torso = () => {
    const p = layer();
    const len = Math.max(4, Math.round(hip[1] - sh[1]) + 2);
    const s0 = Math.round(sh[1]);
    const main = look.shirt;
    const n = Math.round(half * 2);
    for (let j = 0; j < len; j++) {
      const t = j / len;
      const inset = j === 0 ? 1 : 0;
      const l = Math.round(sh[0] + (hip[0] - sh[0]) * t - half) + inset;
      const w = n - inset * 2;
      const mid = l + Math.floor(w * (back ? 0.62 : 0.36));
      for (let i = 0; i < w; i++) {
        let c = i >= w - 3 ? dark(main, 0.22) : i === 0 ? light(main, 0.25) : main;
        const d = l + i - mid;
        if (has('stripes') && j % 4 === 2) c = look.accent!;
        if (has('vest') && (j < 1 || (!back && Math.abs(d) < 3 - j / 2))) c = 0xfaf3e6;
        if (!back) {
          if (has('suit') || has('tie')) {
            const v = 3 - j * 0.4;
            if (Math.abs(d) < v) c = 0xfffaf0;
            else if (Math.abs(d) < v + 1) c = dark(main, 0.4);
            if (has('tie') && d === 0 && j < 9) c = look.accent!;
            if (has('tie') && Math.abs(d) < 2 && j > 3 && j < 8) c = look.accent!;
            if (!has('tie') && d === 0 && j === 7) c = look.accent!;
          }
          if (has('cardigan')) { if (Math.abs(d) < 2) c = 0xfdf3dd; if (d === 2 && j % 3 === 1) c = 0xf4d36a; }
          if (has('bow') && j < 2 && Math.abs(d) < 3) c = look.accent!;
          if (has('hood')) { if (j === 0) c = dark(main, 0.35); if ((d === -1 || d === 2) && j > 0 && j < 4) c = 0xfff4e4; if (j > len - 5 && j < len - 1 && d > -2 && d < 4) c = dark(main, 0.18); }
        } else if (has('hood') && j < 5 && Math.abs(d + 1) < 5 - j / 2) c = j === 4 ? dark(main, 0.4) : dark(main, 0.15);
        if (has('suspenders') && (d === -2 || d === 3)) c = look.accent!;
        if (j >= len - 2 && !look.skirt) c = j === len - 2 && !has('hood') ? dark(look.pants, 0.4) : has('hood') ? dark(main, 0.3) : look.pants;
        p.set(l + i, s0 + j, c);
      }
    }
    if (look.skirt) {
      const y0 = Math.round(hip[1]);
      for (let j = 0; j < 6; j++) for (let i = -5 - (j >> 1); i <= 4 + (j >> 1); i++) p.set(hip[0] + i, y0 + j, i > 2 ? dark(look.pants, 0.22) : j === 5 ? dark(look.pants, 0.15) : look.pants);
    }
    px.stamp(p, 0, 0, dark(look.shirt, 0.5));
  };

  const l = pose.l ?? [-2, 10];
  const r = pose.r ?? [2, 10];
  const headAt: Vec = [sh[0] + ho[0] + (back ? 1 : -1), sh[1] + ho[1]];
  // 正面では画面右、背面では画面左の腕が手前に来る
  const farUp = l[1] < -5;
  if (back) {
    arm(1, r, pose.re);
    // 手を体の前に回しているなら、背中越しには見えない
    const hidden = l[0] > 2;
    if (hidden) arm(-1, l, pose.le);
    torso();
    if (!hidden) arm(-1, l, pose.le);
    drawHead(px, headAt[0], headAt[1], look, true, pose.face ?? 'calm');
  } else {
    if (!farUp) arm(-1, l, pose.le);
    torso();
    if (farUp) arm(-1, l, pose.le);
    drawHead(px, headAt[0], headAt[1], look, false, pose.face ?? 'calm');
    arm(1, r, pose.re);
  }
  px.outline();
  return pose.flip ? px.mirrored() : px;
}
