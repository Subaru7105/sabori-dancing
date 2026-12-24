const TIMEOUT = 8000;

export class RpcError extends Error {
  constructor(fn: string, readonly status: number) {
    super(`${fn}: ${status}`);
  }
}

/** 接続先が設定されているか */
export const online = Boolean(__RANKING_URL__ && __RANKING_KEY__);

/** Supabase の関数を呼ぶ */
export async function rpc<T>(fn: string, args: object = {}): Promise<T> {
  const res = await fetch(`${__RANKING_URL__}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: __RANKING_KEY__, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!res.ok) throw new RpcError(fn, res.status);
  // 戻り値のない関数は本文が空になる
  const body = await res.text();
  return (body ? JSON.parse(body) : undefined) as T;
}
