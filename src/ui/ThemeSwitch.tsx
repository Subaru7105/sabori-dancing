import type { Session, UiState } from '../app/session';
import { THEME_IDS, themeOf } from '../config/themes';
import { useText } from './text';

/** 舞台の切り替え。スワイプできることの目印と、PCでの操作を兼ねる */
export function ThemeSwitch({ session, ui }: { session: Session; ui: UiState }) {
  const t = useText();
  const now = THEME_IDS.indexOf(ui.theme);
  const prev = THEME_IDS[now - 1];
  const next = THEME_IDS[now + 1];
  return (
    <nav className="themes" aria-label={t.chooseStage}>
      {prev && <button type="button" onClick={() => session.setTheme(prev)}>‹ {t.goTo(themeOf(prev, t.lang))}</button>}
      {next && <button type="button" className="next" onClick={() => session.setTheme(next)}>{t.goTo(themeOf(next, t.lang))} ›</button>}
    </nav>
  );
}
