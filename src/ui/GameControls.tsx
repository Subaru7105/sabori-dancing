import type { UiState } from '../app/session';

function label(ui: UiState): [string, string] {
  if (ui.over) return ['……', ''];
  if (ui.slacking) return ['サボり中！', '離すと仕事に戻る'];
  if (ui.canSlack) return ['サボる', '押している間だけ'];
  if (ui.phase === 'READY') return ['よーい……', '上司が席を立つのを待て'];
  if (ui.phase === 'BOSS_AWAY') return ['もうすぐ……', 'ドアが閉まるまで仕事'];
  return ['仕事中', '上司がいる間はサボれない'];
}

/** 実際の入力は画面全体で受けるため、これは目印だけを担う */
export function GameControls({ ui }: { ui: UiState }) {
  const [main, sub] = label(ui);
  return (
    <div className="sabori" data-testid="sabori" data-ready={ui.canSlack} data-on={ui.slacking && !ui.over}>
      <strong>{main}</strong>
      <span>{sub}</span>
    </div>
  );
}
