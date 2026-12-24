import { load, save } from './storage';

export const NAME_MAX = 12;
const TIMEOUT = 8000;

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

  constructor(
    private readonly url: string,
    private readonly key: string,
  ) {
    this.player = load('player', '') || crypto.randomUUID();
    save('player', this.player);
  }

  /** ゲーム開始の合図。サーバーが時刻を控え、スコアの検証に使う */
  begin() {
    this.run = this.call<string>('start_run').catch(() => null);
  }

  async submit(name: string, score: number): Promise<SubmitResult> {
    const run = await this.run;
    if (!run) throw new Error('開始の記録がありません');
    const result = await this.call<SubmitResult>('submit_score', {
      p_run: run, p_player: this.player, p_name: name, p_score: score,
    });
    this.remember(name);
    return result;
  }

  fetch(): Promise<RankingData> {
    return this.call<RankingData>('get_ranking', { p_player: this.player });
  }

  async rename(name: string) {
    await this.call('rename_player', { p_player: this.player, p_name: name });
    this.remember(name);
  }

  private remember(name: string) {
    this.name = name;
    save('name', name);
  }

  private async call<T>(fn: string, args: object = {}): Promise<T> {
    const res = await fetch(`${this.url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: this.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!res.ok) throw new Error(`${fn}: ${res.status}`);
    // 戻り値のない関数は本文が空になる
    const body = await res.text();
    return (body ? JSON.parse(body) : undefined) as T;
  }
}
