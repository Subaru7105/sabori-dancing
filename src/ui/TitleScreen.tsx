import { useState } from 'react';
import type { Session, UiState } from '../app/session';
import { trackOf } from '../config/tracks';
import { VolumeSettings } from './VolumeSettings';

export function TitleScreen({ session, ui, onRanking }: { session: Session; ui: UiState; onRanking: () => void }) {
  const [settings, setSettings] = useState(false);
  return (
    <div className="title-menu">
      <p>足音が聞こえたら、すぐに仕事に戻れ！</p>
      <p className="title-song">♪ {ui.titleMusic ? trackOf(ui.track).title : 'タップでBGM'}</p>
      <div className="buttons">
        <button type="button" className="primary" onClick={() => session.start()}>出勤する</button>
        {session.ranking && <button type="button" onClick={onRanking}>ランキング</button>}
        <button type="button" aria-expanded={settings} onClick={() => setSettings(!settings)}>サウンド設定</button>
      </div>
      {settings ? <VolumeSettings session={session} ui={ui} /> : ui.best > 0 && <p className="best">自己ベスト {ui.best.toLocaleString()}</p>}
    </div>
  );
}
