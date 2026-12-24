import type { UiState } from '../app/session';
import { titleOf } from '../config/titles';
import { levelName, themeOf } from '../config/themes';
import { ending } from './ending';

/** Xの投稿画面を、結果を書き込んだ状態で開くURL */
export function shareUrl(ui: Pick<UiState, 'score' | 'level' | 'over' | 'theme'>, page: URL): string {
  const title = titleOf(ui.score);
  const text = [
    title ? `「${title.name}」の称号を獲得！` : ending(ui),
    `サボりスコア ${ui.score.toLocaleString('ja-JP')}（Lv.${ui.level} ${levelName(themeOf(ui.theme), ui.level)}）`,
    '#SABORIDANCING',
  ].join('\n');
  const params = new URLSearchParams({ text });
  // 開発中のURLを誤って投稿しない
  if (page.protocol === 'https:') params.set('url', page.origin + page.pathname);
  return `https://x.com/intent/post?${params}`;
}
