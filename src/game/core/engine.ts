import type { Balance } from '../../config/balance';
import { createBoss, isSlackable, nextPhase } from '../systems/boss';
import { judgeDodge } from '../systems/dodge';
import { planFootsteps, type Footstep } from '../systems/footsteps';
import { createGauge, drainGauge, healGauge, recoverGauge } from '../systems/gauge';
import { addPoints, createScore, pointsPerSec } from '../systems/score';
import type { BossPhase, GameEvent, GameOverReason, GameState } from './types';

/** 1回の計算で進める最大秒数。フレームレートが低くても結果が変わらないよう細かく刻む */
const MAX_STEP = 1 / 60;

/** 描画・音声・入力デバイスを一切知らない、ゲームルールだけの状態機械 */
export class GameEngine {
  /** 進行中に直接書き換わる。過去の値が必要なら、読む側で控えておく */
  readonly state: GameState;
  private footsteps: Footstep[] = [];
  /** 足音の間に仕事へ戻ったとき、ドアが開くまで残っていた秒数 */
  private margin = Infinity;
  private streak = 0;

  constructor(
    private readonly cfg: Balance,
    private readonly emit: (e: GameEvent) => void = () => {},
    private readonly rng: () => number = Math.random,
  ) {
    this.state = {
      boss: createBoss(cfg),
      player: 'WORKING',
      score: createScore(),
      gauge: createGauge(cfg.gauge),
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
    const { boss, gauge } = this.state;
    if (boss.phase === 'RETURN_WARNING' && gauge.slackTime >= this.cfg.dodge.minSlack) {
      this.margin = boss.duration - boss.elapsed;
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
    const { player, gauge, score, returns } = this.state;
    if (player === 'WORKING') return drainGauge(gauge, this.cfg.gauge, score.level, returns, dt);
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
    while (this.footsteps.length > 0 && this.footsteps[0].at <= this.state.boss.elapsed) {
      const { stage, loudness } = this.footsteps.shift()!;
      this.emit({ type: 'footstep', stage, loudness });
    }
  }

  private advance(): void {
    const current = this.state.boss.phase;
    if (current === 'GAME_OVER') return;
    const { phase, duration } = nextPhase(current, this.cfg, this.rng, this.state.returns);
    if (phase === 'RETURN_WARNING') this.footsteps = planFootsteps(duration, this.cfg.footsteps);
    this.enter(phase, duration);
    // 見つかる判定は、ドアが開いたこの一度だけ
    if (phase !== 'BOSS_ENTERING') return;
    if (this.state.player === 'SLACKING') return this.finish('caught');
    this.state.returns++;
    this.rewardDodge();
  }

  private enter(phase: BossPhase, duration: number): void {
    Object.assign(this.state.boss, { phase, duration, elapsed: 0, isOut: false });
    this.emit({ type: 'phase', phase });
  }

  private finish(reason: GameOverReason): void {
    this.state.over = reason;
    this.enter('GAME_OVER', 0);
    this.emit({ type: 'gameOver', reason });
  }
}
