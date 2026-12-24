import { describe, expect, it } from 'vitest';
import { shareUrl } from '../../../src/ui/share';

const result = { score: 2146, level: 10, over: 'caught' } as const;
const read = (page: string, over: 'caught' | 'overwork' = 'caught') =>
  new URL(shareUrl({ ...result, over }, new URL(page)));

describe('Xへの投稿', () => {
  it('結末、スコア、レベル、ゲームのURLが入る', () => {
    const url = read('https://example.com/?x=1#a');
    expect(url.origin + url.pathname).toBe('https://x.com/intent/post');
    expect(url.searchParams.get('text')).toBe(
      '上司に見つかった！\nサボりスコア 2,146（Lv.10 もう戻れない）\n#SABORIDANCING',
    );
    expect(url.searchParams.get('url')).toBe('https://example.com/');
  });

  it('過労のときは文面が変わる', () => {
    expect(read('https://example.com/', 'overwork').searchParams.get('text')).toContain('倒れて');
  });

  it('称号に届いていれば、結末の代わりに称号を伝える', () => {
    const url = new URL(shareUrl({ score: 8000, level: 18, over: 'overwork' }, new URL('https://example.com/')));
    expect(url.searchParams.get('text')).toMatch(/^「サボり名人」の称号を獲得！\n/);
  });

  it('手元の開発環境のURLは投稿に含めない', () => {
    expect(read('http://localhost:5173/').searchParams.has('url')).toBe(false);
  });
});
