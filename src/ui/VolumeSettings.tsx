import type { Session, UiState } from '../app/session';
import { useText } from './text';

export function VolumeSettings({ session, ui }: { session: Session; ui: UiState }) {
  const t = useText();
  const row = (kind: 'sfx' | 'bgm', name: string) => (
    <label className="volume">
      <span>{name}</span>
      <input
        type="range" min={0} max={100} step={10} value={Math.round(ui.volumes[kind] * 100)}
        onChange={(e) => session.setVolumes({ ...ui.volumes, [kind]: Number(e.target.value) / 100 })}
      />
      <span className="volume-value">{Math.round(ui.volumes[kind] * 100)}</span>
    </label>
  );
  return (
    <div className="volumes">
      {row('sfx', t.sfx)}
      {row('bgm', t.bgm)}
      {ui.volumes.sfx === 0 && <p className="note">{t.silentNote}</p>}
    </div>
  );
}
