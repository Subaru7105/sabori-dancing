import { useState } from 'react';
import type { Session, UiState } from '../app/session';
import { songTitle, themeOf } from '../config/themes';
import { TRACKS, type TrackId } from '../config/tracks';
import { Icon } from './Icon';
import { VolumeSettings } from './VolumeSettings';

export function TitleScreen({ session, ui, onRanking }: { session: Session; ui: UiState; onRanking: () => void }) {
  const [settings, setSettings] = useState(false);
  const theme = themeOf(ui.theme);
  return (
    <div className="title-menu">
      <p>足音が聞こえたら、すぐに{theme.work}に戻れ！</p>
      <button type="button" className="title-song" aria-pressed={ui.titleMusic} onClick={() => session.toggleTitle()}>
        ♪ {ui.titleMusic ? <>{songTitle(theme, ui.titleTrack)}<span>（タップでミュート）</span></> : 'タップでBGM'}
      </button>
      <div className="title-buttons">
        {session.ranking && <button type="button" aria-label="ランキング" title="ランキング" onClick={onRanking}><Icon name="trophy" /></button>}
        <button type="button" className="primary" onClick={() => session.start()}>{theme.start}</button>
        <button type="button" aria-label="サウンド設定" title="サウンド設定" aria-expanded={settings} onClick={() => setSettings(!settings)}><Icon name="sound" /></button>
      </div>
      {settings ? (
        <div className="title-settings" data-ui>
          <VolumeSettings session={session} ui={ui} />
          <label className="song-pick">
            <span>タイトルの曲</span>
            <select value={ui.titleTrack} onChange={(e) => session.setTitleTrack(e.target.value as TrackId)}>
              {TRACKS.map((t) => <option key={t.id} value={t.id}>{songTitle(theme, t.id)}</option>)}
            </select>
          </label>
        </div>
      ) : ui.best > 0 && <p className="best">自己ベスト {ui.best.toLocaleString()}</p>}
    </div>
  );
}
