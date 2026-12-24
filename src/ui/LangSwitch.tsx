import type { Session, UiState } from '../app/session';

/** 言語の切り替え。いまの言語が読めない人のために、切り替え先の言葉で書く */
export function LangSwitch({ session, ui }: { session: Session; ui: UiState }) {
  const to = ui.lang === 'ja' ? 'en' : 'ja';
  return (
    <button type="button" className="lang" lang={to} onClick={() => session.setLang(to)}>
      {to === 'en' ? 'English' : '日本語'}
    </button>
  );
}
