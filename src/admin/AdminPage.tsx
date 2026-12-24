import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { online } from '../app/rpc';
import { load, save } from '../app/storage';
import { DailyChart } from './DailyChart';
import { explain, fetchStats, type Stats } from './stats';
import { label } from './format';

export function AdminPage() {
  const [key, setKey] = useState(() => load('adminKey', ''));
  const [stats, setStats] = useState<Stats | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const open = useCallback((k: string) => {
    setBusy(true);
    setError('');
    fetchStats(k).then(
      (s) => { setStats(s); save('adminKey', k); },
      (e) => setError(explain(e)),
    ).finally(() => setBusy(false));
  }, []);

  // 前回のキーが残っていれば、入力なしで開く
  useEffect(() => {
    const saved = load('adminKey', '');
    if (saved && online) void Promise.resolve().then(() => open(saved));
  }, [open]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    open(key.trim());
  };
  const logout = () => {
    save('adminKey', '');
    setKey('');
    setStats(null);
    setError('');
  };

  return (
    <main>
      <header>
        <h1>SABORI DANCING 統計</h1>
        {stats && (
          <div className="actions">
            <button type="button" disabled={busy} onClick={() => open(key.trim())}>{busy ? '更新中……' : '更新'}</button>
            <button type="button" onClick={logout}>ログアウト</button>
          </div>
        )}
      </header>
      {!online ? (
        <p>接続先が設定されていません。</p>
      ) : !stats ? (
        <form onSubmit={submit}>
          <label htmlFor="key">管理キー</label>
          <input id="key" type="password" autoComplete="current-password" value={key} onChange={(e) => setKey(e.target.value)} />
          <button type="submit" disabled={busy || !key.trim()}>{busy ? '確認中……' : '開く'}</button>
        </form>
      ) : <Report stats={stats} />}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  );
}

function Report({ stats }: { stats: Stats }) {
  const today = stats.days[stats.days.length - 1];
  const tile = (name: string, value: number, note?: string) => (
    <div>
      <dt>{name}</dt>
      <dd>{value.toLocaleString()}</dd>
      {note && <dd className="note">{note}</dd>}
    </div>
  );
  return (
    <>
      <dl className="tiles">
        {tile('累計ユーザー', stats.users, `うち遊んだ人 ${stats.players.toLocaleString()}`)}
        {tile('今日のユーザー', today.users, `うち新規 ${today.fresh.toLocaleString()}`)}
        {tile('直近7日', stats.week)}
        {tile('直近30日', stats.month)}
        {tile('累計プレイ回数', stats.plays, `今日 ${today.plays.toLocaleString()}`)}
        {tile('ランキング登録者', stats.ranked)}
      </dl>
      <DailyChart days={stats.days} />
      <section>
        <h2>日別の記録</h2>
        <table>
          <thead><tr><th>日付</th><th>ユーザー</th><th>うち新規</th><th>プレイ回数</th></tr></thead>
          <tbody>
            {[...stats.days].reverse().map((d) => (
              <tr key={d.day}>
                <th scope="row">{label(d.day)}</th>
                <td>{d.users.toLocaleString()}</td><td>{d.fresh.toLocaleString()}</td><td>{d.plays.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="note">
        ユーザーはブラウザごとに1人と数えます。同じ人でも、別の端末や、保存データを消したあとは別に数えます。日付は日本時間です。
        {stats.since && `集計は${label(stats.since)}に始まりました。`}
      </p>
    </>
  );
}
