import { IRREGULAR } from '../../../src/config/balance';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RESULT_DELAY, Session } from '../../../src/app/session';
import type { AudioPort } from '../../../src/game/contracts';

const NAMES = [
  'unlock', 'setVolumes', 'suspend', 'resume', 'startMusic', 'setTrack', 'preview', 'stopMusic', 'setDucked', 'footstep', 'doorOpen',
  'doorClose', 'slackStart', 'sun', 'dodge', 'levelUp', 'mirrorBall', 'key', 'copier', 'caught', 'overwork',
] as const;

function setup() {
  const log: string[] = [];
  const audio = Object.fromEntries(
    NAMES.map((n) => [n, (...a: unknown[]) => void log.push(a.length ? `${n}:${JSON.stringify(a[0])}` : n)]),
  ) as unknown as AudioPort;
  audio.beat = () => null;
  const s = new Session(audio);
  const until = (cond: () => boolean) => {
    for (let i = 0; i < 20000 && !cond(); i++) s.tick(1 / 60);
    expect(cond()).toBe(true);
  };
  return { s, log, until };
}

describe('Session', () => {
  let store: Map<string, string>;
  beforeEach(() => {
    store = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
  });

  it('上司が戻るたびに1人増え、BGMもだんだん大きくなり、離すと即座に止まる', () => {
    const { s, log, until } = setup();
    s.start();
    const seen = Array.from({ length: 9 }, () => {
      until(() => s.getUi().canSlack);
      s.engine!.state.gauge.value = 100;
      log.length = 0;
      s.press();
      const music = log.find((l) => l.startsWith('startMusic'));
      const row = { party: s.view().party, music: music ? Number(music.split(':')[1]) : 0, cheer: log.includes('mirrorBall') };
      log.length = 0;
      s.release();
      expect(log).toEqual(['stopMusic', 'sun']);
      until(() => !s.getUi().canSlack);
      return row;
    });
    expect(seen.map((r) => r.party)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 8]);
    expect(seen.map((r) => r.music)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 7].map((n) => n / 7));
    expect(seen.map((r) => r.cheer)).toEqual([false, false, false, false, false, true, false, true, false]);
  });

  it('足音の間だけBGMを下げ、近づくほど大きい足音を鳴らす', () => {
    const { s, log, until } = setup();
    s.start();
    until(() => s.getUi().canSlack);
    log.length = 0;
    until(() => s.getUi().phase === 'BOSS_ENTERING');
    const steps = log.filter((l) => l.startsWith('footstep')).map((l) => Number(l.split(':')[1]));
    expect(steps[0]).toBeLessThan(steps.at(-1)!);
    // ドアが開いた瞬間からは、また打鍵音が鳴ってよい
    expect(log.slice(log.indexOf('setDucked:true'), log.indexOf('doorOpen'))).not.toContain('key');
    expect(log.indexOf('setDucked:false')).toBeLessThan(log.indexOf('doorOpen'));
  });

  it('最初のうちは、廊下の上司が止まらずに歩いてきて、ドアの前で止まる', () => {
    const { s, until } = setup();
    s.start();
    until(() => s.getUi().phase === 'RETURN_WARNING');
    const { boss, warning } = s.engine!.state;
    const seen: number[] = [];
    while (!s.view().atDoor) {
      seen.push(s.view().closeness!);
      const { elapsed } = boss;
      until(() => boss.elapsed > elapsed);
    }
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThan(seen[i - 1]);
    expect(boss.elapsed).toBeCloseTo(warning!.arrival!, 1);
    expect(boss.phase).toBe('RETURN_WARNING');
  });

  it('不規則な足音は始まりにまとめて予約し、廊下の上司は1歩ずつ近づいて最後の1歩でドアに着く', () => {
    const { s, log, until } = setup();
    s.start();
    s.engine!.state.returns = IRREGULAR;
    until(() => s.getUi().phase === 'RETURN_WARNING');
    const { steps } = s.engine!.state.warning!;
    expect(log.filter((l) => l.startsWith('footstep'))).toHaveLength(steps.length);
    const seen = steps.map((step) => {
      expect(s.view().atDoor).toBe(false);
      until(() => s.engine!.state.boss.elapsed > step.at + 0.16);
      return s.view().closeness;
    });
    expect(seen).toEqual(steps.map((_, i) => expect.closeTo(i / (steps.length - 1), 6)));
    expect(s.view().atDoor).toBe(true);
  });

  it('足音の途中で新しい曲が解放されても、次に踊り始めるまで切り替えない', () => {
    const { s, log, until } = setup();
    s.start();
    until(() => s.getUi().canSlack);
    s.press();
    until(() => s.getUi().phase === 'RETURN_WARNING');
    Object.assign(s.engine!.state.score, { points: 2045, level: 9 });
    log.length = 0;
    until(() => s.getUi().level === 10);
    s.release();
    s.press();
    expect(s.getUi().track).toBe('disco');
    s.release();
    until(() => s.getUi().phase === 'BOSS_PRESENT');
    until(() => s.getUi().canSlack);
    s.press();
    expect(s.getUi().track).toBe('euro');
    expect(log).toContain('setTrack:"euro"');
  });

  it('神回避で上司が戻っても、仕事中にBGMは始まらない', () => {
    const { s, log, until } = setup();
    s.start();
    until(() => s.getUi().canSlack);
    s.press();
    until(() => s.view().atDoor);
    s.release();
    log.length = 0;
    until(() => s.getUi().phase === 'BOSS_ENTERING');
    expect(s.getUi()).toMatchObject({ returns: 1, slacking: false });
    expect(log.some((l) => l.startsWith('dodge'))).toBe(true);
    expect(log.some((l) => l.startsWith('startMusic') || l === 'mirrorBall')).toBe(false);
  });

  it('Lv.10で曲が自動で変わり、次のゲームでは最初の曲に戻る', () => {
    const { s, log, until } = setup();
    s.start();
    until(() => s.getUi().canSlack);
    Object.assign(s.engine!.state.score, { points: 2045, level: 9 });
    s.press();
    until(() => s.getUi().level === 10);
    expect(s.getUi().track).toBe('euro');
    expect(log).toContain('setTrack:"euro"');
    expect(s.view().bpm).toBeGreaterThan(140);
    s.start();
    expect(s.getUi().track).toBe('disco');
  });

  it('Lv.15で、もう一段激しい曲に変わる', () => {
    const { s, until } = setup();
    s.start();
    until(() => s.getUi().canSlack);
    Object.assign(s.engine!.state.score, { points: 5045, level: 14 });
    s.press();
    until(() => s.getUi().level === 15);
    expect(s.getUi().track).toBe('metal');
  });

  it('タイトルではタップで再生とミュートが切り替わり、出勤すると止まる', () => {
    const { s, log } = setup();
    expect(s.getUi().titleMusic).toBe(false);
    for (let i = 0; i < 100; i++) {
      s.tick(0.1);
      expect(s.view().slacking).toBe(false);
    }
    s.toggleTitle();
    expect(log.slice(-3)).toEqual(['unlock', 'setTrack:"disco"', 'startMusic:1']);
    expect(s.getUi().titleMusic).toBe(true);
    expect(s.view().slacking).toBe(true);
    s.toggleTitle();
    expect(log.at(-1)).toBe('stopMusic');
    expect(s.getUi().titleMusic).toBe(false);
    expect(s.view().slacking).toBe(false);
    s.toggleTitle();
    expect(s.getUi().titleMusic).toBe(true);
    s.start();
    expect(s.getUi().titleMusic).toBe(false);
    expect(log.lastIndexOf('stopMusic')).toBeGreaterThan(log.lastIndexOf('startMusic:1'));
    log.length = 0;
    s.toggleTitle();
    expect(log).toEqual([]);
  });

  it('足音の最中にタイトルへ戻っても、BGMは下がったままにならない', () => {
    const { s, log, until } = setup();
    s.start();
    until(() => s.getUi().phase === 'RETURN_WARNING');
    s.pause();
    s.toTitle();
    expect(log.lastIndexOf('setDucked:false')).toBeGreaterThan(log.lastIndexOf('setDucked:true'));
    expect(log.at(-1)).toBe('startMusic:1');

    // 自分で止めたなら、次に戻ってきても鳴らさない
    s.toggleTitle();
    s.start();
    s.toTitle();
    expect(s.getUi().titleMusic).toBe(false);
  });

  it('舞台はタイトルでだけ変えられ、端では止まり、次回も覚えている', () => {
    const { s } = setup();
    s.moveTheme(-1);
    expect(s.getUi().theme).toBe('office');
    s.moveTheme(1);
    s.moveTheme(1);
    expect(s.getUi().theme).toBe('classroom');
    s.start();
    s.moveTheme(-1);
    expect(s.getUi().theme).toBe('classroom');
    expect(setup().s.getUi().theme).toBe('classroom');
    store.set('sabori-office:theme', '"unknown"');
    expect(setup().s.getUi().theme).toBe('office');
  });

  it('タイトルの曲は設定で選べて保存され、ゲームの曲には影響しない', () => {
    const { s, log } = setup();
    s.setTitleTrack('metal');
    expect(log.slice(-4)).toEqual(['stopMusic', 'unlock', 'setTrack:"metal"', 'startMusic:1']);
    expect(s.getUi().titleMusic).toBe(true);
    s.start();
    expect(log.filter((l) => l.startsWith('setTrack')).at(-1)).toBe('setTrack:"disco"');
    s.setTitleTrack('ondo');
    expect(s.getUi().titleTrack).toBe('metal');
    s.toTitle();
    expect(log.slice(-2)).toEqual(['setTrack:"metal"', 'startMusic:1']);
    expect(setup().s.getUi().titleTrack).toBe('metal');
    store.set('sabori-office:titleTrack', '"なし"');
    expect(setup().s.getUi().titleTrack).toBe('disco');
  });

  it('選曲できるのは、BGMが出たあとの上司の在席中だけ。未解放の曲は回ってこない', () => {
    const { s, until } = setup();
    s.start();
    until(() => s.getUi().phase === 'BOSS_PRESENT');
    s.nextTrack();
    expect(s.getUi().track).toBe('disco');
    s.engine!.state.returns = 1;
    s.tick(0.01);
    const seen = [1, 2, 3, 4].map(() => (s.nextTrack(), s.getUi().track));
    expect(seen).toEqual(['ondo', 'samba', 'disco', 'ondo']);
    until(() => s.getUi().canSlack);
    s.nextTrack();
    expect(s.getUi().track).toBe('ondo');
  });

  it('称号に届いていれば、過労でも前向きな音で終わる', () => {
    const finale = (points: number) => {
      const { s, log, until } = setup();
      s.start();
      until(() => s.getUi().phase === 'BOSS_PRESENT');
      s.engine!.state.score.points = points;
      s.engine!.state.score.level = 40;
      log.length = 0;
      until(() => s.getUi().over === 'overwork');
      return log.includes('overwork');
    };
    expect(finale(2999)).toBe(true);
    expect(finale(3000)).toBe(false);
  });

  it('見つかると寸劇のあとに結果を出し、自己ベストを保存する', () => {
    const { s, log, until } = setup();
    s.start();
    until(() => s.getUi().canSlack);
    s.press();
    until(() => s.getUi().over === 'caught');
    expect(s.getUi().screen).toBe('playing');
    expect(s.view().boss).toBe('caught');
    expect(log).toContain('caught');
    s.tick(RESULT_DELAY);
    expect(s.getUi()).toMatchObject({ screen: 'result', newBest: true, best: s.getUi().score });
    expect(setup().s.getUi().best).toBe(s.getUi().score);
  });

  it('上司の外出中に過労で倒れても、上司は席に瞬間移動しない', () => {
    const { s, until } = setup();
    s.start();
    until(() => s.getUi().canSlack);
    s.view();
    s.engine!.state.gauge.value = 0.01;
    until(() => s.getUi().over === 'overwork');
    expect(s.view()).toMatchObject({ boss: 'out', collapsed: true, slacking: false });
  });

  it('一時停止すると仕事に戻り、時間が進まない', () => {
    const { s, log, until } = setup();
    s.start();
    until(() => s.getUi().canSlack);
    s.press();
    s.tick(0.5);
    s.pause();
    expect(s.getUi()).toMatchObject({ paused: true, slacking: false });
    expect(log).toContain('suspend');
    const before = JSON.stringify(s.engine!.state);
    s.tick(5);
    s.press();
    expect(JSON.stringify(s.engine!.state)).toBe(before);
  });

  it('localStorage が使えなくても動く', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
    });
    const { s } = setup();
    s.setVolumes({ sfx: 0, bgm: 0.5 });
    s.start();
    expect(s.getUi().volumes).toEqual({ sfx: 0, bgm: 0.5 });
  });

  it('最初は端末の言語に合わせ、日本語以外は英語にする。選んだ言語は次回も覚えている', () => {
    const open = (language: string) => {
      vi.stubGlobal('navigator', { language });
      return setup().s;
    };
    expect(['ja', 'ja-JP', 'en-GB', 'fr'].map((l) => open(l).getUi().lang)).toEqual(['ja', 'ja', 'en', 'en']);
    open('ja-JP').setLang('en');
    expect(open('ja-JP').getUi().lang).toBe('en');
    store.set('sabori-office:lang', '"xx"');
    expect(open('ja-JP').getUi().lang).toBe('ja');
    vi.unstubAllGlobals();
  });
});
