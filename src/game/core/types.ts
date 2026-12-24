/**
 * ゲーム全体の共通インターフェース。変更はメイン担当だけが行う。
 * 経過時間・上司の状態・プレイヤーの状態は、それぞれ独立した値として持つ。
 */

export type BossPhase =
  | 'READY'
  | 'BOSS_PRESENT'
  | 'BOSS_AWAY'
  | 'RETURN_WARNING'
  | 'BOSS_ENTERING'
  | 'GAME_OVER';

export type PlayerMode = 'WORKING' | 'SLACKING';
export type GameOverReason = 'caught' | 'overwork';
/** 1〜6。条件は config/balance.ts の levels */
export type SlackingLevel = number;

/** 上司の行動。秒数はすべて現在の phase に入ってからの経過時間 */
export interface BossState {
  phase: BossPhase;
  elapsed: number;
  duration: number;
  /** BOSS_AWAY のうち、ドアを閉めて出ていった後か（ここからサボれる） */
  isOut: boolean;
}

export interface ScoreState {
  points: number;
  /** 一度上がったら、そのゲーム中は下がらない */
  level: SlackingLevel;
}

export interface GaugeState {
  value: number;
  max: number;
  /** 今回のサボりが続いている秒数。仕事中は 0 */
  slackTime: number;
}

export interface GameState {
  boss: BossState;
  player: PlayerMode;
  score: ScoreState;
  gauge: GaugeState;
  over: GameOverReason | null;
}

export type GameEvent =
  | { type: 'phase'; phase: BossPhase }
  | { type: 'bossLeft' }
  | { type: 'slackStart' }
  | { type: 'slackStop' }
  | { type: 'levelUp'; level: SlackingLevel }
  /** stage: 1=遠い 2=近づく 3=かなり近い。loudness: 0..1 */
  | { type: 'footstep'; stage: number; loudness: number }
  | { type: 'gameOver'; reason: GameOverReason };
