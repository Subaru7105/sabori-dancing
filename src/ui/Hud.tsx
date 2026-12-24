import type { UiState } from '../app/session';

const LEVEL_NAMES = ['こっそり', 'つられ始め', 'ざわざわ', '職場崩壊', 'フィーバー', '社内フェス'];

export function Hud({ ui, onPause }: { ui: UiState; onPause: () => void }) {
  return (
    <div className="hud">
      <div className="hud-score">
        <span className="label">サボり</span>
        <output className="score" data-testid="score">{ui.score}</output>
        <span className="best">自己ベスト {ui.best}</span>
      </div>
      <div className="hud-gauge" data-low={ui.gauge <= 25}>
        <span className="label">体力 {ui.gauge}</span>
        <div className="bar" role="meter" aria-label="体力" aria-valuemin={0} aria-valuemax={100} aria-valuenow={ui.gauge}>
          <div className="bar-fill" style={{ width: `${ui.gauge}%` }} />
        </div>
      </div>
      <div className="hud-level" key={ui.level} data-testid="level">
        <span className="label">Lv.{ui.level}</span>
        <span>{LEVEL_NAMES[ui.level - 1]}</span>
      </div>
      {ui.screen === 'playing' && !ui.over && (
        <button type="button" className="pause" data-ui onClick={onPause} aria-label="一時停止">
          <i /><i />
        </button>
      )}
    </div>
  );
}
