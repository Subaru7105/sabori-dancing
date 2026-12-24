/** スコアに応じた称号。届いていれば、終わり方によらず前向きな結果として扱う */
export const TITLES = [
  { minScore: 3000, name: 'サボり上手' },
  { minScore: 8000, name: 'サボり名人' },
  { minScore: 15000, name: 'サボり達人' },
  { minScore: 30000, name: 'サボり神' },
] as const;

export const titleOf = (score: number) => TITLES.filter((t) => score >= t.minScore).at(-1) ?? null;
export const nextTitle = (score: number) => TITLES.find((t) => score < t.minScore) ?? null;
