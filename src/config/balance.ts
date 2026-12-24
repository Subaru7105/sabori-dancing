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
    workDrainPerSec: number;
    /** サボり始めてから回復が始まるまで */
    recoverDelay: number;
    recoverPerSec: number;
  };
  score: { perSec: number };
  /** 要素 i は Lv.(i+1) の条件と踊る同僚の人数 */
  levels: readonly { minScore: number; dancers: number }[];
  /**
   * 足音の段階。until は予告時間に対する割合、interval は足音の間隔。
   * 最後の段階を過ぎると足音が止まり、ドアが開くまでが最終警告になる。
   */
  footsteps: readonly { until: number; interval: number; loudness: number }[];
}

export const BALANCE: Balance = {
  time: {
    ready: 1.4,
    firstPresent: [4, 6],
    present: [6, 10],
    leaving: 2.8,
    away: [8, 18],
    warning: [3, 4],
    entering: 2.8,
  },
  gauge: { max: 100, workDrainPerSec: 1, recoverDelay: 2, recoverPerSec: 2 },
  score: { perSec: 1 },
  levels: [
    { minScore: 0, dancers: 0 },
    { minScore: 5, dancers: 1 },
    { minScore: 15, dancers: 3 },
    { minScore: 30, dancers: 6 },
    { minScore: 50, dancers: 7 },
    { minScore: 100, dancers: 7 },
  ],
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
export const BPM = 126;
