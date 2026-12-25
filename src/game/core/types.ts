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

/** いま流れている曲 */
export interface Tempo {
  /** 1拍の秒数 */
  beat: number;
  /** 曲の頭からの拍数。流れていなければ null */
  position: number | null;
}

export interface Footstep {
  /** 予告開始からの秒数 */
  at: number;
  /** 1=遠い 2=近づく 3=かなり近い */
  stage: number;
  loudness: number;
  /** 廊下のどこにいるか。0=端 1=ドアの前 */
  near: number;
}

/** 上司が戻ってくる予告。始まった時点で、終わりまでの足音がすべて決まっている */
export interface Warning {
  beat: number;
  steps: readonly Footstep[];
  duration: number;
  /** ドアを開けずに引き返す */
  feint: boolean;
  /** 普通に歩いて戻るときの、ドアの前に着く秒数。曲の拍に合わせて1歩ずつ近づくときは null */
  arrival: number | null;
}

export interface GameState {
  boss: BossState;
  player: PlayerMode;
  score: ScoreState;
  gauge: GaugeState;
  /** 今の、または直前の予告 */
  warning: Warning | null;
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
  | { type: 'footstep'; stage: number }
  /** 上司が途中で引き返し始めた */
  | { type: 'feint' }
  /** streak: 神回避が何回続いたか。close では 0 */
  | { type: 'dodge'; rank: DodgeRank; points: number; heal: number; streak: number }
  | { type: 'gameOver'; reason: GameOverReason };
