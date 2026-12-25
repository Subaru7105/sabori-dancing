import type { UiState } from '../app/session';
import { LESSONS } from '../config/balance';
import { songTitle, themeOf } from '../config/themes';
import { useText, type Text } from './text';

function label(ui: UiState, t: Text): [string, string] {
  if (ui.over) return [t.over, ''];
  const theme = themeOf(ui.theme, t.lang);
  const song = `♪ ${songTitle(ui.track, ui.theme, t.lang)}`;
  if (ui.slacking && ui.phase === 'RETURN_WARNING' && ui.returns < LESSONS) return [t.slacking, t.rhythm];
  if (ui.slacking) return [t.slacking, ui.returns > 0 ? song : t.letGo(theme)];
  if (ui.canSlack) return [t.slackOff, t.whileHolding];
  if (ui.phase === 'READY') return [t.ready, t.waitLeave(theme)];
  if (ui.phase === 'BOSS_AWAY') return [t.soon, t.waitDoor(theme)];
  if (ui.canPickTrack) return [theme.working, t.pickSong(song)];
  return [theme.working, t.watched(theme)];
}

/** 実際の入力は画面全体で受けるため、これは目印だけを担う */
export function GameControls({ ui }: { ui: UiState }) {
  const [main, sub] = label(ui, useText());
  return (
    <div className="sabori" data-testid="sabori" data-ready={ui.canSlack} data-on={ui.slacking && !ui.over}>
      <strong>{main}</strong>
      <span>{sub}</span>
    </div>
  );
}
