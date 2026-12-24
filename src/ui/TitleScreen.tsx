import { useState } from 'react';
import type { Session, UiState } from '../app/session';
import { songTitle, themeOf } from '../config/themes';
import { TRACKS, type TrackId } from '../config/tracks';
import { Icon } from './Icon';
import { useText } from './text';
import { VolumeSettings } from './VolumeSettings';

export function TitleScreen({ session, ui, onRanking }: { session: Session; ui: UiState; onRanking: () => void }) {
  const [settings, setSettings] = useState(false);
  const t = useText();
  const theme = themeOf(ui.theme, t.lang);
  return (
    <div className="title-menu">
      <p>{t.rule(theme)}</p>
      <button type="button" className="title-song" aria-pressed={ui.titleMusic} onClick={() => session.toggleTitle()}>
        ♪ {ui.titleMusic ? <>{songTitle(ui.titleTrack, ui.theme, t.lang)}<span>{t.tapToMute}</span></> : t.tapForMusic}
      </button>
      <div className="title-buttons">
        {session.ranking && <button type="button" aria-label={t.ranking} title={t.ranking} onClick={onRanking}><Icon name="trophy" /></button>}
        <button type="button" className="primary" onClick={() => session.start()}>{theme.start}</button>
        <button type="button" aria-label={t.sound} title={t.sound} aria-expanded={settings} onClick={() => setSettings(!settings)}><Icon name="sound" /></button>
      </div>
      {settings ? (
        <div className="title-settings" data-ui>
          <VolumeSettings session={session} ui={ui} />
          <label className="song-pick">
            <span>{t.titleSong}</span>
            <select value={ui.titleTrack} onChange={(e) => session.setTitleTrack(e.target.value as TrackId)}>
              {TRACKS.map(({ id }) => <option key={id} value={id}>{songTitle(id, ui.theme, t.lang)}</option>)}
            </select>
          </label>
        </div>
      ) : ui.best > 0 && <p className="best">{t.best} {ui.best.toLocaleString()}</p>}
    </div>
  );
}
