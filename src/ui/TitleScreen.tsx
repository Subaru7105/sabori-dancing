import { useState } from 'react';
import type { Session, UiState } from '../app/session';
import { songTitle, themeOf } from '../config/themes';
import { VolumeSettings } from './VolumeSettings';

export function TitleScreen({ session, ui, onRanking }: { session: Session; ui: UiState; onRanking: () => void }) {
  const [settings, setSettings] = useState(false);
  const theme = themeOf(ui.theme);
  return (
    <div className="title-menu">
      <p>足音が聞こえたら、すぐに{theme.work}に戻れ！</p>
      <p className="title-song">♪ {ui.titleMusic ? songTitle(theme, ui.track) : 'タップでBGM'}</p>
      <div className="buttons">
        <button type="button" className="primary" onClick={() => session.start()}>{theme.start}</button>
        {session.ranking && <button type="button" onClick={onRanking}>ランキング</button>}
        <button type="button" aria-expanded={settings} onClick={() => setSettings(!settings)}>サウンド設定</button>
      </div>
      {settings ? <VolumeSettings session={session} ui={ui} /> : ui.best > 0 && <p className="best">自己ベスト {ui.best.toLocaleString()}</p>}
    </div>
  );
}
