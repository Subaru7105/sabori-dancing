import { BALANCE, CREW_CHAOS, CREW_DISCO, CREW_MAX } from '../config/balance';
import { isLang, type Lang } from '../config/lang';
import { titleOf } from '../config/titles';
import { isTheme, THEME_IDS, type ThemeId } from '../config/themes';
import { isTrack, TRACKS, trackOf, type TrackId } from '../config/tracks';
import type { AudioPort, StageCue, StageSource, StageView, Volumes } from '../game/contracts';
import { GameEngine } from '../game/core/engine';
import type { BossPhase, GameEvent, GameOverReason, Warning } from '../game/core/types';
import type { Ranking } from './ranking';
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
  /** 見つからずに、上司が戻ってきた回数 */
  returns: number;
  over: GameOverReason | null;
  volumes: Volumes;
  lang: Lang;
  /** 舞台。見た目と言葉だけが変わる */
  theme: ThemeId;
  /** ゲーム中の曲 */
  track: TrackId;
  /** タイトル画面で流す曲 */
  titleTrack: TrackId;
  /** 仕事中の選曲ができるか */
  canPickTrack: boolean;
  /** タイトル画面でBGMが流れているか */
  titleMusic: boolean;
}

/** ゲームオーバーの寸劇を見せてから結果を出すまでの秒数 */
export const RESULT_DELAY = 2;
/** これより長くフレームが空いたら処理落ちとみなし、その分は進めない */
const MAX_FRAME = 0.25;
const DEFAULT_VOLUMES: Volumes = { sfx: 1, bgm: 1 };
/** 廊下の上司が1歩を踏み出すのにかかる秒数。足音と同時に動き出し、目でも拍が取れる */
const STRIDE = 0.15;

/** 選んだ言語。まだ選んでいなければ端末の設定に合わせ、日本語以外はすべて英語にする */
function initialLang(): Lang {
  const saved = load<unknown>('lang', null);
  if (isLang(saved)) return saved;
  return navigator.language.toLowerCase().startsWith('ja') ? 'ja' : 'en';
}

/** 普通に歩くときは止まらずに近づく。拍に合わせるときは1歩ずつ近づき、最後の1歩でドアノブに手をかける。1歩目が鳴るまでと、引き返しきったあとは見えない */
function approach({ steps, feint, arrival }: Warning, elapsed: number): Pick<StageView, 'closeness' | 'atDoor' | 'retreating'> {
  if (arrival !== null) return { closeness: Math.min(1, elapsed / arrival), atDoor: elapsed > arrival, retreating: false };
  const now = steps.filter((s) => s.at <= elapsed).length - 1;
  if (now < 0) return { closeness: null, atDoor: false, retreating: false };
  const { at, near } = steps[now];
  const from = steps[now - 1]?.near ?? near;
  const stride = Math.min(1, (elapsed - at) / STRIDE);
  const done = now === steps.length - 1 && stride === 1;
  return { closeness: feint && done ? null : from + (near - from) * stride, atDoor: done && !feint, retreating: near < from };
}

/** ゲームルール・音・画面をつなぐ進行役 */
export class Session implements StageSource {
  engine: GameEngine | null = null;
  private ui: UiState;
  private uiListeners = new Set<() => void>();
  private cueListeners = new Set<(c: StageCue) => void>();
  private overTime = 0;
  /** 過労で倒れたとき、上司を直前の場所に留めておくための控え */
  private lastView: StageView | null = null;
  /** タイトルのBGMを自分で止めた。戻ってきても勝手に鳴らさない */
  private titleMuted = false;
  /** 最後に人数の節目を祝ったときの人数 */
  private cheered = 0;
  /** 足音の途中で解放された曲。拍が乱れないよう、次に踊り始めるときに切り替える */
  private nextSong: TrackId | null = null;
  private keyTimer = 0;
  private copierTimer = 0;

  constructor(
    private readonly audio: AudioPort,
    /** 接続先が設定されていなければ null */
    readonly ranking: Ranking | null = null,
  ) {
    const volumes = load('volumes', DEFAULT_VOLUMES);
    const titleTrack = load<string>('titleTrack', 'disco');
    const theme = load<string>('theme', 'office');
    this.ui = {
      screen: 'title', paused: false, phase: 'READY', canSlack: false, slacking: false, score: 0,
      best: load('best', 0), newBest: false, gauge: BALANCE.gauge.max, level: 1, returns: 0, over: null, volumes,
      lang: initialLang(), theme: isTheme(theme) ? theme : 'office',
      track: 'disco', titleTrack: isTrack(titleTrack) ? titleTrack : 'disco', canPickTrack: false, titleMusic: false,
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
      if (this.ui.screen !== 'title') {
        if (document.hidden) this.pause();
      } else if (document.hidden) this.audio.suspend();
      else this.audio.resume();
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
    this.engine = new GameEngine(BALANCE, () => ({
      beat: 60 / trackOf(this.ui.track).bpm, position: this.audio.beat(),
    }), (e) => this.handle(e));
    this.ranking?.begin();
    this.overTime = 0;
    this.cheered = 0;
    this.nextSong = null;
    this.lastView = null;
    // タイトルの曲から、ゲームの曲へ戻す
    this.setTrack(trackOf(this.ui.track).unlockLevel > 1 ? 'disco' : this.ui.track);
    this.patch({ screen: 'playing', paused: false, newBest: false, titleMusic: false });
    this.sync();
  }

  toTitle() {
    this.audio.resume();
    this.audio.stopMusic();
    this.audio.setDucked(false);
    this.engine = null;
    this.patch({ screen: 'title', paused: false, titleMusic: false });
    if (!this.titleMuted) this.playTitle();
  }

  /** タイトル画面をタップしたとき。再生とミュートを交互に切り替える */
  toggleTitle() {
    if (this.ui.screen !== 'title') return;
    this.titleMuted = this.ui.titleMusic;
    if (!this.titleMuted) return this.playTitle();
    this.audio.stopMusic();
    this.patch({ titleMusic: false });
  }

  /** タイトル画面のBGM。ブラウザの自動再生制限があるため、タップなどの操作の中から呼ぶ */
  private playTitle() {
    this.audio.unlock();
    this.audio.setTrack(this.ui.titleTrack);
    this.audio.startMusic(1);
    this.patch({ titleMusic: true });
  }

  /** タイトル画面で流す曲を選ぶ。選んだ曲がすぐ聞けるよう、ミュート中でも鳴らす */
  setTitleTrack(titleTrack: TrackId) {
    if (this.ui.screen !== 'title') return;
    this.patch({ titleTrack });
    save('titleTrack', titleTrack);
    this.titleMuted = false;
    this.audio.stopMusic();
    this.playTitle();
  }

  /** 舞台を変える。タイトル画面でだけできる */
  setTheme(theme: ThemeId) {
    if (this.ui.screen !== 'title') return;
    this.patch({ theme });
    save('theme', theme);
  }

  setLang(lang: Lang) {
    this.patch({ lang });
    save('lang', lang);
  }

  /** 並び順で隣の舞台へ移る。端では何もしない */
  moveTheme(step: 1 | -1) {
    const next = THEME_IDS[THEME_IDS.indexOf(this.ui.theme) + step];
    if (next) this.setTheme(next);
  }

  press() {
    if (this.ui.screen !== 'playing' || this.ui.paused) return;
    this.engine?.press();
    this.sync();
  }

  /** 仕事中に画面を押したとき。解放済みの曲を順に回す */
  nextTrack() {
    if (this.ui.paused || !this.ui.canPickTrack) return;
    const open = TRACKS.filter((t) => t.unlockLevel <= this.ui.level);
    const now = open.findIndex((t) => t.id === this.ui.track);
    this.nextSong = null;
    this.setTrack(open[(now + 1) % open.length].id);
    this.audio.preview();
  }

  private setTrack(track: TrackId) {
    this.patch({ track });
    this.audio.setTrack(track);
  }

  /** 上のレベルで解放された曲に切り替え、曲名を知らせる */
  private unlockTrack(track: TrackId) {
    this.nextSong = null;
    this.setTrack(track);
    this.cue({ type: 'track', track });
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
    if (this.ui.paused || !this.engine) return;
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
      // タイトル画面では、BGMが流れている間だけ全員で踊る
      return {
        boss: 'out', progress: 0, slacking: this.ui.titleMusic, party: CREW_MAX + 1,
        closeness: null, atDoor: false, retreating: false, collapsed: false, paused: false, bpm: trackOf(this.ui.titleTrack).bpm,
      };
    }
    const { player, over } = this.engine.state;
    const base = {
      slacking: player === 'SLACKING', party: this.crew + 1,
      closeness: null, atDoor: false, retreating: false, collapsed: over === 'overwork', paused: this.ui.paused,
      bpm: trackOf(this.ui.track).bpm,
    };
    if (over === 'caught') return { ...base, boss: 'caught', progress: Math.min(1, this.overTime / 0.5) };
    if (over && this.lastView) return { ...this.lastView, slacking: false, collapsed: true };
    return (this.lastView = this.bossView(base));
  }

  private bossView(base: Omit<StageView, 'boss' | 'progress'>): StageView {
    const { boss, warning } = this.engine!.state;
    const progress = Math.min(1, boss.duration > 0 ? boss.elapsed / boss.duration : 1);
    switch (boss.phase) {
      case 'BOSS_AWAY':
        return boss.isOut
          ? { ...base, boss: 'out', progress: 0 }
          : { ...base, boss: 'leaving', progress: Math.min(1, boss.elapsed / BALANCE.time.leaving) };
      case 'RETURN_WARNING':
        return { ...base, boss: 'out', progress: 0, ...approach(warning!, boss.elapsed) };
      case 'BOSS_ENTERING':
        return { ...base, boss: 'entering', progress };
      default:
        return { ...base, boss: 'seated', progress: 0 };
    }
  }

  private handle(e: GameEvent) {
    const { score } = this.engine!.state;
    switch (e.type) {
      case 'slackStart':
        this.copierTimer = 0;
        this.audio.slackStart();
        if (this.nextSong && !this.warning) this.unlockTrack(this.nextSong);
        // 1人目の同僚とともに小さく流れ始め、人数が増えるほど大きくなる
        if (this.crew > 0) this.audio.startMusic(this.crew / CREW_MAX, this.phraseBeat());
        if (this.crew > this.cheered && (this.crew === CREW_DISCO || this.crew === CREW_MAX)) this.audio.mirrorBall();
        this.cheered = this.crew;
        break;
      case 'slackStop':
        this.audio.stopMusic();
        this.audio.sun();
        this.cue({ type: 'sun' });
        break;
      case 'levelUp':
        for (const t of TRACKS) {
          if (t.unlockLevel !== e.level) continue;
          if (this.warning) this.nextSong = t.id;
          else this.unlockTrack(t.id);
        }
        this.audio.levelUp();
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
        this.cue({ type: 'footstep', stage: e.stage });
        break;
      case 'feint':
        this.cue(e);
        break;
      case 'phase':
        if (e.phase === 'RETURN_WARNING') {
          this.audio.setDucked(true);
          for (const s of this.engine!.state.warning!.steps) this.audio.footstep(s.loudness, s.at);
        }
        // フェイントが終わったときも、ここでBGMが戻る
        if (e.phase === 'BOSS_AWAY') this.audio.setDucked(false);
        if (e.phase === 'BOSS_ENTERING') {
          this.audio.setDucked(false);
          this.audio.doorOpen();
        }
        break;
      case 'gameOver': {
        this.audio.stopMusic();
        this.audio.setDucked(false);
        const points = Math.floor(score.points);
        if (e.reason === 'caught') this.audio.caught();
        else if (titleOf(points)) {
          // 称号に届いていれば、倒れてもめでたい
          this.audio.levelUp();
          this.audio.mirrorBall();
        } else this.audio.overwork();
        if (points > this.ui.best) {
          save('best', points);
          this.patch({ best: points, newBest: true });
        }
      }
    }
  }

  /** 仕事中の打鍵音と、暴走中のコピー機の音。足音を聞く間はどちらも黙る */
  private ambient(dt: number) {
    const { boss, player } = this.engine!.state;
    if (boss.phase === 'RETURN_WARNING') return;
    const chaos = player === 'SLACKING' && this.crew >= CREW_CHAOS;
    if (chaos) {
      this.copierTimer -= dt;
      if (this.copierTimer <= 0) {
        this.copierTimer += (60 / trackOf(this.ui.track).bpm) * 2;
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

  private get warning() {
    return this.engine?.state.boss.phase === 'RETURN_WARNING';
  }

  /** 踊り始める拍。拍に合わせた足音の途中ならその拍に合わせ、それ以外は曲の頭から始める */
  private phraseBeat(): number {
    const { boss, warning } = this.engine!.state;
    if (!this.warning || warning!.arrival !== null) return 0;
    const beats = (boss.elapsed - warning!.steps[0].at) / warning!.beat;
    return ((beats % 4) + 4) % 4;
  }

  /** 一緒に踊ってくれる同僚の人数 */
  private get crew() {
    return Math.min(CREW_MAX, this.engine?.state.returns ?? 0);
  }

  private cue(c: StageCue) {
    this.cueListeners.forEach((fn) => fn(c));
  }

  private sync() {
    if (!this.engine) return;
    const { boss, player, score, gauge, returns, over } = this.engine.state;
    this.patch({
      phase: boss.phase, canSlack: this.engine.canSlack, slacking: player === 'SLACKING',
      score: Math.floor(score.points), gauge: Math.ceil(gauge.value), level: score.level, returns, over,
      canPickTrack: boss.phase === 'BOSS_PRESENT' && returns > 0,
    });
  }

  private patch(p: Partial<UiState>) {
    const changed = (Object.keys(p) as (keyof UiState)[]).some((k) => this.ui[k] !== p[k]);
    if (!changed) return;
    this.ui = { ...this.ui, ...p };
    this.uiListeners.forEach((fn) => fn());
  }
}
