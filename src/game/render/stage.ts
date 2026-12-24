/** 舞台の進行。StageView と時計から、毎フレームすべての姿勢と位置を決める */
import Phaser from 'phaser';
import { BALANCE, DASH_TIME, LEVEL_CHAOS, LEVEL_CLUB, LEVEL_DISCO } from '../../config/balance';
import type { CreateStage, StageCue, StageSource, StageView } from '../contracts';
import * as fx from './effects';
import * as fur from './furniture';
import { iso, PLAYER_SEAT, ROOM, STAGE_HEIGHT, STAGE_WIDTH } from './layout';
import { BOSS, CAST, drawPerson } from './people';
import { hash, packFrames, span } from './pixel';
import type { Px } from './pixel';
import { AMPS, BOSS_FRAMES, BOSS_POSES, DANCE_STEPS, DANCES, DASH, FROZEN, SLUMP, WORK, workPoses } from './poses';
import * as room from './room';

type Img = Phaser.GameObjects.Image;
type P3 = readonly [x: number, y: number, z: number];

interface Seat {
  x: number;
  y: number;
  /** 机の奥側に座り、顔が見える席 */
  rear: boolean;
  /** 初めて踊り出すまでの秒数。性格の差になる */
  delay: number;
  /** 動きの大きさの加減 */
  zeal: number;
  aisle: P3;
  /** レベル6での持ち場 */
  club?: P3;
  props: fur.DeskStyle['props'];
}

/** CAST と同じ順。1番以降は主人公に近い順で、この順に踊りに加わる */
const SEATS: readonly Seat[] = [
  { ...PLAYER_SEAT, rear: true, delay: 0, zeal: 0, aisle: [6.6, 7.1, 0], props: [['mug', 1.75, 0.25, 0xf0353c], ['duck', 0.375, 0.75, 0], ['notes', 1.5, 0.75, 0]] },
  { x: 4, y: 8, rear: true, delay: 0.1, zeal: 1, aisle: [3.2, 7.3, 0], props: [['drink', 1.75, 0.25, 0xffb524], ['figure', 1.625, 0.75, 0xf4701f]] },
  { x: 6, y: 6, rear: false, delay: 0.25, zeal: 0, aisle: [7.7, 5.7, 0], props: [['plant', 1.75, 0.375, 0], ['mug', 0.25, 0.75, 0xff9db0]] },
  { x: 4, y: 6, rear: false, delay: 0.6, zeal: -1, aisle: [2.1, 5.5, 0], props: [['books', 0.375, 0.375, 0x4c78b8], ['papers', 1.75, 0.375, 0]] },
  { x: 6, y: 10.8, rear: false, delay: 0.35, zeal: 2, aisle: [7.9, 9.8, 0], club: [10.4, 7.2, 12], props: [['drink', 0.25, 0.625, 0xd9483b], ['photo', 1.75, 0.375, 0x2f9e6b]] },
  { x: 4, y: 10.8, rear: false, delay: 0.45, zeal: 0, aisle: [3.0, 11.4, 0], props: [['figure', 1.75, 0.375, 0x44e0d0], ['drink', 1.75, 0.75, 0x9a5fd0]] },
  { x: 6, y: 3.2, rear: true, delay: 0.15, zeal: 1, aisle: [7.7, 3.1, 0], props: [['tray', 1.625, 0.625, 0], ['mug', 0.375, 0.75, 0x8f5bb0]] },
  { x: 4, y: 3.2, rear: true, delay: 0.6, zeal: 0, aisle: [4.7, 2.7, 0], club: [2.5, 0.8, 7], props: [['plant', 1.625, 0.625, 0], ['mug', 0.375, 0.75, 0x7e9a4a]] },
];

const PARTY = [0xff4f9a, 0x4fd8ff, 0xffd23e, 0x7dff8a, 0xa57bff, 0xff8a3e];
const BOSS_SEAT = { x: 2.5, y: 0.75 };
const GATE = 8.8;
const FULL = 0xffffff;
const DANCE_AT = Object.keys(WORK).length;
const DASH_AT = DANCE_AT + AMPS.length * DANCE_STEPS;
/** 固まる・突っ伏すのコマ。主人公だけが持つ */
const STILL_AT = DASH_AT + DASH.length;
const ECHOES = 3;

interface Dancer {
  joinAt: number;
  joined: boolean;
  x: number;
  y: number;
  z: number;
  /** 席へ戻り始めた場所と時刻 */
  from: P3;
  dashAt: number;
}

interface BossPlace {
  x: number;
  y: number;
  z: number;
  frame: number;
  flip: boolean;
  /** ドアの開き具合 0..1 */
  door: number;
  visible: boolean;
}

function bossPlace(v: StageView, clock: number): BossPlace {
  const F = BOSS_FRAMES;
  const at = (x: number, y: number, frame: number, flip: boolean, door: number, z = 0): BossPlace => ({ x, y, z, frame, flip, door, visible: true });
  const step = (dist: number) => Math.floor(((dist / 1.5) * 8) % 8);
  const p = v.progress;
  const { x: sx, y: sy } = BOSS_SEAT;
  if (v.boss === 'seated') {
    const seg = Math.floor(clock / 1.9);
    const r = hash(seg * 3.1);
    const f = hash(Math.floor(clock * 5) * 1.7) < 0.05 ? F.blink : r < 0.6 ? F.write + (Math.floor(clock * 5) % 2) : r < 0.85 ? F.read : F.blink;
    return at(sx, sy, f, false, 0, 4);
  }
  if (v.boss === 'leaving') {
    const door = span(p, 0.5, 0.58) - span(p, 0.88, 0.96);
    if (p < 0.08) return at(sx, sy, F.rise, false, 0, p < 0.04 ? 3 : 1);
    const a = span(p, 0.08, 0.66);
    if (a < 1) return at(sx + (GATE - sx) * a, 0.75 + a * 0.35, F.front + step((GATE - sx) * a), true, door);
    const b = span(p, 0.66, 0.8);
    if (b < 1) return at(GATE, 1.1 - b * 2.3, F.back + step(b * 2.3), false, door);
    const c = span(p, 0.8, 0.9);
    return { ...at(GATE + c * 2, -1.2, F.front + step(c * 2), true, door), visible: c < 1 };
  }
  if (v.boss === 'entering') {
    const door = 1 - span(p, 0.32, 0.42);
    const a = span(p, 0, 0.12);
    if (a < 1) return at(GATE, -0.5 + a * 1.6, F.front + step(a * 1.6), false, 1);
    // 部屋を見渡してから席へ戻る
    if (p < 0.24) return at(GATE, 1.1, p < 0.19 ? F.stand : F.blink + 2, p > 0.18, door);
    const b = span(p, 0.24, 0.92);
    if (b < 1) return at(GATE + (sx - GATE) * b, 1.1 - b * 0.35, F.back + step((GATE - sx) * b), true, door);
    return at(sx, sy, F.rise, false, door, p < 0.96 ? 1 : 3);
  }
  if (v.boss === 'caught') return at(GATE, 0.25, F.rage + (Math.floor(clock * 14) % 2) + (Math.floor(clock / 0.9) % 2) * 2, false, 1);
  return { x: GATE, y: -1.2, z: 0, frame: F.stand, flip: false, door: 0, visible: false };
}

class Office extends Phaser.Scene {
  private clock = 0;
  /** 始まってからの拍数。曲が変わっても位相が飛ばないよう積み上げる */
  private beat = 0;
  private snapAt = -9;
  private stepAt = -9;
  private levelAt = -9;
  private dodgeAt = -9;
  private discoAt = 0;
  private wasSlacking = false;
  private wasDisco = false;
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly people: Dancer[] = SEATS.map((s) => ({ joinAt: Infinity, joined: false, x: s.x, y: s.y, z: 0, from: [s.x, s.y, 0], dashAt: -9 }));
  private unsubscribe = () => {};

  /** 室内灯の影響を受けるもの */
  private readonly lit: Img[] = [];
  private bodies: Img[] = [];
  private shadows: Img[] = [];
  /** 高速移動の残像と、踏み切りの土煙 */
  private echoes: Img[][] = [];
  private dusts: Img[] = [];
  private chairs: Img[] = [];
  private monitors: Img[] = [];
  private plants: Img[] = [];
  private speakers: Img[] = [];
  private tiles: Img[] = [];
  private spots: Img[] = [];
  private facets: Img[] = [];
  private confetti: Img[] = [];
  private papers: Img[] = [];
  private notes: Img[] = [];
  private stars: Img[] = [];
  private sweats: Img[] = [];
  private s!: Record<'boss' | 'bossShade' | 'corridor' | 'leaf' | 'glass' | 'knob' | 'spill' | 'feet' | 'openSpill' | 'longShade' | 'copier' | 'vending' | 'cooler' | 'deck' | 'ball' | 'can' | 'marker' | 'bang' | 'vein' | 'ghost' | 'glint' | 'steamL' | 'steamR', Img>;
  private beams!: Phaser.GameObjects.Graphics;
  private cord!: Phaser.GameObjects.Graphics;

  constructor(private readonly source: StageSource) {
    super('office');
  }

  /** 絵を登録する。複数渡すとコマになる */
  private bake(key: string, ...frames: Px[]): void {
    const cols = 16;
    const { w, h, ox, oy } = frames[0]!;
    const tex = this.textures.addCanvas(key, packFrames(frames, cols))!;
    frames.forEach((_, i) => tex.add(i, 0, (i % cols) * w, Math.floor(i / cols) * h, w, h));
    tex.customData = { ox: ox / w, oy: oy / h };
  }

  private put(key: string, depth: number, x = 0, y = 0, z = 0): Img {
    const p = iso(x, y, z);
    const { ox, oy } = this.textures.get(key).customData as { ox: number; oy: number };
    return this.add.image(Math.round(p.x), Math.round(p.y), key, 0).setOrigin(ox, oy).setDepth(depth);
  }

  /** 床に置く家具。w,d は奥行き順を決めるための大きさ */
  private place(key: string, x: number, y: number, w: number, d: number, bias = 0): Img {
    const img = this.put(key, (x + y + (w + d) / 2) * 10 + bias, x, y);
    this.lit.push(img);
    return img;
  }

  create(): void {
    this.bakeRoom();
    this.bakePeople();
    this.bakeEffects();
    this.unsubscribe = this.source.onCue((cue) => this.onCue(cue));
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.unsubscribe());
    this.update(0, 0);
  }

  private bakeRoom(): void {
    this.bake('corridor', room.corridor(false), room.corridor(true));
    this.bake('walls', room.walls());
    this.bake('floor', room.floor());
    this.bake('leaf', ...Array.from({ length: room.DOOR_FRAMES }, (_, i) => room.doorLeaf(i)));
    this.bake('glass', ...Array.from({ length: room.GLASS_FRAMES }, (_, i) => room.glass(i)));
    this.bake('knob', room.knob(false), room.knob(true));
    this.bake('spill', room.doorSpill(false));
    this.bake('openSpill', room.doorSpill(true));
    this.bake('feet', room.bossShadow(false));
    this.bake('longShade', room.bossShadow(true));

    this.lit.push(this.put('walls', -80), this.put('floor', -60));

    this.bake('bossDesk', fur.bossDesk());
    this.place('bossDesk', 1.5, 1.125, 2, 1);
    this.bake('bossChair', fur.bossChair());
    this.lit.push(this.put('bossChair', 28, 1.875, 0.125));

    SEATS.forEach((s, i) => {
      const dy = s.rear ? s.y + 0.375 : s.y - 1.375;
      this.bake(`desk${i}`, fur.desk({ rear: s.rear, props: s.props }));
      this.place(`desk${i}`, s.x - 1, dy, 2, 1);
      if (s.rear) this.bake(`mon${i}`, fur.monitorBack([0xf0353c, 0xffb524, 0, 0, 0, 0, 0x8f5bb0, 0x7e9a4a][i]!));
      else this.bake(`mon${i}`, ...Array.from({ length: fur.SCREEN_WORK + fur.SCREEN_PARTY }, (_, f) => fur.monitorFront(f, i)));
      this.monitors.push(this.put(`mon${i}`, (s.x + dy + 0.5) * 10 + 1, s.x - 0.5, dy + (s.rear ? 0.5 : 0.125), 12));
    });
    this.lit.push(...this.monitors);

    this.bake('chair', ...[0, 1, 2, 3].map((d) => fur.chair(d)));
    SEATS.forEach((s) => this.chairs.push(this.put('chair', (s.x + s.y) * 10 + (s.rear ? -1 : 1), s.x - 0.5, s.y - 0.5)));
    this.lit.push(...this.chairs);

    this.bake('shelf', fur.bookshelf());
    this.place('shelf', 0.125, 2.75, 0.5, 1.75);
    this.bake('copier', fur.copier(), fur.copier(true));
    const copier = this.place('copier', 0.125, 4.875, 1, 1.25);
    this.bake('cooler', ...[0, 1, 2, 3].map((b) => fur.cooler(b)));
    const cooler = this.place('cooler', 0.125, 6.5, 0.625, 0.625);
    this.bake('sofa', fur.sofa());
    this.place('sofa', 0.125, 7.375, 1, 2.25);
    this.bake('vending', ...[0, 1, 2, 3].map((n) => fur.vending(n)));
    const vending = this.place('vending', 10.75, 0.125, 1.25, 0.875);
    this.bake('reception', fur.reception());
    this.place('reception', 10.5, 1.75, 1.25, 2);
    this.bake('table', fur.meetingTable());
    this.place('table', 9.375, 6.375, 1.5, 2);
    [0, 1, 2, 3].forEach((d) => this.bake(`stool${d}`, fur.stool(d)));
    for (const [d, x, y] of [[3, 8.625, 6.5], [3, 8.625, 7.5], [1, 10.875, 6.5], [1, 10.875, 7.5], [0, 9.75, 5.625], [2, 9.75, 8.375]] as const) this.place(`stool${d}`, x, y, 0.75, 0.75);
    this.bake('boxes', fur.boxes());
    this.place('boxes', 9.25, 10.625, 1, 0.875);
    this.bake('trash', fur.trash());
    this.place('trash', 7.5, 4.3, 0, 0);
    this.place('trash', 2.5, 9.0, 0, 0);
    for (const k of [0, 1, 2]) this.bake(`plant${k}`, ...[0, 1, -1].map((s) => fur.plant(k).sheared((h) => (h > 9 ? s * ((h - 9) / 40) ** 1.2 * 8 : 0))));
    for (const [k, x, y] of [[1, 0.65, 0.65], [2, 5.9, 0.45], [0, 0.7, 10.2], [2, 11.5, 5.0], [0, 11.3, 10.0], [1, 11.1, 11.4]] as const) this.plants.push(this.place(`plant${k}`, x, y, 0, 0));
    this.bake('speaker', fur.speaker(0), fur.speaker(1));
    for (const [x, y] of [[4.5, 0.125], [0.75, 1.5], [7.9, 11.0], [1.0, 11.0]] as const) this.speakers.push(this.put('speaker', (x + y + 0.9) * 10, x, y));
    this.bake('deck', ...[0, 1, 2, 3].map((n) => fur.djDeck(n)));

    this.bake('marker', fx.marker());
    this.bake('bang', fx.bang());
    this.bake('vein', fx.vein());
    this.bake('steam', fx.steam());
    this.bake('can', fx.can());
    this.bake('glint', fx.glint());
    this.bake('ghost', fx.ghost(0), fx.ghost(1));
    this.bake('ball', ...Array.from({ length: fx.BALL_FRAMES }, (_, i) => fx.mirrorBall(i)));
    this.bake('shade', fx.glow(9, 4));
    this.bakeBoss();
    this.s = {
      boss: this.put('boss', 0),
      bossShade: this.put('shade', -30).setTint(0x3a1838).setAlpha(0.28),
      corridor: this.put('corridor', -100),
      leaf: this.put('leaf', -45),
      glass: this.put('glass', -44),
      knob: this.add.image(room.KNOB_AT.x, room.KNOB_AT.y, 'knob', 0).setDepth(-43),
      spill: this.put('spill', -50).setTint(0xffe48a),
      feet: this.put('feet', -49),
      openSpill: this.put('openSpill', -50).setTint(0xfff0b8).setAlpha(0.5),
      longShade: this.put('longShade', -49).setAlpha(0.42),
      copier, vending, cooler,
      deck: this.put('deck', 42, 1.5, 1.125),
      ball: this.put('ball', 9500),
      can: this.put('can', 0),
      marker: this.put('marker', 9000),
      bang: this.put('bang', 9000),
      vein: this.put('vein', 9001),
      steamL: this.put('steam', 9000),
      steamR: this.put('steam', 9000).setFlipX(true),
      ghost: this.put('ghost', 9000).setAlpha(0.88),
      glint: this.put('glint', 9000),
    };
    this.lit.push(this.s.leaf);
  }

  private bakeBoss(): void {
    this.bake('boss', ...BOSS_POSES.map((p) => drawPerson(BOSS, p)));
  }

  private bakePeople(): void {
    CAST.forEach((look, i) => {
      const seat = SEATS[i]!;
      const still = i === 0 ? [...FROZEN, ...SLUMP] : [];
      const dance = AMPS.flatMap((a) => Array.from({ length: DANCE_STEPS }, (_, t) => DANCES[i]!(t / DANCE_STEPS, a)));
      this.bake(`p${i}`, ...[...workPoses(!seat.rear), ...dance, ...DASH, ...still].map((p) => drawPerson(look, p)));
      this.shadows.push(this.put('shade', -30).setTint(0x3a1838).setAlpha(0.26));
      this.bodies.push(this.put(`p${i}`, 0));
      this.echoes.push(Array.from({ length: ECHOES }, (_, e) => this.put(`p${i}`, 0).setTint(0xbfe6ff).setAlpha(0.55 - e * 0.15)));
      this.dusts.push(this.put('steam', 0));
    });
  }

  private bakeEffects(): void {
    const add = Phaser.BlendModes.ADD;
    this.bake('tile', fx.tile());
    for (let y = 0; y < ROOM; y++) for (let x = 0; x < ROOM; x++) this.tiles.push(this.put('tile', -40, x, y));
    this.bake('spot', fx.glow(30, 15));
    this.spots = PARTY.map((c) => this.put('spot', -35).setTint(c).setBlendMode(add));
    this.bake('facet', fx.glow(4, 2), fx.glow(3, 3));
    this.facets = Array.from({ length: 64 }, (_, i) => this.put('facet', -34).setTint([0xffffff, ...PARTY][i % 7]!).setBlendMode(add));
    this.bake('bit', fx.glow(1, 1), fx.glow(2, 1));
    this.confetti = Array.from({ length: 90 }, (_, i) => this.put('bit', 0).setTint(PARTY[i % 6]!));
    this.bake('paper', fx.paper(0), fx.paper(1), fx.paper(2));
    this.papers = Array.from({ length: 8 }, () => this.put('paper', 0));
    this.bake('note', fx.note(0), fx.note(1));
    this.notes = Array.from({ length: 14 }, (_, i) => this.put('note', 8000).setTint(PARTY[i % 6]!));
    this.bake('star', fx.star());
    this.stars = Array.from({ length: 8 }, () => this.put('star', 9002));
    this.bake('sweat', fx.sweat());
    this.sweats = [0, 1, 2].map(() => this.put('sweat', 9000));
    this.beams = this.add.graphics().setDepth(7000).setBlendMode(add);
    this.cord = this.add.graphics().setDepth(9499);
  }

  private onCue(cue: StageCue): void {
    if (cue.type === 'sun') this.snapAt = this.clock;
    else if (cue.type === 'footstep') this.stepAt = this.clock;
    else if (cue.type === 'dodge') this.dodgeAt = this.clock;
    else if (cue.type === 'levelUp') this.levelAt = this.clock;
  }

  private at(img: Img, x: number, y: number, z = 0): Img {
    const p = iso(x, y, z);
    return img.setPosition(Math.round(p.x), Math.round(p.y));
  }

  override update(_time: number, delta: number): void {
    const v = this.source.view();
    const dt = v.paused ? 0 : Math.min(delta, 100) / 1000;
    this.clock += dt;
    this.beat += (dt * v.bpm) / 60;
    const party = v.slacking && v.boss !== 'caught' && !v.collapsed ? v.level : 0;
    if (this.wasSlacking && !party) this.snapAt = this.clock;
    this.wasSlacking = party > 0;
    if (party >= LEVEL_DISCO && !this.wasDisco) this.discoAt = this.clock;
    this.wasDisco = party >= LEVEL_DISCO;

    this.updateLight(v, party);
    this.updateBoss(v);
    this.updateDoor(v);
    this.updatePeople(v, party, dt);
    this.updateFurniture(party);
    this.updateDisco(party);
    this.updateMarks(v, party);
  }

  private updateLight(v: StageView, party: number): void {
    const c = party >= LEVEL_CLUB ? 0x8570c0 : party >= LEVEL_DISCO ? 0xd3bfe4 : v.boss === 'caught' ? 0xd9bccb : v.collapsed ? 0xd6d0e6 : FULL;
    for (const o of this.lit) if (o.tintTopLeft !== c) o.setTint(c);
    const p = party >= LEVEL_CLUB ? 0xe4d8ff : FULL;
    for (const o of this.bodies) if (o.tintTopLeft !== p) o.setTint(p);
  }

  private updateBoss(v: StageView): void {
    const b = bossPlace(v, this.clock);
    const { boss, bossShade, corridor, leaf, openSpill, longShade } = this.s;
    boss.setVisible(b.visible).setFrame(b.frame).setFlipX(b.flip);
    this.at(boss, b.x, b.y, b.z);
    // 廊下にいる間は壁の奥、机の後ろを通る間は机の奥に描く
    boss.setDepth(b.y < 0 ? -90 : b.x < 3.7 ? 32 : (b.x + b.y) * 10);
    this.at(bossShade, b.x, b.y).setVisible(b.visible && b.y >= 0 && b.z === 0);
    const f = Math.round(b.door * (room.DOOR_FRAMES - 1));
    leaf.setFrame(f);
    corridor.setFrame(1);
    openSpill.setVisible(f > 2).setAlpha(v.boss === 'caught' ? 0.62 : 0.4);
    longShade.setVisible(v.boss === 'caught');
  }

  private updateDoor(v: StageView): void {
    const { glass, knob, spill, feet } = this.s;
    const closed = String(this.s.leaf.frame.name) === '0';
    const c = v.boss === 'out' ? v.closeness : null;
    const knock = this.clock - this.stepAt < 0.1;
    const frame = c === null ? 0 : v.atDoor ? room.GLASS_FRAMES - 1 : 1 + Math.floor(Math.min(0.99, c) * (room.GLASS_FRAMES - 2));
    glass.setVisible(closed).setFrame(frame);
    const jiggle = v.atDoor && !v.paused && Math.floor(this.clock * 18) % 2 === 1;
    knob.setVisible(closed).setFrame(jiggle ? 1 : 0).setPosition(room.KNOB_AT.x, room.KNOB_AT.y + (jiggle ? 1 : 0));
    spill.setVisible(closed && c !== null).setAlpha(0.2 + (c ?? 0) * 0.5 + (knock ? 0.2 : 0));
    feet.setVisible(closed && c !== null && (c > 0.45 || v.atDoor)).setAlpha(v.atDoor ? 0.75 : (c ?? 0) * 0.55);
    feet.x = this.s.spill.x + (v.atDoor ? 0 : Math.round(Math.sin(this.clock * 9)));
  }

  private workFrame(i: number): number {
    const t = this.clock + i * 7.3;
    const type = Math.floor(t * (8 + (i % 3))) % 2 ? WORK.typeB : WORK.typeA;
    // スンッの直後は、全員がわざとらしいほど熱心に打つ
    if (this.clock - this.snapAt < 1.6) return type;
    if (i % 8 && hash(Math.floor(t * 4) + i * 31) < 0.05) return WORK.blink;
    const r = hash(Math.floor(t / 1.7) * 13.3 + i);
    if (r < 0.62) return hash(Math.floor(t * 2.3) + i * 7) < 0.2 ? WORK.typeA : type;
    if (r < 0.76) return Math.floor(t * 3) % 2 ? WORK.mouse : WORK.blink;
    return r < 0.86 ? WORK.think : r < 0.93 ? WORK.sip : WORK.look;
  }

  private spot(i: number, level: number): P3 {
    const s = SEATS[i]!;
    if (level >= LEVEL_CLUB && s.club) return s.club;
    return level >= 3 ? s.aisle : [s.x, s.y, 0];
  }

  /** 席へ戻る途中なら動かして true を返す。中断しても続きから踊れるよう、現在地は d に残す */
  private dash(i: number, d: Dancer, img: Img, shade: Img): boolean {
    const seat = SEATS[i]!;
    // 一斉には着かず、わずかにばらける
    const t = (this.clock - d.dashAt) / (DASH_TIME * (0.8 + ((i * 3) % 8) * 0.04));
    if (t < 0 || t >= 1) return false;
    const [fx0, fy0, fz0] = d.from;
    const dx = seat.x - fx0;
    const dy = seat.y - fy0;
    const far = Math.hypot(dx, dy) > 0.3;
    const pos = (u: number): P3 => {
      const c = Math.max(0, Math.min(1, u));
      const k = c * c * (3 - 2 * c);
      return [fx0 + dx * k, fy0 + dy * k, fz0 * (1 - k) + Math.sin(c * Math.PI) * (far ? 6 : 3)];
    };
    const back = dx + dy < 0;
    const frame = far
      ? DASH_AT + (back ? 4 : 0) + (Math.floor(this.clock * 24) % 4)
      : DANCE_AT + (Math.floor(this.clock * 45) % DANCE_STEPS);
    const flip = far && (back ? dx - dy < 0 : dx - dy > 0);
    const show = (o: Img, [x, y, z]: P3, bias: number) => {
      this.at(o, x, y, z).setFrame(frame).setFlipX(flip).setDepth((x + y) * 10 + bias);
    };
    [d.x, d.y, d.z] = pos(t);
    show(img, [d.x, d.y, d.z], 5);
    this.at(shade, d.x, d.y).setVisible(true).setDepth(-30);
    if (far && !this.calm) {
      this.echoes[i]!.forEach((o, e) => show(o.setVisible(true), pos(t - (e + 1) * 0.16), 4 - e));
      this.at(this.dusts[i]!, fx0, fy0, 2 + t * 5).setVisible(true).setAlpha(0.8 * (1 - t)).setScale(1 + t).setDepth((fx0 + fy0) * 10);
    }
    return true;
  }

  private updatePeople(v: StageView, party: number, dt: number): void {
    const dancers = party ? BALANCE.levels[Math.min(party, BALANCE.levels.length) - 1]!.dancers : 0;
    const beats = this.beat;
    this.people.forEach((d, i) => {
      const seat = SEATS[i]!;
      const img = this.bodies[i]!;
      const shade = this.shadows[i]!;
      const caught = i === 0 && v.boss === 'caught';
      img.setFlipX(false);
      this.echoes[i]!.forEach((o) => o.setVisible(false));
      this.dusts[i]!.setVisible(false);
      if (v.level <= 1 && !party) d.joined = false;
      if (!party && !caught && d.joinAt <= this.clock) {
        d.from = [d.x, d.y, d.z];
        d.dashAt = this.clock;
      }
      if (!party || i > dancers) d.joinAt = Infinity;
      else if (d.joinAt === Infinity) {
        d.joinAt = this.clock + (d.joined ? seat.delay * 0.12 : seat.delay);
        d.joined = true;
      }
      if (caught) {
        [d.x, d.y, d.z] = this.spot(0, v.level);
        img.setFrame(STILL_AT + (Math.floor(this.clock * 12) % 2));
      } else if (this.clock >= d.joinAt) {
        const [x, y, z] = this.spot(i, party);
        const k = 1 - Math.exp(-dt * 13);
        d.x += (x - d.x) * k;
        d.y += (y - d.y) * k;
        d.z += (z - d.z) * k;
        const hop = Math.min(9, Math.hypot(x - d.x, y - d.y) * 7);
        const grow = party >= LEVEL_DISCO ? 2 : party >= 3 || (i === 0 && party === 2) ? 1 : 0;
        const amp = Math.max(0, Math.min(2, grow + seat.zeal));
        const phase = (beats / 4 + ((i * 3) % 4) / 4 + hash(i * 5.3) * 0.045) % 1;
        img.setFrame(DANCE_AT + amp * DANCE_STEPS + Math.floor(phase * DANCE_STEPS));
        this.at(img, d.x, d.y, d.z + hop).setDepth((d.x + d.y) * 10 + (d.z > 1 ? 14 : 0));
        this.at(shade, d.x, d.y, d.z).setDepth(d.z > 1 ? (d.x + d.y) * 10 + 13 : -30).setVisible(true);
        return;
      } else if (this.dash(i, d, img, shade)) {
        return;
      } else {
        [d.x, d.y, d.z] = [seat.x, seat.y, 0];
        img.setFrame(this.workFrame(i));
      }
      if (i === 0 && v.collapsed) img.setFrame(STILL_AT + 2 + (Math.floor(this.clock * 1.2) % 2));
      // 着席の勢いで、ほんの一瞬だけ沈む
      const land = this.clock - this.snapAt - DASH_TIME;
      const dip = !caught && land > 0 && land < 0.12 ? 1 : 0;
      this.at(img, d.x, d.y, d.z + (caught ? 0 : 2) - dip).setDepth((d.x + d.y) * 10 + (i === 0 && v.collapsed ? 30 : 0));
      this.at(shade, d.x, d.y).setVisible(caught).setDepth(-30);
    });
  }

  private updateFurniture(party: number): void {
    const t = this.clock;
    const chaos = party >= LEVEL_CHAOS;
    const { beat } = this;
    this.chairs.forEach((c, i) => {
      const away = this.people[i]!.joinAt <= t;
      c.setFrame(((SEATS[i]!.rear ? 0 : 2) + (chaos && away ? Math.floor(t * 9 + i) : 0)) % 4);
    });
    this.monitors.forEach((m, i) => {
      if (SEATS[i]!.rear) return;
      const on = this.people[i]!.joinAt <= t;
      m.setFrame(on ? fur.SCREEN_WORK + (Math.floor(beat * (this.calm ? 0.5 : 1)) + i) % fur.SCREEN_PARTY : Math.floor(t * 0.7 + i * 1.3) % fur.SCREEN_WORK);
    });
    const { copier, vending, cooler, deck, can } = this.s;
    const jump = chaos ? Math.abs(Math.sin(t * 11)) : 0;
    this.at(copier, 0.125, 4.875, jump * 4).setFrame(chaos && Math.floor(t * 5) % 2 ? 1 : 0);
    copier.x += chaos ? Math.round(Math.sin(t * 23)) : 0;
    this.papers.forEach((p, i) => {
      const k = (t * 0.8 + i / this.papers.length) % 1;
      const a = hash(i * 3.3 + Math.floor(t * 0.8 + i / 8));
      const x = 0.7 + k * (1.6 + a * 2);
      const y = 5.4 + (a - 0.5) * 3.4 * k;
      this.at(p, x, y, 30 + Math.sin(k * 2.6) * 34 - k * k * 40).setVisible(chaos).setFrame(Math.floor(t * 8 + i) % 3).setDepth((x + y) * 10 + 8);
    });
    this.at(vending, 10.75, 0.125, chaos && Math.sin(t * 13) > 0.3 ? 2 : 0).setFrame(chaos ? Math.floor(beat) % 4 : 0);
    vending.x += chaos ? Math.round(Math.sin(t * 13) * 1.6) : 0;
    const k = (t * 0.9) % 1;
    this.at(can, 11.3 - k * 0.6, 1 + k * 1.8, 8 + Math.sin(k * Math.PI) * 20 - k * 6).setVisible(chaos).setDepth((12.3 + k * 1.2) * 10).setAngle(Math.floor(k * 8) * 90);
    const b = (t * 0.35) % 1;
    cooler.setFrame(chaos ? Math.floor(t * 8) % 4 : b < 0.16 ? 1 + Math.floor(b * 18.7) : 0);
    const sway = party >= LEVEL_DISCO ? [1, 0, 2, 0] : [0, 0, 0, 0];
    this.plants.forEach((p, i) => p.setFrame(sway[Math.floor(beat * 2 + i) % 4]!));
    const club = party >= LEVEL_CLUB;
    this.speakers.forEach((s) => s.setVisible(club).setFrame(beat % 1 < 0.3 ? 1 : 0));
    deck.setVisible(club).setFrame(Math.floor(beat * 2) % 4);
  }

  private updateDisco(party: number): void {
    const t = this.clock;
    const { beat } = this;
    const disco = party >= LEVEL_DISCO;
    const club = party >= LEVEL_CLUB;
    const { ball } = this.s;

    // 上から落ちてきて、紐の長さで弾む
    const e = t - this.discoAt;
    const drop = disco ? 1 - Math.exp(-e * 9) * Math.cos(e * 16) : 0;
    const by = Math.round(-24 + drop * 62);
    ball.setVisible(disco).setPosition(STAGE_WIDTH / 2, by).setFrame(Math.floor(t * 12) % fx.BALL_FRAMES);
    this.cord.clear();
    if (disco) this.cord.fillStyle(0xe8e0ff).fillRect(STAGE_WIDTH / 2, 0, 1, Math.max(0, by - 17));

    this.beams.clear();
    const slow = this.calm ? 0.35 : 1;
    this.spots.forEach((s, i) => {
      const a = t * slow * (i % 2 ? 0.9 : -0.75) + (i * Math.PI) / 3;
      const r = 3 + Math.sin(t * slow * 0.7 + i * 1.9) * 1.6;
      const p = iso(6 + Math.cos(a) * r, 6 + Math.sin(a) * r);
      s.setVisible(disco).setPosition(Math.round(p.x), Math.round(p.y)).setAlpha(club ? 0.42 : 0.34);
      if (!disco || drop < 0.6) return;
      this.beams.fillStyle(PARTY[i]!, club ? 0.09 : 0.05);
      this.beams.fillTriangle(STAGE_WIDTH / 2, by, p.x - 30, p.y, p.x + 30, p.y);
      if (club) this.beams.fillTriangle(STAGE_WIDTH / 2, by, p.x - 13, p.y, p.x + 13, p.y);
    });
    // 鏡の反射。床からはみ出した光は壁を登る
    this.facets.forEach((f, i) => {
      const a = t * 0.8 * slow + i * 2.399;
      const r = 1.5 + Math.sqrt(i) * 1.12;
      let x = 6 + Math.cos(a) * r;
      let y = 6 + Math.sin(a) * r;
      const z = Math.max(0, -x, -y) * 15;
      x = Math.max(0, x);
      y = Math.max(0, y);
      this.at(f, x, y, z).setVisible(disco && z < 62 && x < ROOM - 0.2 && y < ROOM - 0.2 && drop > 0.6);
      f.setFrame(z > 0 ? 1 : 0).setAlpha(club ? 0.75 : 0.55);
    });

    const bar = Math.floor(beat / 4) % 4;
    const n = Math.floor(this.calm ? beat / 8 : beat);
    this.tiles.forEach((q, i) => {
      q.setVisible(club);
      if (!club) return;
      const x = i % ROOM;
      const y = Math.floor(i / ROOM);
      const ring = Math.floor(Math.max(Math.abs(x - 5.5), Math.abs(y - 5.5)));
      const k = bar === 0 ? x + y : bar === 1 ? ring : bar === 2 ? (x >> 1) + (y >> 1) * 2 : x - y + ROOM;
      const c = PARTY[(k + n) % 6]!;
      if (q.tintTopLeft !== c) q.setTint(c);
      q.setAlpha(this.calm ? 0.35 : (x + y + n) % 2 ? 0.62 : 0.3 + (1 - (beat % 1)) * 0.2);
    });

    this.confetti.forEach((c, i) => {
      c.setVisible(club && !(this.calm && i % 4));
      if (!club) return;
      const h = hash(i * 1.37);
      const k = (t * (0.22 + h * 0.16) + hash(i * 4.1)) % 1;
      const x = hash(i * 7.7) * 11.5 + Math.sin(t * 2.4 + i) * 0.35;
      const y = hash(i * 9.1) * 11.5;
      this.at(c, x, y, (1 - k) * 150).setFrame(Math.floor(t * 7 + i) % 2).setDepth((x + y) * 10);
    });
    this.notes.forEach((q, i) => {
      const who = i % 8;
      const d = this.people[who]!;
      const k = (t * 0.55 + hash(i * 2.9)) % 1;
      q.setVisible(disco && d.joinAt <= t).setFrame(i % 2).setAlpha(k > 0.75 ? (1 - k) * 4 : 1);
      const p = iso(d.x, d.y, d.z + 43 + k * 24);
      q.setPosition(Math.round(p.x + (i % 2 ? 12 : -12) + Math.sin(k * 9) * 3), Math.round(p.y));
    });
  }

  private updateMarks(v: StageView, party: number): void {
    const t = this.clock;
    const { marker, bang, vein, ghost, glint, steamL, steamR } = this.s;
    const me = this.people[0]!;
    const caught = v.boss === 'caught';
    this.at(marker, me.x - 0.05, me.y + 0.05, 39 + Math.round(Math.sin(t * 4) * 1.6)).setVisible(!party && !caught && !v.collapsed && t - this.snapAt > DASH_TIME);

    const pop = 1 - Math.exp(-v.progress * 30);
    const shake = Math.round(Math.sin(t * 40));
    this.at(bang, GATE, 0.25, 48 + Math.round(pop * 4)).setVisible(caught);
    bang.x += shake;
    this.at(vein, GATE, 0.25, 40).setVisible(caught && Math.floor(t * 5) % 3 > 0);
    vein.x += 9;
    [steamL, steamR].forEach((s, i) => {
      const k = (t * 1.6 + i * 0.5) % 1;
      this.at(s, GATE, 0.25, 30 + k * 7).setVisible(caught).setAlpha(k > 0.6 ? 0.5 : 1);
      s.x += (i ? 1 : -1) * Math.round(14 + k * 7);
    });
    this.sweats.forEach((s, i) => {
      const k = (t * 1.3 + i / 3) % 1;
      this.at(s, me.x, me.y, me.z + 32 + Math.sin(k * 3) * 8 - k * 6).setVisible(caught);
      s.x += [-1, 1, 1][i]! * Math.round(9 + k * (7 + i * 3));
    });

    const head = iso(me.x, me.y, 16);
    ghost.setVisible(v.collapsed).setFrame(Math.floor(t * 3) % 2).setPosition(Math.round(head.x - 6 + Math.sin(t * 1.7) * 3), Math.round(head.y - 12 + Math.sin(t * 2.3) * 3));
    const dodged = t - this.dodgeAt;
    const burst = Math.min(t - this.levelAt, dodged);
    this.stars.forEach((s, i) => {
      if (v.collapsed) {
        const a = t * 3.2 + (i * Math.PI * 2) / 3;
        s.setVisible(i < 3).setPosition(Math.round(head.x - 9 + Math.cos(a) * 13), Math.round(head.y - 5 + Math.sin(a) * 4));
        s.setDepth(9002);
        return;
      }
      // レベルアップの火花
      const a = (i * Math.PI) / 4;
      const r = 14 + burst * 70;
      s.setVisible((party > 0 || dodged < 0.35) && burst < 0.35);
      const p = iso(me.x, me.y, 22);
      s.setPosition(Math.round(p.x + Math.cos(a) * r), Math.round(p.y + Math.sin(a) * r * 0.8));
    });

    // 何事もなかった顔で、メガネだけが光る
    const g = t - this.snapAt - DASH_TIME;
    const clerk = iso(SEATS[6]!.x, SEATS[6]!.y, 25);
    glint.setVisible(!party && g > 0.04 && g < 0.26).setPosition(Math.round(clerk.x - 5), Math.round(clerk.y));
  }
}

export const createStage: CreateStage = (parent, source) => {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    transparent: true,
    pixelArt: true,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scale: { mode: Phaser.Scale.NONE },
    scene: new Office(source),
  });
  const style = () => Object.assign(game.canvas.style, { width: '100%', height: '100%', display: 'block', imageRendering: 'pixelated', pointerEvents: 'none' });
  if (game.canvas) style();
  else game.events.once(Phaser.Core.Events.BOOT, style);
  return () => {
    game.canvas?.remove();
    game.destroy(true);
  };
};
