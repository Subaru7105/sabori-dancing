import { useCallback, useEffect, useRef, useState } from 'react';
import type { Ranking, SubmitResult } from '../app/ranking';
import { NameForm } from './NameForm';
import { useText } from './text';

type State = { step: 'input' } | { step: 'sending' } | { step: 'done'; result: SubmitResult } | { step: 'failed'; name: string };

/** 結果画面での登録。初回だけ名前を聞き、次からは自動で送る */
export function RankingEntry({ ranking, score }: { ranking: Ranking; score: number }) {
  const t = useText();
  const [state, setState] = useState<State>({ step: ranking.name ? 'sending' : 'input' });
  const sent = useRef(false);

  const send = useCallback((name: string) => {
    setState({ step: 'sending' });
    ranking.submit(name, score).then(
      (result) => setState({ step: 'done', result }),
      () => setState({ step: 'failed', name }),
    );
  }, [ranking, score]);

  useEffect(() => {
    if (sent.current || !ranking.name) return;
    sent.current = true;
    ranking.submit(ranking.name, score).then(
      (result) => setState({ step: 'done', result }),
      () => setState({ step: 'failed', name: ranking.name }),
    );
  }, [ranking, score]);

  if (state.step === 'input') return <NameForm initial="" action={t.register} busy={false} onSubmit={send} />;
  if (state.step === 'failed') {
    return (
      <p className="entry" role="status">
        {t.registerFailed}
        <button type="button" className="link" onClick={() => send(state.name)}>{t.sendAgain}</button>
      </p>
    );
  }
  return (
    <p className="entry" role="status">
      {state.step === 'sending' ? t.registering : (
        <>
          {t.now} <strong>{t.place(state.result.rank.toLocaleString())}</strong>
          {state.result.best > score && t.yourBest(state.result.best.toLocaleString())}
        </>
      )}
    </p>
  );
}
