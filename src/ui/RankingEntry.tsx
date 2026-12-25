import { useCallback, useEffect, useRef, useState } from 'react';
import type { Ranking, SubmitResult } from '../app/ranking';
import { NameForm } from './NameForm';
import { useText } from './text';

type State = { step: 'sending' } | { step: 'failed' } | { step: 'done'; result: SubmitResult };
type Rename = 'closed' | 'open' | 'busy' | 'failed';

/** 結果画面での登録。初めての人も仮の名前で自動的に載せ、名前はあとから変えてもらう */
export function RankingEntry({ ranking, score }: { ranking: Ranking; score: number }) {
  const t = useText();
  const [state, setState] = useState<State>({ step: 'sending' });
  const [rename, setRename] = useState<Rename>('closed');
  const sent = useRef(false);

  const send = useCallback(() => {
    ranking.submit(t.guest, score).then(
      (result) => setState({ step: 'done', result }),
      () => setState({ step: 'failed' }),
    );
  }, [ranking, score, t]);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    send();
  }, [send]);

  const submitName = (name: string) => {
    setRename('busy');
    ranking.rename(name).then(() => setRename('closed'), () => setRename('failed'));
  };

  if (state.step === 'sending') return <p className="entry" role="status">{t.registering}</p>;
  if (state.step === 'failed') {
    return (
      <p className="entry" role="status">
        {t.registerFailed}
        <button type="button" className="link" onClick={() => { setState({ step: 'sending' }); send(); }}>{t.sendAgain}</button>
      </p>
    );
  }
  return (
    <>
      <div className="entry" role="status">
        {t.now} <strong>{t.place(state.result.rank.toLocaleString())}</strong>
        {state.result.best > score && t.yourBest(state.result.best.toLocaleString())}
        {rename === 'closed' && (
          <p className="entry-name">
            {t.registeredAs(ranking.name)}
            <button type="button" className="link" onClick={() => setRename('open')}>{t.rename}</button>
          </p>
        )}
      </div>
      {rename !== 'closed' && <NameForm initial={ranking.name} action={t.rename} busy={rename === 'busy'} onSubmit={submitName} />}
      {rename === 'failed' && <p role="status">{t.renameFailed}</p>}
    </>
  );
}
