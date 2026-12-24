import type { UiState } from '../app/session';
import { levelName } from './levelNames';

export function Hud({ ui, onPause }: { ui: UiState; onPause: () => void }) {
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
      <div className="hud-level" key={ui.level} data-testid="level">
        <span className="label">Lv.{ui.level}</span>
        <span>{levelName(ui.level)}</span>
      </div>
      {ui.screen === 'playing' && !ui.over && (
        <button type="button" className="pause" data-ui onClick={onPause} aria-label="一時停止">
          <i /><i />
        </button>
      )}
    </div>
  );
}
