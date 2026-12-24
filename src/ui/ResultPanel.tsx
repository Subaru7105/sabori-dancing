import type { Session, UiState } from '../app/session';

const RESULT = {
  caught: { stamp: '現行犯', message: '上司に見つかった！' },
  overwork: { stamp: '過労', message: '働きすぎて倒れてしまった……' },
};

export function ResultPanel({ session, ui }: { session: Session; ui: UiState }) {
  const { stamp, message } = RESULT[ui.over ?? 'caught'];
  return (
    <div className="overlay" data-ui>
      <section className="card result" role="dialog" aria-modal="true" aria-label="結果">
        <span className="stamp" aria-hidden="true">{stamp}</span>
        <h2>{message}</h2>
        <dl>
          <div className="final"><dt>今回のサボり</dt><dd data-testid="final">{ui.score}</dd></div>
          <div><dt>自己ベスト</dt><dd>{ui.best}{ui.newBest && <em>更新！</em>}</dd></div>
        </dl>
        <div className="buttons">
          <button type="button" className="primary" autoFocus onClick={() => session.start()}>もう一度</button>
          <button type="button" onClick={() => session.toTitle()}>タイトルへ</button>
        </div>
      </section>
    </div>
  );
}
