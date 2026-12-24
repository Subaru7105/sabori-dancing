import { BALANCE, BPM, LEVEL_CHAOS, LEVEL_DISCO } from '../config/balance';
import type { AudioPort, StageCue, StageSource, StageView, Volumes } from '../game/contracts';
import { GameEngine } from '../game/core/engine';
import type { BossPhase, GameEvent, GameOverReason } from '../game/core/types';
import { load, save } from './storage';

export type Screen = 'title' | 'playing' | 'result';

/** React に渡す表示用の値。小数は丸めてあり、見た目が変わるときだけ更新される */
export interface UiState {
  screen: Screen;
  paused: boolean;
  phase: BossPhase;
  canSlack: boolean;
  slacking: boolean;
  score: number;
  best: number;
  newBest: boolean;
  gauge: number;
  level: number;
  over: GameOverReason | null;
  volumes: Volumes;
}

/** ゲームオーバーの寸劇を見せてから結果を出すまでの秒数 */
export const RESULT_DELAY = 2;
/** これより長くフレームが空いたら処理落ちとみなし、その分は進めない */
const MAX_FRAME = 0.25;
const DEFAULT_VOLUMES: Volumes = { sfx: 1, bgm: 1 };
const LAST_STEP = BALANCE.footsteps[BALANCE.footsteps.length - 1].until;

/** ゲームルール・音・画面をつなぐ進行役 */
export class Session implements StageSource {
  engine: GameEngine | null = null;
  private ui: UiState;
  private uiListeners = new Set<() => void>();
  private cueListeners = new Set<(c: StageCue) => void>();
  private overTime = 0;
  /** 過労で倒れたとき、上司を直前の場所に留めておくための控え */
  private lastView: StageView | null = null;
  private titleTime = 0;
  private keyTimer = 0;
  private copierTimer = 0;

  constructor(private readonly audio: AudioPort) {
    const volumes = load('volumes', DEFAULT_VOLUMES);
    this.ui = {
      screen: 'title', paused: false, phase: 'READY', canSlack: false, slacking: false, score: 0,
      best: load('best', 0), newBest: false, gauge: BALANCE.gauge.max, level: 1, over: null, volumes,
    };
    audio.setVolumes(volumes);
  }

  // ---- 購読 ----
  subscribe = (fn: () => void) => {
    this.uiListeners.add(fn);
    return () => void this.uiListeners.delete(fn);
  };
  getUi = () => this.ui;
  onCue(fn: (c: StageCue) => void) {
    this.cueListeners.add(fn);
    return () => void this.cueListeners.delete(fn);
  }

  /** ブラウザの時計とフォーカスにつなぐ。戻り値で解除する */
  mount() {
    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      this.tick(Math.min(Math.max(0, (now - last) / 1000), MAX_FRAME));
      last = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onBlur = () => this.release();
    const onVisibility = () => {
      if (document.hidden) this.pause();
    };
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      this.audio.stopMusic();
    };
  }

  // ---- 操作 ----
  start() {
    this.audio.unlock();
    this.audio.resume();
    this.audio.stopMusic();
    this.audio.setDucked(false);
    this.engine = new GameEngine(BALANCE, (e) => this.handle(e));
    this.overTime = 0;
    this.lastView = null;
    this.patch({ screen: 'playing', paused: false, newBest: false });
    this.sync();
  }

  toTitle() {
    this.audio.resume();
    this.audio.stopMusic();
    this.engine = null;
    this.titleTime = 0;
    this.patch({ screen: 'title', paused: false });
  }

  press() {
    if (this.ui.screen !== 'playing' || this.ui.paused) return;
    this.engine?.press();
    this.sync();
  }

  release() {
    this.engine?.release();
    this.sync();
  }

  pause() {
    if (this.ui.screen !== 'playing' || this.ui.paused || this.engine?.state.over) return;
    this.release();
    this.audio.suspend();
    this.patch({ paused: true });
  }

  resume() {
    this.audio.resume();
    this.patch({ paused: false });
  }

  setVolumes(volumes: Volumes) {
    this.patch({ volumes });
    save('volumes', volumes);
    this.audio.setVolumes(volumes);
  }

  // ---- 進行 ----
  tick(dt: number) {
    if (this.ui.paused) return;
    if (!this.engine) {
      this.titleTime += dt;
      return;
    }
    this.engine.update(dt);
    if (this.engine.state.over) {
      this.overTime += dt;
      if (this.ui.screen === 'playing' && this.overTime >= RESULT_DELAY) this.patch({ screen: 'result' });
    } else {
      this.ambient(dt);
    }
    this.sync();
  }

  view(): StageView {
    if (!this.engine) {
      // タイトル画面の見本: 仕事 → パーティー → スンッ を繰り返す
      return {
        boss: 'out', progress: 0, slacking: this.titleTime % 7 > 3, level: 6,
        closeness: null, atDoor: false, collapsed: false, paused: false,
      };
    }
    const { player, score, over } = this.engine.state;
    const base = {
      slacking: player === 'SLACKING', level: score.level,
      closeness: null, atDoor: false, collapsed: over === 'overwork', paused: this.ui.paused,
    };
    if (over === 'caught') return { ...base, boss: 'caught', progress: Math.min(1, this.overTime / 0.5) };
    if (over && this.lastView) return { ...this.lastView, slacking: false, collapsed: true };
    return (this.lastView = this.bossView(base));
  }

  private bossView(base: Omit<StageView, 'boss' | 'progress'>): StageView {
    const { boss } = this.engine!.state;
    const progress = Math.min(1, boss.duration > 0 ? boss.elapsed / boss.duration : 1);
    switch (boss.phase) {
      case 'BOSS_AWAY':
        return boss.isOut
          ? { ...base, boss: 'out', progress: 0 }
          : { ...base, boss: 'leaving', progress: Math.min(1, boss.elapsed / BALANCE.time.leaving) };
      case 'RETURN_WARNING':
        return {
          ...base, boss: 'out', progress: 0,
          closeness: Math.min(1, progress / LAST_STEP), atDoor: progress > LAST_STEP,
        };
      case 'BOSS_ENTERING':
        return { ...base, boss: 'entering', progress };
      default:
        return { ...base, boss: 'seated', progress: 0 };
    }
  }

  private handle(e: GameEvent) {
    const { score, player } = this.engine!.state;
    switch (e.type) {
      case 'slackStart':
        this.copierTimer = 0;
        this.audio.slackStart();
        if (score.level >= LEVEL_DISCO) this.audio.startMusic(score.level);
        break;
      case 'slackStop':
        this.audio.stopMusic();
        this.audio.sun();
        this.cue({ type: 'sun' });
        break;
      case 'levelUp':
        // 回避ボーナスで上がったときは仕事中なので、パーティーは次のサボりまで始めない
        if (player === 'SLACKING' && e.level >= LEVEL_DISCO) this.audio.startMusic(e.level);
        if (player === 'SLACKING' && e.level === LEVEL_DISCO) this.audio.mirrorBall();
        else this.audio.levelUp();
        this.cue(e);
        break;
      case 'dodge':
        this.audio.dodge(e.rank);
        this.cue(e);
        break;
      case 'bossLeft':
        this.audio.doorClose();
        break;
      case 'footstep':
        this.audio.footstep(e.loudness);
        this.cue({ type: 'footstep', stage: e.stage });
        break;
      case 'phase':
        if (e.phase === 'RETURN_WARNING') this.audio.setDucked(true);
        if (e.phase === 'BOSS_ENTERING') {
          this.audio.setDucked(false);
          this.audio.doorOpen();
        }
        break;
      case 'gameOver': {
        this.audio.stopMusic();
        if (e.reason === 'caught') this.audio.caught();
        else this.audio.overwork();
        const points = Math.floor(score.points);
        if (points > this.ui.best) {
          save('best', points);
          this.patch({ best: points, newBest: true });
        }
      }
    }
  }

  /** 仕事中の打鍵音と、暴走中のコピー機の音。足音を聞く間はどちらも黙る */
  private ambient(dt: number) {
    const { boss, player, score } = this.engine!.state;
    if (boss.phase === 'RETURN_WARNING') return;
    const chaos = player === 'SLACKING' && score.level >= LEVEL_CHAOS;
    if (chaos) {
      this.copierTimer -= dt;
      if (this.copierTimer <= 0) {
        this.copierTimer += (60 / BPM) * 2;
        this.audio.copier();
      }
      return;
    }
    this.keyTimer -= dt;
    if (this.keyTimer <= 0) {
      this.keyTimer = 0.05 + Math.random() * (Math.random() < 0.2 ? 0.6 : 0.16);
      this.audio.key();
    }
  }

  private cue(c: StageCue) {
    this.cueListeners.forEach((fn) => fn(c));
  }

  private sync() {
    if (!this.engine) return;
    const { boss, player, score, gauge, over } = this.engine.state;
    this.patch({
      phase: boss.phase, canSlack: this.engine.canSlack, slacking: player === 'SLACKING',
      score: Math.floor(score.points), gauge: Math.ceil(gauge.value), level: score.level, over,
    });
  }

  private patch(p: Partial<UiState>) {
    const changed = (Object.keys(p) as (keyof UiState)[]).some((k) => this.ui[k] !== p[k]);
    if (!changed) return;
    this.ui = { ...this.ui, ...p };
    this.uiListeners.forEach((fn) => fn());
  }
}
