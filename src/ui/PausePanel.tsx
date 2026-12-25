import type { Session, UiState } from '../app/session';
import { themeOf } from '../config/themes';
import { useText } from './text';
import { VolumeSettings } from './VolumeSettings';

export function PausePanel({ session, ui }: { session: Session; ui: UiState }) {
  const t = useText();
  const theme = themeOf(ui.theme, t.lang);
  return (
    <div className="overlay paused" data-ui>
      <section className="card" role="dialog" aria-modal="true" aria-label={t.pause}>
        <h2>{theme.rest}</h2>
        <VolumeSettings session={session} ui={ui} />
        <div className="buttons">
          <button type="button" className="primary" autoFocus onClick={() => session.resume()}>{t.backToWork(theme)}</button>
          <button type="button" onClick={() => session.toTitle()}>{t.toTitle}</button>
        </div>
      </section>
    </div>
  );
}
