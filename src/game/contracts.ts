/** ロジック・描画・音響の境界。変更はメイン担当だけが行う。 */
import type { ThemeId } from '../config/themes';
import type { TrackId } from '../config/tracks';
import type { DodgeRank } from './core/types';

/** 描画側が毎フレーム読む、画面に必要な情報だけの要約 */
export interface StageView {
  boss: 'seated' | 'leaving' | 'out' | 'entering' | 'caught';
  /** leaving / entering / caught の進み具合 0..1 */
  progress: number;
  slacking: boolean;
  /** 今踊れる人数。主人公だけなら1、全員そろうと CREW_MAX + 1 */
  party: number;
  /** 足音の近さ 0..1。予告中でなければ null */
  closeness: number | null;
  /** フェイントで引き返している */
  retreating: boolean;
  /** 足音が止まり、ドアノブに手がかかった状態 */
  atDoor: boolean;
  /** 働きすぎて倒れた */
  collapsed: boolean;
  paused: boolean;
  /** 踊りの速さ。流れている曲に合わせる */
  bpm: number;
}

/** 一瞬の出来事。状態から導けない演出のきっかけにだけ使う */
export type StageCue =
  | { type: 'sun' }
  | { type: 'levelUp'; level: number }
  | { type: 'dodge'; rank: DodgeRank; points: number; heal: number; streak: number }
  | { type: 'track'; track: TrackId }
  | { type: 'footstep'; stage: number }
  | { type: 'feint' };

export interface StageSource {
  view(): StageView;
  onCue(fn: (cue: StageCue) => void): () => void;
}

/** 描画の入り口。戻り値を呼ぶと破棄する */
export type CreateStage = (parent: HTMLElement, source: StageSource, theme: ThemeId) => () => void;

export interface Volumes {
  /** 0..1 */
  sfx: number;
  bgm: number;
}

/** 音響の入り口。unlock() より前に呼ばれたメソッドは何もせず、例外も投げない */
export interface AudioPort {
  /** 自動再生制限を解くため、ユーザー操作の中から呼ぶ */
  unlock(): void;
  setVolumes(v: Volumes): void;
  /** 一時停止。再生中の音も含めて止まり、resume() で続きから鳴る */
  suspend(): void;
  resume(): void;
  /**
   * intensity: 盛り上がり 0..1。小さいほど遠くこもって聞こえ、1で全開になる。再生中なら盛り上がりだけを変える。
   * from: 何拍目から始めるか。足音の途中で始めるときに、拍をそろえるために使う
   */
  startMusic(intensity: number, from?: number): void;
  /** 曲の頭からの拍数。流れていなければ null */
  beat(): number | null;
  /** 再生中なら、その場で切り替わる */
  setTrack(id: TrackId): void;
  /** 選んだ曲の出だしを小さく鳴らす */
  preview(): void;
  /** 余韻を残さず即座に止める */
  stopMusic(): void;
  /** 足音の間だけBGMを下げる。戻すと、予約した足音も取り消す */
  setDucked(on: boolean): void;
  /** 足音の時間が始まってから after 秒後に鳴らす。先に予約しておくので、描画が遅れても拍がずれない */
  footstep(loudness: number, after: number): void;
  doorOpen(): void;
  doorClose(): void;
  slackStart(): void;
  /** 高速移動の風切り音と、着席の「スンッ」 */
  sun(): void;
  /** ギリギリ回避の成功 */
  dodge(rank: DodgeRank): void;
  levelUp(): void;
  mirrorBall(): void;
  /** 仕事中の打鍵音ひとつ */
  key(): void;
  copier(): void;
  caught(): void;
  overwork(): void;
}
