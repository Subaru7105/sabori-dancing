import { rpc } from './rpc';
import { load, save } from './storage';

export const NAME_MAX = 12;

export interface RankRow {
  rank: number;
  name: string;
  score: number;
  /** 記録した日時 (ISO 8601) */
  at: string;
  mine: boolean;
}
export interface RankingData {
  top: RankRow[];
  /** 自分の記録。100位より下でも入る */
  me: RankRow | null;
}
export interface SubmitResult {
  rank: number;
  best: number;
}

/** 名前として使える形に整える。使えなければ null。最終判定はサーバー側が行う */
export function cleanName(raw: string): string | null {
  const name = raw.replace(/\s+/g, ' ').trim();
  const length = [...name].length;
  return length >= 1 && length <= NAME_MAX ? name : null;
}

/** オンラインランキングの窓口。通信に失敗しても、ゲームの進行には影響させない */
export class Ranking {
  name: string = load('name', '');
  private readonly player: string;
  private run: Promise<string | null> = Promise.resolve(null);

  constructor() {
    this.player = load('player', '') || crypto.randomUUID();
    save('player', this.player);
  }

  /** ゲーム開始の合図。サーバーが時刻を控え、スコアの検証に使う */
  begin() {
    this.run = rpc<string>('start_run').catch(() => null);
    this.record(true);
  }

  /** 統計のための記録。ページを開いたときと、遊び始めたときに送る。自動操作のブラウザは数えない */
  record(play: boolean) {
    if (navigator.webdriver) return;
    rpc('record_activity', { p_player: this.player, p_play: play }).catch(() => {});
  }

  /** guest は、まだ名前を決めていない人に付ける仮の名前。番号を足して見分けられるようにする */
  async submit(guest: string, score: number): Promise<SubmitResult> {
    if (!this.name) this.remember(`${guest}${Math.floor(1000 + Math.random() * 9000)}`);
    const { name } = this;
    const run = await this.run;
    if (!run) throw new Error('開始の記録がありません');
    return rpc<SubmitResult>('submit_score', { p_run: run, p_player: this.player, p_name: name, p_score: score });
  }

  fetch(): Promise<RankingData> {
    return rpc<RankingData>('get_ranking', { p_player: this.player });
  }

  async rename(name: string) {
    await rpc('rename_player', { p_player: this.player, p_name: name });
    this.remember(name);
  }

  private remember(name: string) {
    this.name = name;
    save('name', name);
  }
}
