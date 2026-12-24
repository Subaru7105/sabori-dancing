import { describe, expect, it } from 'vitest';
import { shareUrl } from '../../../src/ui/share';

const result = { score: 2146, level: 10, returns: 9, over: 'caught', theme: 'office', lang: 'ja' } as const;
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
    const url = new URL(shareUrl({ score: 8000, level: 18, returns: 9, over: 'overwork', theme: 'office', lang: 'ja' }, new URL('https://example.com/')));
    expect(url.searchParams.get('text')).toMatch(/^「サボり名人」の称号を獲得！\n/);
  });

  it('教室では、教室の言葉になる', () => {
    const url = new URL(shareUrl({ ...result, returns: 3, theme: 'classroom' }, new URL('https://example.com/')));
    expect(url.searchParams.get('text')).toMatch(/^先生に見つかった！\n.*学級崩壊/);
  });

  it('英語では、文面もすべて英語になる', () => {
    const text = (over: 'caught' | 'overwork', score: number) =>
      new URL(shareUrl({ ...result, over, score, lang: 'en' }, new URL('https://example.com/'))).searchParams.get('text');
    expect(text('caught', 2146)).toBe('Caught by the boss!\nSlack score 2,146 (Lv.10 No going back)\n#SABORIDANCING');
    expect(text('overwork', 30000)).toMatch(/^I earned the title "Slack God"!\n/);
  });

  it('手元の開発環境のURLは投稿に含めない', () => {
    expect(read('http://localhost:5173/').searchParams.has('url')).toBe(false);
  });
});
