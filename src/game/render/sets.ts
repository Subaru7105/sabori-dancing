/** 舞台ごとの絵の差し替え口。どの絵も、置く場所と大きさは共通 */
import type { ThemeId } from '../../config/themes';
import * as cls from './classroom';
import { can } from './effects';
import * as fur from './furniture';
import { BOSS, CAST, STUDENTS, TEACHER } from './people';
import type { Look, Pose } from './people';
import type { Px } from './pixel';
import * as room from './room';

export interface StageSet {
  cast: readonly Look[];
  boss: Look;
  /** 仕事中の姿勢の持ち物を、舞台に合わせて変える */
  work(pose: Pose): Pose;
  walls(): Px;
  floor(): Px;
  bossDesk(): Px;
  bossChair(): Px;
  desk(seat: number, rear: boolean): Px;
  /** 机の上の画面や教科書。手前の席は SCREEN_WORK + SCREEN_PARTY コマ */
  screen(seat: number, rear: boolean): Px[];
  chair(dir: number): Px;
  shelf(): Px;
  copier(open: boolean): Px;
  cooler(bubble: number): Px;
  sofa(): Px;
  vending(phase: number): Px;
  reception(): Px;
  boxes(): Px;
  /** 暴走した vending から飛び出すもの */
  can(): Px;
}

/** 社員の私物。CAST と同じ順 */
const PROPS: readonly fur.DeskStyle['props'][] = [
  [['mug', 1.75, 0.25, 0xf0353c], ['duck', 0.375, 0.75, 0], ['notes', 1.5, 0.75, 0]],
  [['drink', 1.75, 0.25, 0xffb524], ['figure', 1.625, 0.75, 0xf4701f]],
  [['plant', 1.75, 0.375, 0], ['mug', 0.25, 0.75, 0xff9db0]],
  [['books', 0.375, 0.375, 0x4c78b8], ['papers', 1.75, 0.375, 0]],
  [['drink', 0.25, 0.625, 0xd9483b], ['photo', 1.75, 0.375, 0x2f9e6b]],
  [['figure', 1.75, 0.375, 0x44e0d0], ['drink', 1.75, 0.75, 0x9a5fd0]],
  [['tray', 1.625, 0.625, 0], ['mug', 0.375, 0.75, 0x8f5bb0]],
  [['plant', 1.625, 0.625, 0], ['mug', 0.375, 0.75, 0x7e9a4a]],
];
const STICKERS = [0xf0353c, 0xffb524, 0, 0, 0, 0, 0x8f5bb0, 0x7e9a4a];

export const SETS: Record<ThemeId, StageSet> = {
  office: {
    cast: CAST, boss: BOSS, work: (pose) => pose,
    walls: room.walls, floor: room.floor,
    bossDesk: fur.bossDesk, bossChair: fur.bossChair,
    desk: (i, rear) => fur.desk({ rear, props: PROPS[i]! }),
    screen: (i, rear) =>
      rear ? [fur.monitorBack(STICKERS[i]!)] : Array.from({ length: fur.SCREEN_WORK + fur.SCREEN_PARTY }, (_, f) => fur.monitorFront(f, i)),
    chair: (dir) => fur.chair(dir),
    shelf: fur.bookshelf, copier: fur.copier, cooler: fur.cooler, sofa: fur.sofa, vending: fur.vending, reception: fur.reception, boxes: fur.boxes, can,
  },
  classroom: {
    cast: STUDENTS, boss: TEACHER, work: (pose) => (pose.item === 'mug' ? { ...pose, item: 'pen' } : pose),
    walls: cls.walls, floor: cls.floor,
    bossDesk: cls.teacherDesk, bossChair: cls.teacherChair,
    desk: cls.desk, screen: cls.textbook, chair: cls.chair,
    shelf: cls.lockers, copier: cls.organ, cooler: cls.aquarium, sofa: cls.broomCloset, vending: cls.lunchWagon, reception: cls.cabinet, boxes: cls.vaultingBox, can: cls.milk,
  },
};
