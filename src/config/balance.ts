/** ゲームバランスの数値はすべてここで管理する。時間の単位は秒。 */
export type Range = readonly [min: number, max: number];

/** 曲の拍に乗せた足音の型。steps は足音を鳴らす拍、door はドアが開く拍 */
export interface Phrase {
  steps: readonly number[];
  door: number;
  /** フェイントで、何歩目を最後に引き返すか。0から数える */
  turn?: number;
}

/** 不意打ち。from 回戻ったあとから、chance の確率で起きる */
interface Surprise {
  from: number;
  chance: number;
  /** ドアの外にいる秒数 */
  away: Range;
  phrase: Phrase;
}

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
    /** ドアが開いてから上司が着席するまで */
    entering: number;
  };
  gauge: {
    max: number;
    /** Lv.1 で仕事をしているときの減り方 */
    workDrainPerSec: number;
    /** レベルが1上がるごとに、1秒あたりの減りに足す量 */
    workDrainPerLevel: number;
    /** 減り方の上限。神回避を続ければ、レベルがいくつでも体力が持つ値にする */
    workDrainMax: number;
    /** サボり始めてから回復が始まるまで */
    recoverDelay: number;
    recoverPerSec: number;
  };
  /** サボり1秒の得点は perSecPerLevel × レベル */
  score: { perSecPerLevel: number };
  /** ギリギリ回避。within は、仕事に戻ってからドアが開くまでの拍数の上限、worth は「サボり何秒分の得点か」、heal は体力の回復量 */
  dodge: {
    /** 直前に短く押すだけの稼ぎを防ぐため、これだけ続けてサボっていた場合に限る */
    minSlack: number;
    god: { within: number; worth: number; heal: number };
    close: { within: number; worth: number; heal: number };
    /** 神回避が続くと得点が2倍、3倍……になる。その上限 */
    maxStreak: number;
  };
  /** 要素 i は Lv.(i+1) になるスコア */
  levels: readonly { minScore: number }[];
  /** levels を超えたあとは、サボりこの秒数ごとに1レベルずつ上限なく上がる */
  endlessLevelSeconds: number;
  /** 足音。最初は普通に歩いて戻り、until 回戻ったあとは、流れている曲の拍に合わせた不規則な型になる */
  footsteps: {
    walk: {
      until: number;
      /** 足音が聞こえ始めてからドアが開くまで */
      duration: Range;
      /** 初めての人が慣れるための猶予。要素 i は、上司が i 回戻ったあとの足音に足す秒数 */
      grace: readonly number[];
      /** until は duration に対する割合、interval は足音の間隔。最後の段階を過ぎると、足音が止まってドアの前に立つ */
      stages: readonly { until: number; interval: number; loudness: number }[];
    };
    /** 型の始まりをそろえる拍数。2なら半小節ごと */
    grid: number;
    /** 予告が始まってから1歩目までの最短の秒数。BGMが下がりきるのを待つ */
    minLead: number;
    /** ドアが開くまでの残りがこの拍数以下になるたびに、足音が1段階近くなる */
    near: readonly number[];
    /** 段階ごとの大きさ */
    loudness: readonly number[];
    /**
     * 不規則な型。毎回この中から選ぶ。
     * どの型も「最後の1歩 → 1拍休み → ドア」で終わらせ、休みで離せばよいと耳で覚えられるようにする
     */
    phrases: readonly Phrase[];
    /** ドアを出てすぐ、駆け足で戻ってくる。続けては起きない */
    dash: Surprise;
    /** 途中まで来て引き返す。away 秒後に、あらためて本物の予告が来る。一番大きい足音までは鳴らさないので、耳で見破れる */
    feint: Surprise;
  };
}

/** 足音に慣れるための回数。この間は足音を長くし、離しどきを文字でも教える */
export const LESSONS = 3;
/** 上司がこの回数戻ったら、普通に歩いて戻るのをやめ、不規則な足音に変える。同僚が全員そろう頃 */
export const IRREGULAR = 7;

export const BALANCE: Balance = {
  time: {
    ready: 1.4,
    firstPresent: [2.5, 4],
    present: [2, 3.5],
    leaving: 2.2,
    away: [4, 8],
    entering: 2.2,
  },
  gauge: { max: 100, workDrainPerSec: 1, workDrainPerLevel: 0.17, workDrainMax: 5, recoverDelay: 2, recoverPerSec: 2 },
  score: { perSecPerLevel: 10 },
  dodge: { minSlack: 1, god: { within: 1.3, worth: 5, heal: 40 }, close: { within: 2.3, worth: 2, heal: 0 }, maxStreak: 5 },
  levels: [
    { minScore: 0 },
    { minScore: 10 },
    { minScore: 50 },
    { minScore: 140 },
    { minScore: 300 },
    { minScore: 550 },
  ],
  endlessLevelSeconds: 5,
  footsteps: {
    walk: {
      until: IRREGULAR,
      duration: [3, 4],
      grace: [2, 1.5, 1],
      stages: [
        { until: 0.4, interval: 0.6, loudness: 0.3 },
        { until: 0.66, interval: 0.36, loudness: 0.6 },
        { until: 0.84, interval: 0.17, loudness: 1 },
      ],
    },
    grid: 2,
    minLead: 0.06,
    near: [6, 3],
    loudness: [0.3, 0.6, 1],
    phrases: [
      // 間をためて、最後に駆け込む
      { steps: [0, 2, 4, 5, 5.5, 6], door: 8 },
      // 跳ねる
      { steps: [0, 1.5, 3, 4.5, 6], door: 8 },
      // 途中で立ち止まる
      { steps: [0, 1, 2, 5, 5.5, 6], door: 8 },
    ],
    dash: { from: 9, chance: 0.3, away: [1, 1.6], phrase: { steps: [0, 0.5, 1, 1.5, 2], door: 4 } },
    feint: { from: 11, chance: 0.3, away: [1.5, 3], phrase: { steps: [0, 1, 2, 3, 5, 6, 7], door: 8, turn: 3 } },
  },
};

/**
 * 一緒に踊る同僚の最大人数。上司が無事に戻ってくるたびに1人ずつ増え、全員そろうとパーティーになる。
 * 以下は演出が加わる人数: コピー機などの暴走 / ミラーボール / 全員そろったクラブ
 */
export const CREW_MAX = 7;
export const CREW_CHAOS = 3;
export const CREW_DISCO = 5;
/** 仕事に戻るときの高速移動にかかる秒数。見た目と音だけで、判定は離した瞬間に終わっている */
export const DASH_TIME = 0.3;
