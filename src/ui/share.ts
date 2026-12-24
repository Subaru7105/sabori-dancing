import type { UiState } from '../app/session';
import { titleOf } from '../config/titles';
import { moodName, themeOf } from '../config/themes';
import { ending } from './ending';
import { textOf } from './text';

/** Xの投稿画面を、結果を書き込んだ状態で開くURL */
export function shareUrl(ui: Pick<UiState, 'score' | 'level' | 'returns' | 'over' | 'theme' | 'lang'>, page: URL): string {
  const t = textOf(ui.lang);
  const title = titleOf(ui.score);
  const text = [
    title ? t.shareTitle(title.name[ui.lang]) : ending(ui),
    t.shareScore(ui.score.toLocaleString('ja-JP'), ui.level, moodName(themeOf(ui.theme, ui.lang), ui.returns)),
    '#SABORIDANCING',
  ].join('\n');
  const params = new URLSearchParams({ text });
  // 開発中のURLを誤って投稿しない
  if (page.protocol === 'https:') params.set('url', page.origin + page.pathname);
  return `https://x.com/intent/post?${params}`;
}
