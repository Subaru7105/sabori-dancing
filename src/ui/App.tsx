import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { Session } from '../app/session';
import { GameControls } from './GameControls';
import { Hud } from './Hud';
import { PausePanel } from './PausePanel';
import { RankingPanel } from './RankingPanel';
import { ResultPanel } from './ResultPanel';
import { Stage } from './Stage';
import { TitleScreen } from './TitleScreen';
import { useHoldInput } from './useHoldInput';

export function App({ session }: { session: Session }) {
  const ui = useSyncExternalStore(session.subscribe, session.getUi);
  useEffect(() => session.mount(), [session]);
  const [rankingOpen, setRankingOpen] = useState(false);
  const openRanking = useCallback(() => setRankingOpen(true), []);
  const closeRanking = useCallback(() => setRankingOpen(false), []);
  const playing = ui.screen === 'playing' && !ui.paused;
  const hold = useHoldInput(session, playing);

  return (
    <main className="app" data-screen={ui.screen} {...hold} onClick={() => session.playTitle()}>
      <header className="top">
        {ui.screen === 'title' ? <TitleHead /> : <Hud ui={ui} onPause={() => session.pause()} />}
      </header>
      <Stage session={session} silent={ui.volumes.sfx === 0} playing={ui.screen === 'playing'} />
      <footer className="bottom">
        {ui.screen === 'title' ? <TitleScreen session={session} ui={ui} onRanking={openRanking} /> : <GameControls ui={ui} />}
      </footer>
      {ui.paused && <PausePanel session={session} ui={ui} />}
      {ui.screen === 'result' && <ResultPanel session={session} ui={ui} onRanking={openRanking} />}
      {rankingOpen && session.ranking && <RankingPanel ranking={session.ranking} onClose={closeRanking} />}
    </main>
  );
}

function TitleHead() {
  return (
    <div className="title-head">
      <h1>SABORI DANCING</h1>
      <p>上司がいない間にサボれ！</p>
    </div>
  );
}
