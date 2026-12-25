import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { ReactNode } from 'react';
import type { Session } from '../app/session';
import { songTitle, themeOf, type ThemeId } from '../config/themes';
import type { StageCue } from '../game/contracts';
import { DOOR_ANCHOR, STAGE_HEIGHT, STAGE_WIDTH } from '../game/render/layout';
import { useText } from './text';

type Pop = { id: number } & StageCue;

/** ドットが均等に並ぶよう、なるべく整数倍で表示する */
function fit(width: number, height: number) {
  const dpr = window.devicePixelRatio || 1;
  const exact = Math.min((width * dpr) / STAGE_WIDTH, (height * dpr) / STAGE_HEIGHT);
  const whole = Math.floor(exact);
  const scale = (whole / exact > 0.85 ? whole : exact) / dpr;
  return { width: STAGE_WIDTH * scale, height: STAGE_HEIGHT * scale };
}

const RELOADED = 'sabori-office:reloaded';
/** 公開の切り替え中は古いファイルが消えて読み込めないことがある。一度だけページごと取り直す */
function reloadOnce(): boolean {
  try {
    if (sessionStorage.getItem(RELOADED)) return false;
    sessionStorage.setItem(RELOADED, '1');
  } catch {
    return false; // 記録できない環境では、読み直しを繰り返さないようにする
  }
  window.location.reload();
  return true;
}
function clearReloaded() {
  try {
    sessionStorage.removeItem(RELOADED);
  } catch {
    // 記録できない環境では、消すものもない
  }
}

const at = (p: { x: number; y: number }): CSSProperties => ({
  left: `${(p.x / STAGE_WIDTH) * 100}%`,
  top: `${(p.y / STAGE_HEIGHT) * 100}%`,
});

interface Props {
  session: Session;
  silent: boolean;
  playing: boolean;
  theme: ThemeId;
  children: ReactNode;
}

export function Stage({ session, silent, playing, theme, children }: Props) {
  const t = useText();
  const words = themeOf(theme, t.lang);
  const area = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = area.current!;
    const resize = new ResizeObserver(() => setSize(fit(el.clientWidth, el.clientHeight)));
    resize.observe(el);
    return () => resize.disconnect();
  }, []);

  useEffect(() => {
    let destroy: (() => void) | null = null;
    let cancelled = false;
    import('../game/render/stage').then(
      ({ createStage }) => {
        clearReloaded();
        if (!cancelled) destroy = createStage(canvas.current!, session, theme);
      },
      () => {
        if (!cancelled && !reloadOnce()) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [session, theme]);

  return (
    <div className="stage-area" ref={area}>
      <div className="stage" style={size}>
        <div className="stage-canvas" data-theme={theme} ref={canvas} role="img" aria-label={t.stageView(words)} />
        {failed && (
          <p className="stage-failed" role="alert" data-ui>
            {t.stageFailed(words)}
            <button type="button" onClick={() => window.location.reload()}>{t.reload}</button>
          </p>
        )}
        {playing && <Pops session={session} silent={silent} theme={theme} />}
      </div>
      {children}
    </div>
  );
}

/** 一瞬の出来事の文字。プレイのたびに作り直し、前回の分を残さない */
function Pops({ session, silent, theme }: Pick<Props, 'session' | 'silent' | 'theme'>) {
  const t = useText();
  const [pops, setPops] = useState<Pop[]>([]);
  useEffect(() => {
    let id = 0;
    return session.onCue((cue) => {
      if (cue.type === 'sun') setPops([{ id: ++id, ...cue }]);
      if (cue.type === 'dodge' || cue.type === 'track' || cue.type === 'feint') setPops([{ id: ++id, ...cue }]);
      if (cue.type === 'footstep') setPops((p) => [...p.slice(-3), { id: ++id, ...cue }]);
    });
  }, [session]);

  return pops.map((p) =>
    p.type === 'dodge' ? (
      <span key={`dodge${p.id}`} className="pop-dodge" data-rank={p.rank} role="status">
        {p.rank === 'god' ? t.dodgeGod : t.dodgeClose}
        <b>{p.streak > 1 && t.streak(p.streak)}+{p.points.toLocaleString()}</b>
        {p.heal > 0 && <small>{t.stamina} +{p.heal}</small>}
      </span>
    ) : p.type === 'feint' ? (
      <span key={`feint${p.id}`} className="pop-dodge" role="status">{t.feint}</span>
    ) : p.type === 'track' ? (
      <span key={`track${p.id}`} className="pop-dodge" role="status">♪ {songTitle(p.track, theme, t.lang)}</span>
    ) : p.type === 'sun' ? (
      <span key={`sun${p.id}`} className="pop-sun">{t.sun}</span>
    ) : silent && p.type === 'footstep' ? (
      <span key={`step${p.id}`} className="pop-step" data-stage={p.stage} style={at(DOOR_ANCHOR)}>{t.step}</span>
    ) : null,
  );
}
