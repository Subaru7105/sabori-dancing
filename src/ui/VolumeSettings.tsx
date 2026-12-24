import type { Session, UiState } from '../app/session';

export function VolumeSettings({ session, ui }: { session: Session; ui: UiState }) {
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
      {row('sfx', '効果音')}
      {row('bgm', 'BGM')}
      {ui.volumes.sfx === 0 && <p className="note">足音はドアの上に文字で表示します</p>}
    </div>
  );
}
