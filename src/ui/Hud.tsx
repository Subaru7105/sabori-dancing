import type { Session, UiState } from '../app/session';
import { moodName, themeOf } from '../config/themes';
import { Hallway } from './Hallway';
import { useText } from './text';

export function Hud({ session, ui }: { session: Session; ui: UiState }) {
  const t = useText();
  return (
    <div className="hud">
      <div className="hud-score">
        <span className="label">{t.slack}</span>
        <output className="score" data-long={ui.score >= 1e6} data-testid="score">{ui.score.toLocaleString()}</output>
        <span className="best">{t.best} {ui.best.toLocaleString()}</span>
      </div>
      <div className="hud-gauge" data-low={ui.gauge <= 25}>
        <span className="label">{t.stamina} {ui.gauge}</span>
        <div className="bar" role="meter" aria-label={t.stamina} aria-valuemin={0} aria-valuemax={100} aria-valuenow={ui.gauge}>
          <div className="bar-fill" style={{ width: `${ui.gauge}%` }} />
        </div>
      </div>
      <div className="hud-level" key={`${ui.level}/${ui.returns}`} data-testid="level">
        <span className="label">Lv.{ui.level}</span>
        <span>{moodName(themeOf(ui.theme, t.lang), ui.returns)}</span>
      </div>
      <Hallway session={session} theme={ui.theme} />
      {ui.screen === 'playing' && !ui.over && (
        <button type="button" className="pause" data-ui onClick={() => session.pause()} aria-label={t.pause}>
          <i /><i />
        </button>
      )}
    </div>
  );
}
