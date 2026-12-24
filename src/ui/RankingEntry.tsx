import { useCallback, useEffect, useRef, useState } from 'react';
import type { Ranking, SubmitResult } from '../app/ranking';
import { NameForm } from './NameForm';

type State = { step: 'input' } | { step: 'sending' } | { step: 'done'; result: SubmitResult } | { step: 'failed'; name: string };

/** 結果画面での登録。初回だけ名前を聞き、次からは自動で送る */
export function RankingEntry({ ranking, score }: { ranking: Ranking; score: number }) {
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

  if (state.step === 'input') return <NameForm initial="" action="ランキングに登録" busy={false} onSubmit={send} />;
  if (state.step === 'failed') {
    return (
      <p className="entry" role="status">
        ランキングに登録できませんでした。
        <button type="button" className="link" onClick={() => send(state.name)}>もう一度送る</button>
      </p>
    );
  }
  return (
    <p className="entry" role="status">
      {state.step === 'sending' ? 'ランキングに登録中……' : (
        <>
          現在 <strong>{state.result.rank.toLocaleString()}位</strong>
          {state.result.best > score && `（自己ベスト ${state.result.best.toLocaleString()}点）`}
        </>
      )}
    </p>
  );
}
