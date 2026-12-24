import type { Session, UiState } from '../app/session';
import { levelName, themeOf } from '../config/themes';
import { nextTitle, titleOf } from '../config/titles';
import { ending } from './ending';
import { RankingEntry } from './RankingEntry';
import { shareUrl } from './share';

export function ResultPanel({ session, ui, onRanking }: { session: Session; ui: UiState; onRanking: () => void }) {
  const theme = themeOf(ui.theme);
  const title = titleOf(ui.score);
  const next = nextTitle(ui.score);
  return (
    <div className="overlay" data-ui>
      <section className="card result" role="dialog" aria-modal="true" aria-label="結果">
        <span className="stamp" data-title={title !== null}>{title?.name ?? (ui.over === 'overwork' ? theme.exhausted.stamp : '現行犯')}</span>
        <h2>{ending(ui)}</h2>
        <dl>
          <div className="final"><dt>今回のサボり</dt><dd data-testid="final">{ui.score.toLocaleString()}</dd></div>
          <div><dt>到達レベル</dt><dd>Lv.{ui.level} {levelName(theme, ui.level)}</dd></div>
          <div><dt>自己ベスト</dt><dd>{ui.best.toLocaleString()}{ui.newBest && <em>更新！</em>}</dd></div>
        </dl>
        {next && <p className="next">「{next.name}」まで あと {(next.minScore - ui.score).toLocaleString()}点</p>}
        {session.ranking && ui.score > 0 && <RankingEntry ranking={session.ranking} score={ui.score} />}
        <div className="buttons">
          <button type="button" className="primary" autoFocus onClick={() => session.start()}>もう一度</button>
          {session.ranking && <button type="button" onClick={onRanking}>ランキング</button>}
          <button type="button" onClick={() => session.toTitle()}>タイトルへ</button>
        </div>
        <a className="share" href={shareUrl(ui, new URL(window.location.href))} target="_blank" rel="noopener noreferrer">
          Xに投稿する
        </a>
      </section>
    </div>
  );
}
