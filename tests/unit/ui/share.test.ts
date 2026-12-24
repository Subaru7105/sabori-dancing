import { describe, expect, it } from 'vitest';
import { shareUrl } from '../../../src/ui/share';

const result = { score: 4146, level: 13, over: 'caught' } as const;
const read = (page: string, over: 'caught' | 'overwork' = 'caught') =>
  new URL(shareUrl({ ...result, over }, new URL(page)));

describe('Xへの投稿', () => {
  it('結末、スコア、レベル、ゲームのURLが入る', () => {
    const url = read('https://example.com/?x=1#a');
    expect(url.origin + url.pathname).toBe('https://x.com/intent/post');
    expect(url.searchParams.get('text')).toBe(
      '踊っているところを上司に見つかった！\nサボりスコア 4,146（Lv.13 もう戻れない）\n#SABORIDANCING',
    );
    expect(url.searchParams.get('url')).toBe('https://example.com/');
  });

  it('過労のときは文面が変わる', () => {
    expect(read('https://example.com/', 'overwork').searchParams.get('text')).toContain('倒れて');
  });

  it('手元の開発環境のURLは投稿に含めない', () => {
    expect(read('http://localhost:5173/').searchParams.has('url')).toBe(false);
  });
});
