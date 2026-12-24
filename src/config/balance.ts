/** ゲームバランスの数値はすべてここで管理する。時間の単位は秒。 */
export type Range = readonly [min: number, max: number];

export interface Balance {
  time: {
    /** 開始の合図からゲームが動き出すまで */
    ready: number;
    /** 最初の在席時間 */
    firstPresent: Range;
    /** 帰還後の在席時間 */
    present: Range;
    /** 上司が立ち上がってからドアが閉まるまで（まだサボれない） */
    leaving: number;
    /** ドアが閉まってから足音が聞こえ始めるまで（サボれる） */
    away: Range;
    /** 足音が聞こえ始めてからドアが開くまで（サボれるが危険） */
    warning: Range;
    /** ドアが開いてから上司が着席するまで */
    entering: number;
  };
  gauge: {
    max: number;
    /** Lv.1 で仕事をしているときの減り方 */
    workDrainPerSec: number;
    /** レベルが1上がるごとに、1秒あたりの減りに足す量 */
    workDrainPerLevel: number;
    /** サボり始めてから回復が始まるまで */
    recoverDelay: number;
    recoverPerSec: number;
  };
  /** サボり1秒の得点は perSecPerLevel × レベル */
  score: { perSecPerLevel: number };
  /** ギリギリ回避。within は、仕事に戻ってからドアが開くまでの秒数の上限、worth は「サボり何秒分の得点か」、heal は体力の回復量 */
  dodge: {
    /** 直前に短く押すだけの稼ぎを防ぐため、これだけ続けてサボっていた場合に限る */
    minSlack: number;
    god: { within: number; worth: number; heal: number };
    close: { within: number; worth: number; heal: number };
    /** 神回避が続くと得点が2倍、3倍……になる。その上限 */
    maxStreak: number;
  };
  /** 要素 i は Lv.(i+1) の条件と踊る同僚の人数 */
  levels: readonly { minScore: number; dancers: number }[];
  /** levels を超えたあとは、サボりこの秒数ごとに1レベルずつ上限なく上がる */
  endlessLevelSeconds: number;
  /**
   * 足音の段階。until は予告時間に対する割合、interval は足音の間隔。
   * 最後の段階を過ぎると足音が止まり、ドアが開くまでが最終警告になる。
   */
  footsteps: readonly { until: number; interval: number; loudness: number }[];
}

export const BALANCE: Balance = {
  time: {
    ready: 1.4,
    firstPresent: [2.5, 4],
    present: [3, 6],
    leaving: 2.2,
    away: [5, 12],
    warning: [3, 4],
    entering: 2.2,
  },
  gauge: { max: 100, workDrainPerSec: 1, workDrainPerLevel: 0.35, recoverDelay: 2, recoverPerSec: 2 },
  score: { perSecPerLevel: 10 },
  dodge: { minSlack: 1, god: { within: 0.5, worth: 5, heal: 40 }, close: { within: 1, worth: 2, heal: 0 }, maxStreak: 5 },
  levels: [
    { minScore: 0, dancers: 0 },
    { minScore: 10, dancers: 1 },
    { minScore: 50, dancers: 3 },
    { minScore: 140, dancers: 6 },
    { minScore: 300, dancers: 7 },
    { minScore: 550, dancers: 7 },
  ],
  endlessLevelSeconds: 5,
  footsteps: [
    { until: 0.4, interval: 0.6, loudness: 0.3 },
    { until: 0.66, interval: 0.36, loudness: 0.6 },
    { until: 0.84, interval: 0.17, loudness: 1 },
  ],
};

/** ミラーボールとBGMが出るレベル / オフィスがクラブ化するレベル */
export const LEVEL_CHAOS = 4;
export const LEVEL_DISCO = 5;
export const LEVEL_CLUB = 6;
/** 仕事に戻るときの高速移動にかかる秒数。見た目と音だけで、判定は離した瞬間に終わっている */
export const DASH_TIME = 0.3;
