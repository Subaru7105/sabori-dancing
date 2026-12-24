import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { Session } from '../app/session';
import { themeOf, type ThemeId } from '../config/themes';
import { GameControls } from './GameControls';
import { Hud } from './Hud';
import { LangSwitch } from './LangSwitch';
import { PausePanel } from './PausePanel';
import { RankingPanel } from './RankingPanel';
import { ResultPanel } from './ResultPanel';
import { Stage } from './Stage';
import { TitleScreen } from './TitleScreen';
import { TextContext, textOf, useText } from './text';
import { ThemeSwitch } from './ThemeSwitch';
import { useHoldInput } from './useHoldInput';
import { useSwipe } from './useSwipe';

export function App({ session }: { session: Session }) {
  const ui = useSyncExternalStore(session.subscribe, session.getUi);
  useEffect(() => session.mount(), [session]);
  useEffect(() => { document.documentElement.lang = ui.lang; }, [ui.lang]);
  const [rankingOpen, setRankingOpen] = useState(false);
  const openRanking = useCallback(() => setRankingOpen(true), []);
  const closeRanking = useCallback(() => setRankingOpen(false), []);
  const playing = ui.screen === 'playing' && !ui.paused;
  const hold = useHoldInput(session, playing);

  const swipe = useSwipe({
    onSwipe: (to) => session.moveTheme(to === 'left' ? 1 : -1),
    onTap: () => session.toggleTitle(),
  });
  const title = ui.screen === 'title';

  // 操作の受け口はどちらか一方だけにする
  return (
    <TextContext value={textOf(ui.lang)}>
      <main className="app" data-screen={ui.screen} {...(title ? swipe : hold)}>
        <header className="top">
          {title ? <TitleHead theme={ui.theme} /> : <Hud session={session} ui={ui} />}
        </header>
        <Stage session={session} silent={ui.volumes.sfx === 0} playing={ui.screen === 'playing'} theme={ui.theme}>
          {title && <LangSwitch session={session} ui={ui} />}
          {title && <ThemeSwitch session={session} ui={ui} />}
        </Stage>
        <footer className="bottom">
          {title ? <TitleScreen session={session} ui={ui} onRanking={openRanking} /> : <GameControls ui={ui} />}
        </footer>
        {ui.paused && <PausePanel session={session} ui={ui} />}
        {ui.screen === 'result' && <ResultPanel session={session} ui={ui} onRanking={openRanking} />}
        {rankingOpen && session.ranking && <RankingPanel ranking={session.ranking} onClose={closeRanking} />}
      </main>
    </TextContext>
  );
}

function TitleHead({ theme }: { theme: ThemeId }) {
  const t = useText();
  return (
    <div className="title-head">
      <h1>SABORI DANCING</h1>
      <p>{t.tagline(themeOf(theme, t.lang))}</p>
    </div>
  );
}
