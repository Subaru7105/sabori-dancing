import type { Session, UiState } from '../app/session';
import { moodName, themeOf } from '../config/themes';
import { nextTitle, titleOf } from '../config/titles';
import { ending } from './ending';
import { RankingEntry } from './RankingEntry';
import { shareUrl } from './share';
import { useText } from './text';

export function ResultPanel({ session, ui, onRanking }: { session: Session; ui: UiState; onRanking: () => void }) {
  const t = useText();
  const theme = themeOf(ui.theme, t.lang);
  const title = titleOf(ui.score);
  const next = nextTitle(ui.score);
  return (
    <div className="overlay" data-ui>
      <section className="card result" role="dialog" aria-modal="true" aria-label={t.result}>
        <span className="stamp" data-title={title !== null}>{title?.name[t.lang] ?? (ui.over === 'overwork' ? theme.exhausted.stamp : t.caughtStamp)}</span>
        <h2>{ending(ui)}</h2>
        <dl>
          <div className="final"><dt>{t.finalScore}</dt><dd data-testid="final" data-long={ui.score >= 1e6}>{ui.score.toLocaleString()}</dd></div>
          <div><dt>{t.finalLevel}</dt><dd>Lv.{ui.level} {moodName(theme, ui.returns)}</dd></div>
          <div><dt>{t.best}</dt><dd>{ui.best.toLocaleString()}{ui.newBest && <em>{t.newBest}</em>}</dd></div>
        </dl>
        {next && <p className="next">{t.nextTitle(next.name[t.lang], (next.minScore - ui.score).toLocaleString())}</p>}
        {session.ranking && ui.score > 0 && <RankingEntry ranking={session.ranking} score={ui.score} />}
        <div className="buttons">
          <button type="button" className="primary" autoFocus onClick={() => session.start()}>{t.again}</button>
          {session.ranking && <button type="button" onClick={onRanking}>{t.ranking}</button>}
          <button type="button" onClick={() => session.toTitle()}>{t.toTitle}</button>
        </div>
        <a className="share" href={shareUrl(ui, new URL(window.location.href))} target="_blank" rel="noopener noreferrer">
          {t.share}
        </a>
      </section>
    </div>
  );
}
