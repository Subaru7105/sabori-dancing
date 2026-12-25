import type { Balance } from '../../config/balance';
import { createBoss, isSlackable, nextPhase, pick } from '../systems/boss';
import { judgeDodge } from '../systems/dodge';
import { planWalk, planWarning } from '../systems/footsteps';
import { createGauge, drainGauge, healGauge, recoverGauge } from '../systems/gauge';
import { addPoints, createScore, pointsPerSec } from '../systems/score';
import type { BossPhase, GameEvent, GameOverReason, GameState, Tempo, Warning } from './types';

/** 1回の計算で進める最大秒数。フレームレートが低くても結果が変わらないよう細かく刻む */
const MAX_STEP = 1 / 60;

/** 描画・音声・入力デバイスを一切知らない、ゲームルールだけの状態機械 */
export class GameEngine {
  /** 進行中に直接書き換わる。過去の値が必要なら、読む側で控えておく */
  readonly state: GameState;
  /** 今の予告で、もう鳴らした足音の数 */
  private heard = 0;
  /** 足音の間に仕事へ戻ったとき、ドアが開くまで残っていた拍数 */
  private margin = Infinity;
  private streak = 0;
  /** 今回の離席は、すぐに戻ってくる */
  private dashing = false;
  /** 今回の離席で、もうフェイントをかけた */
  private feinted = false;

  constructor(
    private readonly cfg: Balance,
    /** 予告を始める瞬間にだけ尋ねる */
    private readonly tempo: () => Tempo,
    private readonly emit: (e: GameEvent) => void = () => {},
    private readonly rng: () => number = Math.random,
  ) {
    this.state = {
      boss: createBoss(cfg),
      player: 'WORKING',
      score: createScore(),
      gauge: createGauge(cfg.gauge),
      warning: null,
      returns: 0,
      over: null,
    };
  }

  get canSlack(): boolean {
    return isSlackable(this.state.boss);
  }

  /** 押した瞬間だけ判定する。上司の在席中に押しても、離席後に自動でサボり始めることはない */
  press(): void {
    if (!this.canSlack || this.state.player === 'SLACKING') return;
    this.state.player = 'SLACKING';
    this.margin = Infinity;
    this.emit({ type: 'slackStart' });
  }

  release(): void {
    if (this.state.over || this.state.player === 'WORKING') return;
    const { boss, gauge, warning } = this.state;
    if (warning && boss.phase === 'RETURN_WARNING' && gauge.slackTime >= this.cfg.dodge.minSlack) {
      this.margin = (boss.duration - boss.elapsed) / warning.beat;
    }
    this.state.player = 'WORKING';
    gauge.slackTime = 0;
    this.emit({ type: 'slackStop' });
  }

  update(seconds: number): void {
    let left = seconds;
    while (left > 1e-9 && !this.state.over) {
      const dt = Math.min(left, MAX_STEP);
      this.step(dt);
      left -= dt;
    }
  }

  private step(dt: number): void {
    const { boss, gauge } = this.state;
    boss.elapsed += dt;
    if (boss.phase !== 'READY') {
      this.tickPlayer(dt);
      if (gauge.value <= 0) return this.finish('overwork');
    }
    if (boss.phase === 'RETURN_WARNING') this.emitDueFootsteps();
    if (boss.phase === 'BOSS_AWAY' && !boss.isOut && boss.elapsed >= this.cfg.time.leaving) {
      boss.isOut = true;
      this.emit({ type: 'bossLeft' });
    }
    if (boss.elapsed >= boss.duration) this.advance();
  }

  private tickPlayer(dt: number): void {
    const { player, gauge, score } = this.state;
    if (player === 'WORKING') return drainGauge(gauge, this.cfg.gauge, score.level, dt);
    recoverGauge(gauge, this.cfg.gauge, dt);
    this.gain(pointsPerSec(score.level, this.cfg) * dt);
  }

  private gain(points: number): void {
    for (const level of addPoints(this.state.score, this.cfg, points)) this.emit({ type: 'levelUp', level });
  }

  private rewardDodge(): void {
    const dodge = judgeDodge(this.margin, this.streak, this.cfg.dodge);
    this.margin = Infinity;
    this.streak = dodge?.streak ?? 0;
    if (!dodge) return;
    const points = dodge.worth * pointsPerSec(this.state.score.level, this.cfg);
    healGauge(this.state.gauge, dodge.heal);
    this.emit({ type: 'dodge', rank: dodge.rank, points, heal: dodge.heal, streak: dodge.streak });
    this.gain(points);
  }

  private emitDueFootsteps(): void {
    const { boss, warning } = this.state;
    while (warning && warning.steps[this.heard]?.at <= boss.elapsed) {
      this.emit({ type: 'footstep', stage: warning.steps[this.heard].stage });
      const previous = warning.steps[this.heard - 1];
      const turned = warning.feint && previous && warning.steps[this.heard].near < previous.near;
      if (turned && !this.feinted) {
        this.feinted = true;
        this.emit({ type: 'feint' });
      }
      this.heard++;
    }
  }

  private advance(): void {
    const current = this.state.boss.phase;
    if (current === 'GAME_OVER') return;
    if (current === 'BOSS_AWAY') return this.warn();
    if (current === 'RETURN_WARNING' && this.state.warning?.feint) return this.backAway();
    const { phase, duration } = nextPhase(current, this.cfg, this.rng);
    if (phase === 'BOSS_AWAY') return this.leave(duration);
    this.enter(phase, duration);
    // 見つかる判定は、ドアが開いたこの一度だけ
    if (phase !== 'BOSS_ENTERING') return;
    if (this.state.player === 'SLACKING') return this.finish('caught');
    this.state.returns++;
    this.rewardDodge();
  }

  private leave(duration: number): void {
    const { dash } = this.cfg.footsteps;
    this.dashing = !this.dashing && this.surprised(dash);
    this.feinted = false;
    this.enter('BOSS_AWAY', this.dashing ? this.cfg.time.leaving + pick(dash.away, this.rng) : duration);
  }

  /** フェイントのあと。ドアは閉まったままなので、続けてサボれる */
  private backAway(): void {
    const { leaving } = this.cfg.time;
    this.enter('BOSS_AWAY', leaving + pick(this.cfg.footsteps.feint.away, this.rng), leaving);
  }

  private surprised({ from, chance }: { from: number; chance: number }): boolean {
    return this.state.returns >= from && this.rng() < chance;
  }

  private nextWarning(): Warning {
    const { footsteps } = this.cfg;
    const { walk, phrases, dash, feint } = footsteps;
    const { returns } = this.state;
    const tempo = this.tempo();
    if (this.dashing) return planWarning(dash.phrase, tempo, footsteps);
    if (!this.feinted && this.surprised(feint)) return planWarning(feint.phrase, tempo, footsteps);
    if (returns < walk.until) return planWalk(walk, returns, tempo.beat, this.rng);
    return planWarning(phrases[Math.floor(this.rng() * phrases.length)], tempo, footsteps);
  }

  private warn(): void {
    const warning = this.nextWarning();
    this.state.warning = warning;
    this.heard = 0;
    // フェイントで離した分を、本物の回避に数えない
    this.margin = Infinity;
    this.enter('RETURN_WARNING', warning.duration);
  }

  private enter(phase: BossPhase, duration: number, elapsed = 0): void {
    Object.assign(this.state.boss, { phase, duration, elapsed, isOut: elapsed > 0 });
    this.emit({ type: 'phase', phase });
  }

  private finish(reason: GameOverReason): void {
    this.state.over = reason;
    this.enter('GAME_OVER', 0);
    this.emit({ type: 'gameOver', reason });
  }
}
