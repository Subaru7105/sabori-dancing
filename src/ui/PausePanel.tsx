import type { Session, UiState } from '../app/session';
import { VolumeSettings } from './VolumeSettings';

export function PausePanel({ session, ui }: { session: Session; ui: UiState }) {
  return (
    <div className="overlay" data-ui>
      <section className="card" role="dialog" aria-modal="true" aria-label="一時停止">
        <h2>休憩中</h2>
        <VolumeSettings session={session} ui={ui} />
        <div className="buttons">
          <button type="button" className="primary" autoFocus onClick={() => session.resume()}>仕事に戻る</button>
          <button type="button" onClick={() => session.toTitle()}>タイトルへ</button>
        </div>
      </section>
    </div>
  );
}
