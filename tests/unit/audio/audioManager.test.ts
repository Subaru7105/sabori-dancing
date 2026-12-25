import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TRACKS } from '../../../src/config/tracks';
import { SCORES } from '../../../src/game/audio/scores';
import { AudioManager } from '../../../src/game/audio/audioManager';
import { FakeAudioContext, levelAt } from './fakeAudioContext';

const STEP = 60 / TRACKS[0].bpm / 4;
const SOUNDS = [
  'doorOpen', 'doorClose', 'slackStart', 'sun', 'preview', 'dodge', 'levelUp', 'mirrorBall', 'key', 'copier', 'caught', 'overwork',
] as const;
const trigger = (name: (typeof SOUNDS)[number]) => (name === 'dodge' ? audio.dodge('god') : audio[name]());

let ctx: FakeAudioContext;
let create: ReturnType<typeof vi.fn<() => AudioContext>>;
let audio: AudioManager;

/** タイマーと音の時刻を、一緒に少しずつ進める */
function play(sec: number) {
  for (let i = 0; i < Math.round(sec / 0.01); i++) {
    ctx.advance(0.01);
    vi.advanceTimersByTime(10);
  }
}
const loudest = (t = ctx.currentTime) => Math.max(0, ...ctx.sources.map((s) => levelAt(s, t)));
/** 今から1秒間の最大音量。予約済みの音だけを見る */
const loudestAhead = (from = 0) => {
  let max = 0;
  for (let t = from; t < 1; t += 0.002) max = Math.max(max, loudest(ctx.currentTime + t));
  return max;
};
const callEverything = () => {
  audio.setVolumes({ sfx: 1, bgm: 1 });
  audio.suspend();
  audio.resume();
  audio.startMusic(1);
  audio.setDucked(true);
  audio.footstep(0.3, 0);
  SOUNDS.forEach(trigger);
  audio.stopMusic();
};

beforeEach(() => {
  vi.useFakeTimers();
  ctx = new FakeAudioContext();
  create = vi.fn(() => ctx as unknown as AudioContext);
  audio = new AudioManager(create);
});
afterEach(() => vi.useRealTimers());

describe('unlock() の前と、音を出せない環境', () => {
  it('unlock前は何もせず、例外も投げない', () => {
    expect(callEverything).not.toThrow();
    expect(create).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('unlock前に設定した音量を覚えている', () => {
    audio.setVolumes({ sfx: 0, bgm: 0.5 });
    audio.unlock();
    audio.doorOpen();
    expect(ctx.live().length).toBeGreaterThan(0);
    expect(loudestAhead()).toBe(0);
    audio.startMusic(0.8);
    expect(loudestAhead()).toBeGreaterThan(0);
  });

  it('unlockを繰り返してもコンテキストは一つだけ', () => {
    audio.unlock();
    audio.unlock();
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('AudioContextがなくても例外を投げない', () => {
    expect(typeof AudioContext).toBe('undefined');
    audio = new AudioManager();
    expect(() => audio.unlock()).not.toThrow();
    expect(callEverything).not.toThrow();
  });

  it('resume()が拒否されても握りつぶし、次のunlockで鳴るようになる', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    ctx.rejectResume = true;
    audio.unlock();
    audio.resume();
    vi.useRealTimers();
    await new Promise((r) => setTimeout(r, 10));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();

    audio.doorOpen();
    expect(ctx.sources).toHaveLength(0);
    ctx.rejectResume = false;
    audio.unlock();
    audio.doorOpen();
    expect(ctx.sources.length).toBeGreaterThan(0);
  });
});

describe('音量', () => {
  beforeEach(() => audio.unlock());

  it.each(SOUNDS)('%s は鳴り、2.5秒以内に後始末まで終わる', (name) => {
    const idle = ctx.connected.size;
    trigger(name);
    expect(loudestAhead()).toBeGreaterThan(0);
    play(2.5);
    expect(ctx.live()).toHaveLength(0);
    expect(ctx.connected.size).toBe(idle);
  });

  it('音量0では、それぞれ完全に無音になる', () => {
    audio.setVolumes({ sfx: 0, bgm: 1 });
    audio.footstep(1, 0);
    expect(loudestAhead()).toBe(0);
    audio.startMusic(1);
    expect(loudestAhead()).toBeGreaterThan(0);
    audio.setVolumes({ sfx: 1, bgm: 0 });
    audio.stopMusic();
    play(1);
    audio.startMusic(1);
    expect(loudestAhead()).toBe(0);
  });

  it('音量は連続的に効く', () => {
    audio.startMusic(0.8);
    const full = loudestAhead();
    audio.setVolumes({ sfx: 1, bgm: 0.25 });
    expect(loudestAhead()).toBeCloseTo(full * 0.25, 5);
  });

  it('足音は近いほど大きい', () => {
    const levels = [0.3, 0.6, 1].map((l) => {
      audio.footstep(l, 0);
      const level = loudestAhead();
      play(1);
      return level;
    });
    expect(levels[0]).toBeGreaterThan(0);
    expect(levels[1]).toBeGreaterThan(levels[0] * 1.2);
    expect(levels[2]).toBeGreaterThan(levels[1] * 1.2);
  });
});

describe('足音の間のBGM', () => {
  beforeEach(() => audio.unlock());

  it('下がり、曲をかけ直しても下がったままで、解除すると戻る', () => {
    audio.startMusic(0.8);
    const normal = loudestAhead();
    audio.setDucked(true);
    play(0.1);
    audio.stopMusic();
    audio.startMusic(0.8);
    const ducked = loudestAhead();
    expect(ducked).toBeGreaterThan(0);
    expect(ducked).toBeLessThan(normal * 0.3);

    audio.stopMusic();
    audio.setDucked(false);
    play(2);
    audio.startMusic(0.8);
    expect(loudestAhead()).toBeCloseTo(normal, 2);
  });

  it('先に予約した足音は、時間どおりに鳴り、足音の時間が終わると残りが消える', () => {
    audio.startMusic(0.8);
    audio.setDucked(true);
    const from = ctx.sources.length;
    [0.5, 1, 1.5].forEach((after) => audio.footstep(1, after));
    const at = [...new Set(ctx.sources.slice(from).map((s) => s.startAt))].filter((t) => [0.5, 1, 1.5].some((a) => Math.abs(t - a) < 1e-6));
    expect(at).toHaveLength(3);
    play(0.7);
    audio.stopMusic();
    audio.setDucked(false);
    expect(loudestAhead(0.01)).toBe(0);
  });

  it('最初の一歩は、BGMが下がりきってから鳴る', () => {
    audio.startMusic(0.8);
    play(0.5);
    const before = ctx.sources.length;
    audio.setDucked(true);
    audio.footstep(0.3, 0);
    const first = Math.min(...ctx.sources.slice(before).map((s) => s.startAt));
    expect(first - ctx.currentTime).toBeCloseTo(0.05, 5);
    play(0.6);
    const next = ctx.sources.length;
    audio.stopMusic();
    audio.footstep(0.3, 0);
    expect(ctx.sources[next].startAt).toBe(ctx.currentTime);
  });
});

describe('BGMの開始と停止', () => {
  beforeEach(() => audio.unlock());

  it('stopMusicで、予約済みの音とサボり中の効果音もすぐ消える', () => {
    audio.startMusic(1);
    play(1);
    audio.mirrorBall();
    audio.levelUp();
    expect(loudestAhead(0.01)).toBeGreaterThan(0);
    audio.stopMusic();
    expect(loudestAhead(0.006)).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    play(0.5);
    expect(ctx.live()).toHaveLength(0);
  });

  it('stopMusicの直後のスンッは消えず、BGMもすぐ再開できる', () => {
    audio.startMusic(0.8);
    play(0.5);
    audio.stopMusic();
    audio.sun();
    expect(loudestAhead(0.01)).toBeGreaterThan(0);
    play(0.3);
    audio.startMusic(0.8);
    play(0.05);
    expect(loudest()).toBeGreaterThan(0);
  });

  it('再生中のstartMusicは重ねて鳴らさず、編曲だけを変える', () => {
    const voices = (level: number, repeat: number) => {
      const from = ctx.sources.length;
      for (let i = 0; i < repeat; i++) {
        audio.startMusic(level);
        play(2 / repeat);
      }
      expect(vi.getTimerCount()).toBe(1);
      audio.stopMusic();
      return ctx.sources.length - from;
    };
    const disco = voices(0.8, 1);
    expect(voices(0.8, 5)).toBe(disco);
    expect(voices(1, 1)).toBeGreaterThan(disco);
  });

  it('高速に連打しても、ノードとタイマーが残らない', () => {
    const idle = ctx.connected.size;
    for (let i = 0; i < 200; i++) {
      audio.startMusic(1);
      audio.slackStart();
      if (i % 3 === 0) play(0.02);
      audio.stopMusic();
      audio.stopMusic();
      audio.sun();
    }
    play(1);
    expect(vi.getTimerCount()).toBe(0);
    expect(ctx.live()).toHaveLength(0);
    expect(ctx.connected.size).toBe(idle);
  });
});

describe('曲の拍', () => {
  beforeEach(() => audio.unlock());

  it('流れている間だけ、曲の頭からの拍数が分かる', () => {
    expect(audio.beat()).toBeNull();
    audio.startMusic(0.8);
    const origin = Math.min(...ctx.sources.map((s) => s.startAt));
    play(1.7);
    expect(audio.beat()).toBeCloseTo((ctx.currentTime - origin) / (STEP * 4), 5);
    audio.stopMusic();
    expect(audio.beat()).toBeNull();
  });

  it('途中の拍から始めても、拍がずれない', () => {
    play(0.5);
    audio.startMusic(0.8, 2.6);
    expect(audio.beat()).toBeCloseTo(2.6, 5);
    play(1);
    expect(audio.beat()).toBeCloseTo(2.6 + 1 / (STEP * 4), 5);
  });
});

describe('一時停止と遅れたタイマー', () => {
  beforeEach(() => audio.unlock());

  it('一時停止中は音もタイマーも動かず、再開すると続きから鳴る', () => {
    audio.startMusic(0.8);
    play(1);
    audio.suspend();
    const count = ctx.sources.length;
    play(10);
    audio.footstep(1, 0);
    audio.key();
    expect(vi.getTimerCount()).toBe(0);
    expect(ctx.sources).toHaveLength(count);

    audio.resume();
    expect(ctx.sources.length - count).toBeLessThan(20);
    play(1);
    expect(ctx.sources.length).toBeGreaterThan(count + 20);
    expect(vi.getTimerCount()).toBe(1);
  });

  it('一時停止中に止めたBGMは、再開しても鳴らない', () => {
    audio.startMusic(0.8);
    audio.suspend();
    audio.stopMusic();
    audio.resume();
    expect(vi.getTimerCount()).toBe(0);
    play(0.5);
    expect(ctx.live()).toHaveLength(0);
  });

  it('タイマーが10秒遅れても、過ぎた音をまとめて鳴らさず、拍も保つ', () => {
    audio.startMusic(0.8);
    const origin = Math.min(...ctx.sources.map((s) => s.startAt));
    play(0.5);
    ctx.advance(10);
    const from = ctx.sources.length;
    vi.advanceTimersByTime(40);
    const added = ctx.sources.slice(from);
    const times = new Set(added.map((s) => s.startAt));
    expect(times.size).toBeGreaterThan(0);
    expect(times.size).toBeLessThanOrEqual(2);
    for (const t of times) {
      expect(t).toBeGreaterThanOrEqual(ctx.currentTime);
      const steps = (t - origin) / STEP;
      expect(steps).toBeCloseTo(Math.round(steps), 5);
    }
  });
});

describe('選曲', () => {
  beforeEach(() => audio.unlock());

  it.each(TRACKS.map((t) => t.id))('%s はレベル6でも途切れず鳴り、止めれば何も残らない', (id) => {
    audio.setTrack(id);
    audio.startMusic(1);
    play(3);
    expect(ctx.live().length).toBeGreaterThan(0);
    audio.stopMusic();
    play(0.1);
    expect(ctx.live()).toHaveLength(0);
  });

  it.each(Object.entries(SCORES))('%s の譜面は、どの小節も16マスある', (_id, score) => {
    expect(score.bass).toHaveLength(16);
    for (const bar of score.lead) expect(bar).toHaveLength(16);
    expect(score.lead.length % score.chords.length).toBe(0);
    expect(score.lead.length % score.roots.length).toBe(0);
  });

  it('再生中に変えても、前の曲の音が重ならない', () => {
    audio.startMusic(1);
    play(1);
    for (let i = 0; i < 11; i++) audio.setTrack(TRACKS[i % TRACKS.length].id);
    play(0.05);
    const switched = ctx.live().length;
    audio.stopMusic();
    play(0.1);
    audio.startMusic(1);
    play(0.05);
    expect(switched).toBe(ctx.live().length);
    audio.stopMusic();
    play(0.1);
    expect(ctx.live()).toHaveLength(0);
  });
});
