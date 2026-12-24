import { trackOf, type TrackId } from './tracks';

export type ThemeId = 'office' | 'classroom';

/** 舞台ごとの言葉。ルールと数値はどの舞台でも同じ */
export interface Theme {
  id: ThemeId;
  place: string;
  /** 見張り役 */
  boss: string;
  /** サボらずにやるべきこと */
  work: string;
  start: string;
  rest: string;
  /** 体力が尽きたときの判子と一言 */
  exhausted: { stamp: string; text: string };
  /** 盛り上がりの呼び名。上司が1回戻るごとに次へ進み、最後の1つはそれ以降ずっと使う */
  moods: readonly string[];
  /** 舞台に合わせて言い換える曲名 */
  songs: Partial<Record<TrackId, string>>;
}

/** タイトル画面での並び順。左へスワイプすると次へ進む */
export const THEMES: readonly Theme[] = [
  {
    id: 'office', place: 'オフィス', boss: '上司', work: '仕事', start: '出勤する', rest: '休憩中',
    exhausted: { stamp: '過労', text: '働きすぎて倒れてしまった……' },
    moods: ['こっそり', 'つられ始め', 'ざわざわ', '職場崩壊', 'フィーバー', '社内フェス', '近所迷惑', '伝説の夜', 'もう戻れない'],
    songs: {},
  },
  {
    id: 'classroom', place: '教室', boss: '先生', work: '自習', start: '登校する', rest: '休み時間',
    exhausted: { stamp: '知恵熱', text: '勉強しすぎて倒れてしまった……' },
    moods: ['こっそり', 'つられ始め', 'ざわざわ', '学級崩壊', 'フィーバー', '文化祭', '近所迷惑', '伝説の世代', 'もう戻れない'],
    songs: { disco: '居残りディスコ', samba: '早退サンバ', euro: '下校時刻ユーロ', metal: '反省文メタル' },
  },
];

export const themeOf = (id: ThemeId): Theme => THEMES.find((t) => t.id === id) ?? THEMES[0];
export const moodName = (theme: Theme, returns: number) => theme.moods[Math.min(returns, theme.moods.length - 1)];
export const songTitle = (theme: Theme, id: TrackId) => theme.songs[id] ?? trackOf(id).title;
