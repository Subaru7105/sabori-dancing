/** 画面の隅に出す廊下。部屋を出た上司がどこにいるかを、横から眺める */
import type { ThemeId } from '../../config/themes';
import type { StageSource, StageView } from '../contracts';
import { BOSS, drawPerson, FOOT_X, FOOT_Y, FRAME_H, FRAME_W, TEACHER } from './people';
import { dark, INK, light, packFrames, Px } from './pixel';
import { BOSS_FRAMES, BOSS_POSES } from './poses';

export const HALL_WIDTH = 120;
export const HALL_HEIGHT = 64;
const FLOOR_Y = 59;
const DOOR_X = 88;
/** 廊下の端の外と、ドアの前 */
export const HALL_FAR = -16;
export const HALL_DOOR = 98;
/** 立ち去る速さ（1秒あたりのドット数） */
const LEAVE_SPEED = 52;

export interface Walker {
  x: number;
  visible: boolean;
  pose: 'leaving' | 'coming' | 'atDoor';
  doorOpen: boolean;
}

/** 前の位置と経過時間から、廊下の様子を決める */
export function walk(v: StageView, x: number, dt: number): Walker {
  if (v.boss === 'leaving') {
    const doorOpen = v.progress > 0.5 && v.progress < 0.94;
    if (v.progress < 0.8) return { x: HALL_DOOR, visible: false, pose: 'leaving', doorOpen };
    return { x: x - LEAVE_SPEED * dt, visible: true, pose: 'leaving', doorOpen };
  }
  if (v.boss === 'out' && !v.atDoor && v.closeness === null) {
    const next = Math.max(HALL_FAR, x - LEAVE_SPEED * dt);
    return { x: next, visible: next > HALL_FAR, pose: 'leaving', doorOpen: false };
  }
  if (v.boss === 'out') {
    // 1歩目の足音と同時に端から顔を出し、近づくほど早足になる
    const k = v.atDoor ? 1 : (v.closeness ?? 0) ** 1.25;
    return { x: HALL_FAR + 12 + (HALL_DOOR - HALL_FAR - 12) * k, visible: true, pose: v.atDoor ? 'atDoor' : v.retreating ? 'leaving' : 'coming', doorOpen: false };
  }
  const doorOpen = v.boss === 'caught' || (v.boss === 'entering' && v.progress < 0.4);
  return { x: HALL_DOOR, visible: false, pose: 'atDoor', doorOpen };
}

function scenery(theme: ThemeId, open: boolean): Px {
  const p = new Px(HALL_WIDTH, HALL_HEIGHT);
  const school = theme === 'classroom';
  const wall = school ? 0xf1ead4 : 0xf0d8b0;
  const low = school ? 0x9cc0a0 : 0xd9a36e;
  const ground = school ? 0xc9a878 : 0xa8505a;
  p.rect(0, 0, HALL_WIDTH, 50, wall);
  p.rect(0, 0, HALL_WIDTH, 3, dark(wall, 0.2));
  p.rect(0, 34, HALL_WIDTH, 16, low);
  p.rect(0, 33, HALL_WIDTH, 1, light(low, 0.6));
  p.rect(0, 48, HALL_WIDTH, 2, dark(low, 0.35));
  p.rect(0, 50, HALL_WIDTH, 14, ground);
  p.rect(0, 50, HALL_WIDTH, 1, dark(ground, 0.3));
  for (let x = 4; x < HALL_WIDTH; x += 16) p.rect(x, 56, 9, 1, light(ground, 0.25));
  // 窓。教室は大きく、オフィスは小さめ
  for (const x of school ? [6, 32, 58] : [8, 50]) {
    const w = school ? 20 : 16;
    p.rect(x - 1, 8, w + 2, 20, INK);
    p.rect(x, 9, w, 18, 0x9bd8ee);
    p.rect(x, 21, w, 6, 0xcdeef4);
    p.rect(x + w / 2 - 1, 9, 2, 18, 0xfdf3df);
    p.rect(x, 17, w, 1, 0xfdf3df);
  }
  if (!school) {
    // 観葉植物
    p.disc(38, 26, 7, 8, 0x58a34b);
    p.disc(36, 23, 3, 3, light(0x58a34b, 0.35));
    p.rect(37, 33, 2, 8, 0x8a5636);
    p.rect(34, 41, 8, 9, 0xd2703f);
  }
  // 部屋のドアと札
  p.rect(DOOR_X - 2, 6, 28, 44, INK);
  p.rect(DOOR_X - 1, 7, 26, 43, 0xfdf3df);
  p.rect(DOOR_X + 1, 9, 22, 41, open ? 0xffe9a6 : school ? 0xd9a05f : 0xb4552f);
  if (open) p.rect(DOOR_X + 1, 9, 5, 41, dark(0xb4552f, 0.2));
  else {
    p.rect(DOOR_X + 5, 13, 14, 14, INK);
    p.rect(DOOR_X + 6, 14, 12, 12, 0xffe9a6);
    p.rect(DOOR_X + 4, 31, 2, 4, 0xffd34e);
  }
  return p;
}

/** 上司の歩く絵は作るのに少し時間がかかるため、舞台ごとに一度だけ作る */
const sheets = new Map<ThemeId, { boss: HTMLCanvasElement; halls: HTMLCanvasElement[] }>();
function sheet(theme: ThemeId) {
  let s = sheets.get(theme);
  if (!s) {
    const look = theme === 'classroom' ? TEACHER : BOSS;
    s = {
      boss: packFrames(BOSS_POSES.map((p) => drawPerson(look, p)), BOSS_POSES.length),
      halls: [scenery(theme, false).canvas(), scenery(theme, true).canvas()],
    };
    sheets.set(theme, s);
  }
  return s;
}

/** 戻り値を呼ぶと止まる */
export function createHallway(canvas: HTMLCanvasElement, source: StageSource, theme: ThemeId): () => void {
  const ctx = canvas.getContext('2d')!;
  const { boss, halls } = sheet(theme);
  let x = HALL_DOOR;
  let last = performance.now();
  let raf = 0;
  const draw = (now: number) => {
    raf = requestAnimationFrame(draw);
    const v = source.view();
    const w = walk(v, x, v.paused ? 0 : Math.min(0.1, Math.max(0, now - last) / 1000));
    last = now;
    x = w.x;
    ctx.drawImage(halls[w.doorOpen ? 1 : 0]!, 0, 0);
    if (!w.visible) return;
    const step = Math.floor((((x % 24) + 24) % 24) / 3);
    const frame = w.pose === 'atDoor' ? BOSS_FRAMES.back : BOSS_FRAMES.front + (w.pose === 'coming' ? step : 7 - step);
    ctx.save();
    ctx.translate(Math.round(x), FLOOR_Y);
    // 歩く絵は左向きなので、戻ってくるときは裏返す
    if (w.pose === 'coming') ctx.scale(-1, 1);
    ctx.drawImage(boss, frame * FRAME_W, 0, FRAME_W, FRAME_H, -FOOT_X, -FOOT_Y, FRAME_W, FRAME_H);
    ctx.restore();
  };
  draw(last);
  return () => cancelAnimationFrame(raf);
}
