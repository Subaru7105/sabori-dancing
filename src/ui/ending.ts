import type { UiState } from '../app/session';
import { themeOf } from '../config/themes';
import { titleOf } from '../config/titles';

/** 結末の一言。称号に届いていれば、体力切れも前向きに締める */
export function ending({ over, score, theme }: Pick<UiState, 'over' | 'score' | 'theme'>): string {
  const { boss, exhausted } = themeOf(theme);
  if (over !== 'overwork') return `${boss}に見つかった！`;
  return titleOf(score) ? 'サボりきって、燃え尽きた！' : exhausted.text;
}
