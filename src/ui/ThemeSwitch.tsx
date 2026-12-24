import type { Session, UiState } from '../app/session';
import { THEMES } from '../config/themes';

/** 舞台の切り替え。スワイプできることの目印と、PCでの操作を兼ねる */
export function ThemeSwitch({ session, ui }: { session: Session; ui: UiState }) {
  const now = THEMES.findIndex((t) => t.id === ui.theme);
  const prev = THEMES[now - 1];
  const next = THEMES[now + 1];
  return (
    <nav className="themes" aria-label="舞台を選ぶ">
      {prev && <button type="button" onClick={() => session.setTheme(prev.id)}>‹ {prev.place}へ</button>}
      {next && <button type="button" className="next" onClick={() => session.setTheme(next.id)}>{next.place}へ ›</button>}
    </nav>
  );
}
