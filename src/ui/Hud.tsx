import type { Session, UiState } from '../app/session';
import { moodName, themeOf } from '../config/themes';
import { Hallway } from './Hallway';

export function Hud({ session, ui }: { session: Session; ui: UiState }) {
  return (
    <div className="hud">
      <div className="hud-score">
        <span className="label">サボり</span>
        <output className="score" data-testid="score">{ui.score.toLocaleString()}</output>
        <span className="best">自己ベスト {ui.best.toLocaleString()}</span>
      </div>
      <div className="hud-gauge" data-low={ui.gauge <= 25}>
        <span className="label">体力 {ui.gauge}</span>
        <div className="bar" role="meter" aria-label="体力" aria-valuemin={0} aria-valuemax={100} aria-valuenow={ui.gauge}>
          <div className="bar-fill" style={{ width: `${ui.gauge}%` }} />
        </div>
      </div>
      <div className="hud-level" key={`${ui.level}/${ui.returns}`} data-testid="level">
        <span className="label">Lv.{ui.level}</span>
        <span>{moodName(themeOf(ui.theme), ui.returns)}</span>
      </div>
      <Hallway session={session} theme={ui.theme} />
      {ui.screen === 'playing' && !ui.over && (
        <button type="button" className="pause" data-ui onClick={() => session.pause()} aria-label="一時停止">
          <i /><i />
        </button>
      )}
    </div>
  );
}
