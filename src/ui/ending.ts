import type { UiState } from '../app/session';
import { themeOf } from '../config/themes';
import { titleOf } from '../config/titles';
import { textOf } from './text';

/** 結末の一言。称号に届いていれば、体力切れも前向きに締める */
export function ending({ over, score, theme, lang }: Pick<UiState, 'over' | 'score' | 'theme' | 'lang'>): string {
  const t = textOf(lang);
  const words = themeOf(theme, lang);
  if (over !== 'overwork') return t.caught(words);
  return titleOf(score) ? t.burnedOut : words.exhausted.text;
}
