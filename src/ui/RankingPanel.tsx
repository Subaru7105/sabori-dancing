import { useEffect, useState } from 'react';
import type { Ranking, RankingData, RankRow } from '../app/ranking';
import { NameForm } from './NameForm';
import { useText } from './text';

const DAY = {
  ja: new Intl.DateTimeFormat('ja-JP', { year: 'numeric', month: 'numeric', day: 'numeric' }),
  // 数字だけだと、国によって月と日が逆に読まれる
  en: new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
};

function Row({ row }: { row: RankRow }) {
  const t = useText();
  return (
    <tr data-mine={row.mine}>
      <td>{row.rank}</td>
      <td className="name">{row.name}{row.mine && <em>{t.you}</em>}</td>
      <td>{row.score.toLocaleString()}</td>
      <td className="date">{DAY[t.lang].format(new Date(row.at))}</td>
    </tr>
  );
}

export function RankingPanel({ ranking, onClose }: { ranking: Ranking; onClose: () => void }) {
  const t = useText();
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
      <section className="card ranking" role="dialog" aria-modal="true" aria-label={t.ranking}>
        <h2>{t.rankingHead}</h2>
        {failed ? (
          <p role="status">
            {t.rankingFailed}
            <button type="button" className="link" onClick={() => { setFailed(false); setData(null); setAttempt((n) => n + 1); }}>{t.reload}</button>
          </p>
        ) : !data ? (
          <p role="status">{t.loading}</p>
        ) : data.top.length === 0 ? (
          <p>{t.rankingEmpty}</p>
        ) : (
          <div className="rank-scroll" tabIndex={0} role="group" aria-label={t.top100}>
            <table>
              <thead><tr><th>{t.rank}</th><th className="name">{t.name}</th><th>{t.score}</th><th className="date">{t.date}</th></tr></thead>
              <tbody>
                {data.top.map((r) => <Row key={r.rank} row={r} />)}
                {outside && <Row row={outside} />}
              </tbody>
            </table>
          </div>
        )}
        {rename !== 'closed' && <NameForm initial={ranking.name} action={t.rename} busy={rename === 'busy'} onSubmit={submitName} />}
        {rename === 'failed' && <p role="status">{t.renameFailed}</p>}
        <div className="buttons">
          <button type="button" className="primary" autoFocus onClick={onClose}>{t.close}</button>
          {data?.me && rename === 'closed' && <button type="button" onClick={() => setRename('open')}>{t.rename}</button>}
        </div>
      </section>
    </div>
  );
}
