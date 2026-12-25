import { describe, expect, it } from 'vitest';
import type { StageView } from '../../../src/game/contracts';
import { HALL_DOOR, HALL_FAR, walk } from '../../../src/game/render/hallway';

const view = (v: Partial<StageView>): StageView => ({
  boss: 'out', progress: 0, slacking: false, party: 1, closeness: null, atDoor: false, retreating: false, collapsed: false, paused: false, bpm: 126, ...v,
});

describe('廊下の小窓', () => {
  it('在席中は無人で、ドアを出ると現れ、歩き去って見えなくなる', () => {
    expect(walk(view({ boss: 'seated' }), 0, 0.1).visible).toBe(false);
    let w = walk(view({ boss: 'leaving', progress: 0.7 }), 0, 0.1);
    expect(w).toMatchObject({ x: HALL_DOOR, visible: false, doorOpen: true });
    w = walk(view({ boss: 'leaving', progress: 0.85 }), w.x, 0.1);
    expect(w.visible).toBe(true);
    let sec = 0;
    for (; w.visible && sec < 10; sec += 0.1) w = walk(view({}), w.x, 0.1);
    // 最短の離席時間（5秒）より十分早く見えなくなる
    expect(sec).toBeLessThan(3.5);
    expect(w.x).toBe(HALL_FAR);
  });

  it('足音が始まると現れ、近づくほどドアに寄り、ドアの前で止まる', () => {
    const xs = [0, 0.3, 0.6, 1].map((closeness) => walk(view({ closeness }), HALL_FAR, 0.1));
    expect(xs.every((w) => w.visible && w.pose === 'coming')).toBe(true);
    expect(xs.map((w) => w.x)).toEqual([...xs.map((w) => w.x)].sort((a, b) => a - b));
    expect(walk(view({ closeness: 1, atDoor: true }), 0, 0.1)).toMatchObject({ x: HALL_DOOR, pose: 'atDoor' });
    expect(walk(view({ closeness: 0.4, retreating: true }), 0, 0.1)).toMatchObject({ visible: true, pose: 'leaving' });
  });
});
