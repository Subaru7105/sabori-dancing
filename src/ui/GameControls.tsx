import type { UiState } from '../app/session';
import { LEVEL_DISCO } from '../config/balance';
import { trackOf } from '../config/tracks';

function label(ui: UiState): [string, string] {
  if (ui.over) return ['……', ''];
  const song = `♪ ${trackOf(ui.track).title}`;
  if (ui.slacking) return ['サボり中！', ui.level >= LEVEL_DISCO ? song : '離すと仕事に戻る'];
  if (ui.canSlack) return ['サボる', '押している間だけ'];
  if (ui.phase === 'READY') return ['よーい……', '上司が席を立つのを待て'];
  if (ui.phase === 'BOSS_AWAY') return ['もうすぐ……', 'ドアが閉まるまで仕事'];
  if (ui.canPickTrack) return ['仕事中', `タップで選曲 ${song}`];
  return ['仕事中', '上司がいる間はサボれない'];
}

/** 実際の入力は画面全体で受けるため、これは目印だけを担う */
export function GameControls({ ui }: { ui: UiState }) {
  const [main, sub] = label(ui);
  return (
    <div className="sabori" data-testid="sabori" data-sabori data-ready={ui.canSlack} data-on={ui.slacking && !ui.over}>
      <strong>{main}</strong>
      <span>{sub}</span>
    </div>
  );
}
