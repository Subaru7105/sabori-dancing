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
/** 回避の出来。god は神回避 */
export type DodgeRank = 'close' | 'god';
export type GameOverReason = 'caught' | 'overwork';
/** 1以上で上限なし。条件は config/balance.ts の levels と endlessLevelSeconds */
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
  /** 見つからずに、上司が戻ってきた回数。一緒に踊る人数を決める */
  returns: number;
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
  /** streak: 神回避が何回続いたか。close では 0 */
  | { type: 'dodge'; rank: DodgeRank; points: number; heal: number; streak: number }
  | { type: 'gameOver'; reason: GameOverReason };
