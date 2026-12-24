import { rpc, RpcError } from '../app/rpc';

export interface Day {
  /** 日本時間の日付 (YYYY-MM-DD) */
  day: string;
  users: number;
  /** users のうち、その日に初めて来た人 */
  fresh: number;
  plays: number;
}
export interface Stats {
  since: string | null;
  users: number;
  players: number;
  week: number;
  month: number;
  plays: number;
  ranked: number;
  /** 直近30日。古い順で、最後が今日 */
  days: Day[];
}

export const fetchStats = (key: string) => rpc<Stats>('get_stats', { p_key: key });

export function explain(e: unknown): string {
  const status = e instanceof RpcError ? e.status : 0;
  if (status === 401 || status === 403) return '管理キーが違います。';
  if (status === 404) return 'データベースの準備がまだです。supabase/migrations の stats.sql を実行してください。';
  return '読み込めませんでした。通信状態を確かめて、もう一度お試しください。';
}

/** 目盛りの上端。人数なので、中央の目盛りも整数になる切りのよい偶数にする */
export function axisTop(max: number): number {
  for (let unit = 1; ; unit *= 10) {
    for (const step of [2, 4, 6, 8, 10]) if (max <= step * unit) return step * unit;
  }
}
