import { CREW_MAX, type Balance } from '../../config/balance';
import type { GaugeState, SlackingLevel } from '../core/types';

type GaugeConfig = Balance['gauge'];

export function createGauge(cfg: GaugeConfig): GaugeState {
  return { value: cfg.max, max: cfg.max, slackTime: 0 };
}

export function drainGauge(gauge: GaugeState, cfg: GaugeConfig, level: SlackingLevel, returns: number, dt: number): void {
  const encore = Math.max(0, returns - CREW_MAX);
  const perSec = cfg.workDrainPerSec + cfg.workDrainPerLevel * (level - 1) + cfg.encoreDrainPerReturn * encore;
  gauge.value = Math.max(0, gauge.value - perSec * dt);
}

export function healGauge(gauge: GaugeState, amount: number): void {
  gauge.value = Math.min(gauge.max, gauge.value + amount);
}

export function recoverGauge(gauge: GaugeState, cfg: GaugeConfig, dt: number): void {
  // 回復待ちの終わりをまたぐときは、超えた分だけ回復させる
  const before = Math.max(0, gauge.slackTime - cfg.recoverDelay);
  gauge.slackTime += dt;
  const after = Math.max(0, gauge.slackTime - cfg.recoverDelay);
  gauge.value = Math.min(gauge.max, gauge.value + (after - before) * cfg.recoverPerSec);
}
