/** スコアに応じた称号。届いていれば、終わり方によらず前向きな結果として扱う */
export const TITLES = [
  { minScore: 3000, name: { ja: 'サボり上手', en: 'Slick Slacker' } },
  { minScore: 8000, name: { ja: 'サボり名人', en: 'Ace Slacker' } },
  { minScore: 15000, name: { ja: 'サボり達人', en: 'Slack Master' } },
  { minScore: 30000, name: { ja: 'サボり神', en: 'Slack God' } },
] as const;

export const titleOf = (score: number) => TITLES.filter((t) => score >= t.minScore).at(-1) ?? null;
export const nextTitle = (score: number) => TITLES.find((t) => score < t.minScore) ?? null;
