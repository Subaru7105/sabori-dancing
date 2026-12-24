/** 舞台ごとの、絵と配置の差し替え口。上司の席とドア、動く備品の位置は共通 */
import type { ThemeId } from '../../config/themes';
import * as cls from './classroom';
import { can } from './effects';
import * as fur from './furniture';
import { BOSS, CAST, STUDENTS, TEACHER } from './people';
import type { Look, Pose } from './people';
import type { Px } from './pixel';
import { PLAYER_SEAT } from './layout';
import * as room from './room';

export type P3 = readonly [x: number, y: number, z: number];

export interface Seat {
  x: number;
  y: number;
  /** 机の奥側に座り、顔が見える席。そうでなければ背中が見える */
  rear: boolean;
  /** 初めて踊り出すまでの秒数。性格の差になる */
  delay: number;
  /** 動きの大きさの加減 */
  zeal: number;
  aisle: P3;
  /** 全員そろったときの持ち場 */
  club?: P3;
}

/** 動かない家具。w,d は奥行き順を決めるための大きさ */
export interface Fixture {
  key: string;
  draw(): Px;
  at: readonly (readonly [x: number, y: number])[];
  w: number;
  d: number;
}

export interface StageSet {
  /** cast と同じ順。1番以降は、この順に踊りに加わる */
  seats: readonly Seat[];
  fixtures: readonly Fixture[];
  /** 植物の種類と場所 */
  plants: readonly (readonly [kind: number, x: number, y: number])[];
  speakers: readonly (readonly [x: number, y: number])[];
  doorLeaf(frame: number): Px;
  knob(turned: boolean): Px;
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
  copier(open: boolean): Px;
  cooler(bubble: number): Px;
  vending(phase: number): Px;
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

const OFFICE_SEATS: readonly Seat[] = [
  { ...PLAYER_SEAT, rear: true, delay: 0, zeal: 0, aisle: [6.6, 7.1, 0] },
  { x: 4, y: 8, rear: true, delay: 0.1, zeal: 1, aisle: [3.2, 7.3, 0] },
  { x: 6, y: 6, rear: false, delay: 0.25, zeal: 0, aisle: [7.7, 5.7, 0] },
  { x: 4, y: 6, rear: false, delay: 0.6, zeal: -1, aisle: [2.1, 5.5, 0] },
  { x: 6, y: 10.8, rear: false, delay: 0.35, zeal: 2, aisle: [7.9, 9.8, 0], club: [10.4, 7.2, 12] },
  { x: 4, y: 10.8, rear: false, delay: 0.45, zeal: 0, aisle: [3.0, 11.4, 0] },
  { x: 6, y: 3.2, rear: true, delay: 0.15, zeal: 1, aisle: [7.7, 3.1, 0] },
  { x: 4, y: 3.2, rear: true, delay: 0.6, zeal: 0, aisle: [4.7, 2.7, 0], club: [2.5, 0.8, 7] },
];

/** 4列2段。全員が黒板を向く。主人公は手前の段の右寄り */
const CLASS_SEATS: readonly Seat[] = [
  { x: 7.2, y: 8.6, rear: false, delay: 0, zeal: 0, aisle: [6.05, 10.1, 0] },
  { x: 4.9, y: 8.6, rear: false, delay: 0.1, zeal: 1, aisle: [3.9, 10.4, 0] },
  { x: 9.5, y: 8.6, rear: false, delay: 0.25, zeal: 0, aisle: [8.3, 10.3, 0] },
  { x: 7.2, y: 5.4, rear: false, delay: 0.6, zeal: -1, aisle: [6.05, 6.7, 0] },
  { x: 4.9, y: 5.4, rear: false, delay: 0.35, zeal: 2, aisle: [3.75, 6.5, 0], club: [7.2, 7.7, 12] },
  { x: 9.5, y: 5.4, rear: false, delay: 0.45, zeal: 0, aisle: [10.7, 6.6, 0] },
  { x: 2.6, y: 8.6, rear: false, delay: 0.15, zeal: 1, aisle: [1.6, 9, 0] },
  { x: 2.6, y: 5.4, rear: false, delay: 0.6, zeal: 0, aisle: [1.6, 6.6, 0], club: [2.5, 0.8, 7] },
];

const stools = ([[3, [[8.625, 6.5], [8.625, 7.5]]], [1, [[10.875, 6.5], [10.875, 7.5]]], [0, [[9.75, 5.625]]], [2, [[9.75, 8.375]]]] as const).map(
  ([dir, at]): Fixture => ({ key: `stool${dir}`, draw: () => fur.stool(dir), at, w: 0.75, d: 0.75 }),
);

export const SETS: Record<ThemeId, StageSet> = {
  office: {
    cast: CAST, boss: BOSS, work: (pose) => pose,
    seats: OFFICE_SEATS,
    fixtures: [
      { key: 'shelf', draw: fur.bookshelf, at: [[0.125, 2.75]], w: 0.5, d: 1.75 },
      { key: 'sofa', draw: fur.sofa, at: [[0.125, 7.375]], w: 1, d: 2.25 },
      { key: 'reception', draw: fur.reception, at: [[10.5, 1.75]], w: 1.25, d: 2 },
      { key: 'table', draw: fur.meetingTable, at: [[9.375, 6.375]], w: 1.5, d: 2 },
      ...stools,
      { key: 'boxes', draw: fur.boxes, at: [[9.25, 10.625]], w: 1, d: 0.875 },
      { key: 'trash', draw: fur.trash, at: [[7.5, 4.3], [2.5, 9]], w: 0, d: 0 },
    ],
    plants: [[1, 0.65, 0.65], [2, 5.9, 0.45], [0, 0.7, 10.2], [2, 11.5, 5], [0, 11.3, 10], [1, 11.1, 11.4]],
    speakers: [[4.5, 0.125], [0.75, 1.5], [7.9, 11], [1, 11]],
    doorLeaf: room.doorLeaf, knob: room.knob,
    walls: room.walls, floor: room.floor,
    bossDesk: fur.bossDesk, bossChair: fur.bossChair,
    desk: (i, rear) => fur.desk({ rear, props: PROPS[i]! }),
    screen: (i, rear) =>
      rear ? [fur.monitorBack(STICKERS[i]!)] : Array.from({ length: fur.SCREEN_WORK + fur.SCREEN_PARTY }, (_, f) => fur.monitorFront(f, i)),
    chair: (dir) => fur.chair(dir),
    copier: fur.copier, cooler: fur.cooler, vending: fur.vending, can,
  },
  classroom: {
    cast: STUDENTS, boss: TEACHER, work: (pose) => (pose.item === 'mug' ? { ...pose, item: 'pen' } : pose),
    seats: CLASS_SEATS,
    fixtures: [
      { key: 'shelf', draw: fur.bookshelf, at: [[0.125, 2.75]], w: 0.5, d: 1.75 },
      { key: 'lockers', draw: cls.lockers, at: [[0.125, 7.5], [0.125, 9.75]], w: 0.75, d: 2.125 },
      { key: 'trash', draw: fur.trash, at: [[11.4, 1.7]], w: 0, d: 0 },
    ],
    plants: [],
    speakers: [[5.5, 0.125], [0.75, 1.5], [10.9, 9.6], [1.1, 11]],
    doorLeaf: cls.slidingDoor, knob: cls.handle,
    walls: cls.walls, floor: cls.floor,
    bossDesk: cls.teacherDesk, bossChair: cls.teacherChair,
    desk: (i) => cls.desk(i), screen: (i) => cls.textbook(i), chair: cls.chair,
    copier: cls.organ, cooler: cls.aquarium, vending: cls.broomCloset, can: cls.eraser,
  },
};
