import { useEffect, useState } from 'react';
import type { Ranking, RankingData, RankRow } from '../app/ranking';
import { NameForm } from './NameForm';

const day = new Intl.DateTimeFormat('ja-JP', { year: 'numeric', month: 'numeric', day: 'numeric' });

function Row({ row }: { row: RankRow }) {
  return (
    <tr data-mine={row.mine}>
      <td>{row.rank}</td>
      <td className="name">{row.name}{row.mine && <em>あなた</em>}</td>
      <td>{row.score.toLocaleString()}</td>
      <td className="date">{day.format(new Date(row.at))}</td>
    </tr>
  );
}

export function RankingPanel({ ranking, onClose }: { ranking: Ranking; onClose: () => void }) {
  const [data, setData] = useState<RankingData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [rename, setRename] = useState<'closed' | 'open' | 'busy' | 'failed'>('closed');

  useEffect(() => {
    let live = true;
    ranking.fetch().then(
      (d) => { if (live) { setData(d); setFailed(false); } },
      () => { if (live) setFailed(true); },
    );
    return () => { live = false; };
  }, [ranking, attempt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submitName = (name: string) => {
    setRename('busy');
    ranking.rename(name).then(
      () => { setRename('closed'); setAttempt((n) => n + 1); },
      () => setRename('failed'),
    );
  };

  const outside = data?.me && !data.top.some((r) => r.mine) ? data.me : null;
  return (
    <div className="overlay" data-ui>
      <section className="card ranking" role="dialog" aria-modal="true" aria-label="ランキング">
        <h2>サボりランキング</h2>
        {failed ? (
          <p role="status">
            ランキングを読み込めませんでした。
            <button type="button" className="link" onClick={() => { setFailed(false); setData(null); setAttempt((n) => n + 1); }}>読み込み直す</button>
          </p>
        ) : !data ? (
          <p role="status">読み込み中……</p>
        ) : data.top.length === 0 ? (
          <p>まだ誰もサボっていません。最初の1人になれます。</p>
        ) : (
          <div className="rank-scroll" tabIndex={0} role="group" aria-label="上位100人">
            <table>
              <thead><tr><th>順位</th><th className="name">名前</th><th>スコア</th><th className="date">日付</th></tr></thead>
              <tbody>
                {data.top.map((r) => <Row key={r.rank} row={r} />)}
                {outside && <Row row={outside} />}
              </tbody>
            </table>
          </div>
        )}
        {rename !== 'closed' && <NameForm initial={ranking.name} action="名前を変える" busy={rename === 'busy'} onSubmit={submitName} />}
        {rename === 'failed' && <p role="status">名前を変えられませんでした。</p>}
        <div className="buttons">
          <button type="button" className="primary" autoFocus onClick={onClose}>閉じる</button>
          {data?.me && rename === 'closed' && <button type="button" onClick={() => setRename('open')}>名前を変える</button>}
        </div>
      </section>
    </div>
  );
}
